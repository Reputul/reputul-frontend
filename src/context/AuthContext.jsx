// src/context/AuthContext.jsx
import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { buildUrl, API_ENDPOINTS } from '../config/api';
import logger from '../utils/logger';
import { TokenStorage, validateToken } from '../utils/auth';
// ADDED (session refresh)
import {
  installAuthInterceptors,
  refreshAccessToken,
  endServerSession,
  msUntilExpiry,
  REFRESH_AHEAD_MS,
  TOKEN_REFRESHED_EVENT,
  SESSION_EXPIRED_EVENT,
} from '../auth/session';

// ADDED (session refresh): every page uses the global axios, so this covers them all
installAuthInterceptors(axios);

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(TokenStorage.get());
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const refreshTimer = useRef(null);

  // ADDED (session refresh): clear local auth state (the server session is ended separately)
  const clearLocalSession = useCallback(() => {
    TokenStorage.remove();
    setToken(null);
    setUser(null);
  }, []);

  // CHANGED (session refresh): on load, an expired token is renewed with the refresh cookie instead of
  // signing the user out, and a network/server error no longer deletes the token.
  useEffect(() => {
    const fetchProfile = (t) =>
      fetch(buildUrl(API_ENDPOINTS.USERS.PROFILE), {
        headers: {
          'Authorization': `Bearer ${t}`,
          'X-Requested-With': 'XMLHttpRequest',
        },
      });

    const checkAuth = async () => {
      let storedToken = TokenStorage.get();

      if (storedToken) {
        try {
          // Expired, about to expire, or unreadable: try the refresh cookie first
          if (!validateToken(storedToken).valid || msUntilExpiry(storedToken) <= REFRESH_AHEAD_MS) {
            storedToken = await refreshAccessToken();
            if (!storedToken) {
              logger.warn('Session ended; please log in again');
              clearLocalSession();
              setLoading(false);
              return;
            }
          }

          let response = await fetchProfile(storedToken);

          // The server didn't accept the token: one refresh attempt before giving up
          if (response.status === 401 || response.status === 403) {
            const fresh = await refreshAccessToken();
            if (!fresh) {
              clearLocalSession();
              setLoading(false);
              return;
            }
            storedToken = fresh;
            response = await fetchProfile(fresh);
          }

          if (response.ok) {
            setUser(await response.json());
            setToken(storedToken);
          } else if (response.status === 401 || response.status === 403) {
            logger.warn('Server rejected token');
            clearLocalSession();
          } else {
            // 5xx (e.g. during a deploy): keep the user signed in; pages will retry
            logger.warn('Profile check failed with status', response.status);
            setToken(storedToken);
          }
        } catch (error) {
          // Network error: keep the token rather than signing the user out
          logger.error('Auth check failed:', error);
          setToken(TokenStorage.get());
        }
      }
      setLoading(false);
    };

    checkAuth();
  }, [clearLocalSession]);

  // ADDED (session refresh): keep React state in sync with refreshes and with other tabs
  useEffect(() => {
    const onRefreshed = (e) => setToken(e.detail);
    const onExpired = () => {
      if (TokenStorage.get() || token) {
        toast.info('Your session ended. Please log in again.');
      }
      clearLocalSession();
    };
    const onStorage = (e) => {
      if (e.key !== 'token') return;
      if (e.newValue) {
        setToken(e.newValue);
      } else {
        setToken(null);
        setUser(null);
      }
    };
    window.addEventListener(TOKEN_REFRESHED_EVENT, onRefreshed);
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(TOKEN_REFRESHED_EVENT, onRefreshed);
      window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
      window.removeEventListener('storage', onStorage);
    };
  }, [clearLocalSession, token]);

  // ADDED (session refresh): renew shortly before expiry (covers pages that use fetch instead of axios),
  // and again when a sleeping laptop / background tab wakes up.
  useEffect(() => {
    if (refreshTimer.current) clearTimeout(refreshTimer.current);
    if (!token) return undefined;

    const renew = async () => {
      try {
        const fresh = await refreshAccessToken();
        if (!fresh) window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
      } catch (error) {
        logger.warn('Token refresh failed (network); will retry on the next request', error);
      }
    };

    // setTimeout overflows past ~24.8 days (e.g. older 30-day tokens), so cap it
    const delay = Math.min(Math.max(0, msUntilExpiry(token) - REFRESH_AHEAD_MS), 2 ** 31 - 1);
    refreshTimer.current = setTimeout(renew, delay);

    const onVisible = () => {
      if (document.visibilityState === 'visible' && msUntilExpiry(TokenStorage.get()) <= REFRESH_AHEAD_MS) {
        renew();
      }
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      clearTimeout(refreshTimer.current);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [token]);

  const login = async (email, password, rememberMe = false) => {
  const response = await fetch(buildUrl(API_ENDPOINTS.AUTH.LOGIN), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password, rememberMe }),
    credentials: 'include', // ADDED (session refresh): lets the browser store the refresh cookie
  });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(errorData || 'Login failed');
    }

    const data = await response.json();

    // Validate token before storing
    if (TokenStorage.set(data.token)) {
      setToken(data.token);
    } else {
      throw new Error('Received invalid token from server');
    }

    // Fetch user profile after login
    try {
      const profileResponse = await fetch(buildUrl(API_ENDPOINTS.USERS.PROFILE), {
        headers: {
          'Authorization': `Bearer ${data.token}`,
        },
      });

      if (profileResponse.ok) {
        const userData = await profileResponse.json();
        setUser(userData);
      }
    } catch (error) {
      logger.error('Failed to fetch user profile:', error);
    }
  };

  const register = async (name, email, password) => {
    const response = await fetch(buildUrl(API_ENDPOINTS.AUTH.REGISTER), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name, email, password }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(errorData || 'Registration failed');
    }

    return await response.text();
  };

  const logout = () => {
    // ADDED (session refresh): end the server session too, so the refresh cookie can't sign back in
    endServerSession();
    clearLocalSession();
  };

  const updateUser = (userData) => {
    setUser(userData);
  };

  const isAuthenticated = () => {
    return !!token;
  };

  const value = {
    token,
    user,
    loading,
    login,
    register,
    logout,
    updateUser,
    isAuthenticated
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
