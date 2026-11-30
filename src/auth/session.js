// src/auth/session.js
// ADDED (session refresh): keeps the short-lived access token fresh using the HttpOnly refresh cookie.
//
// - refreshAccessToken(): one refresh at a time per tab, and across tabs via navigator.locks when available.
// - installAuthInterceptors(instance): before an API call, refresh if the token is about to expire and swap in
//   the newest token; after a 401 (or a 403 with an expired token), refresh once and retry.
//   When the session can't be renewed it fires SESSION_EXPIRED_EVENT so AuthContext can sign the user out.
//
// The access token is still kept in localStorage because many pages read it directly.
// TODO(clarify): move it to memory once those pages use a shared client.

import axios from "axios";
import { API_ENDPOINTS, buildUrl } from "../config/api";
import { TokenStorage, parseJWT } from "../utils/auth";

export const TOKEN_REFRESHED_EVENT = "reputul:token-refreshed";
export const SESSION_EXPIRED_EVENT = "reputul:session-expired";

/** Refresh this long before the access token expires. */
export const REFRESH_AHEAD_MS = 60 * 1000;

// A plain client with no interceptors, so refreshing never triggers itself.
const rawClient = axios.create();

let inflight = null;

export function msUntilExpiry(token, now = Date.now()) {
  const payload = parseJWT(token);
  if (!payload || !payload.exp) return -Infinity;
  return payload.exp * 1000 - now;
}

export function isApiUrl(url) {
  if (!url) return false;
  const base = buildUrl("");
  return url.startsWith(base) || url.startsWith("/api/");
}

function isAuthEndpoint(url) {
  return typeof url === "string" && url.includes("/api/auth/");
}

async function callRefreshEndpoint() {
  try {
    const res = await rawClient.post(buildUrl(API_ENDPOINTS.AUTH.REFRESH), null, { withCredentials: true });
    const token = res.data && res.data.token;
    if (!token || !TokenStorage.set(token)) return null;
    window.dispatchEvent(new CustomEvent(TOKEN_REFRESHED_EVENT, { detail: token }));
    return token;
  } catch (err) {
    const status = err.response && err.response.status;
    // 401/403: the session is over. 404: a backend without refresh support. Either way: no new token.
    if (status === 401 || status === 403 || status === 404) return null;
    throw err; // network trouble: we don't know, so don't sign anyone out
  }
}

/**
 * Get a fresh access token. Resolves to the token, or null when the session has ended.
 * Rejects only on network errors.
 */
export function refreshAccessToken() {
  if (inflight) return inflight;

  const before = TokenStorage.get();
  const exec = async () => {
    // Another tab may have refreshed while we waited for the lock.
    const current = TokenStorage.get();
    if (current && current !== before && msUntilExpiry(current) > REFRESH_AHEAD_MS) return current;
    return callRefreshEndpoint();
  };

  const run =
    typeof navigator !== "undefined" && navigator.locks && navigator.locks.request
      ? navigator.locks.request("reputul-token-refresh", exec)
      : exec();

  inflight = Promise.resolve(run).finally(() => {
    inflight = null;
  });
  return inflight;
}

function getAuthHeader(config) {
  const h = config.headers;
  if (!h) return undefined;
  return typeof h.get === "function" ? h.get("Authorization") : h.Authorization;
}

function setAuthHeader(config, value) {
  if (!config.headers) config.headers = {};
  if (typeof config.headers.set === "function") config.headers.set("Authorization", value);
  else config.headers.Authorization = value;
}

function sessionExpired() {
  window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
}

const installed = new WeakSet();

export function installAuthInterceptors(instance = axios) {
  if (installed.has(instance)) return;
  installed.add(instance);

  instance.interceptors.request.use(async (config) => {
    const url = config.url || "";
    if (!isApiUrl(url) || isAuthEndpoint(url)) return config;

    const stored = TokenStorage.get();
    if (stored && msUntilExpiry(stored) <= REFRESH_AHEAD_MS) {
      try {
        await refreshAccessToken();
      } catch {
        // network error: send the request anyway and let the response decide
      }
    }

    // Pages capture the token when they render; always send the newest one.
    const header = getAuthHeader(config);
    const latest = TokenStorage.get();
    if (latest && typeof header === "string" && header.startsWith("Bearer ")) {
      setAuthHeader(config, `Bearer ${latest}`);
    }
    return config;
  });

  instance.interceptors.response.use(
    (response) => response,
    async (error) => {
      const config = error.config;
      const status = error.response && error.response.status;
      const url = (config && config.url) || "";
      if (!config || config._authRetried || !isApiUrl(url) || isAuthEndpoint(url)) throw error;

      const header = getAuthHeader(config);
      if (typeof header !== "string" || !header.startsWith("Bearer ")) throw error;

      // 401 = not signed in. 403 is also "not allowed", so only treat it as auth when the token has expired.
      const stored = TokenStorage.get();
      const looksExpired = !stored || msUntilExpiry(stored) <= REFRESH_AHEAD_MS;
      if (!(status === 401 || (status === 403 && looksExpired))) throw error;

      let fresh;
      try {
        fresh = await refreshAccessToken();
      } catch {
        throw error;
      }
      if (!fresh) {
        sessionExpired();
        throw error;
      }

      config._authRetried = true;
      setAuthHeader(config, `Bearer ${fresh}`);
      return instance(config);
    }
  );
}

/** Tell the backend to end this session (clears the refresh cookie). Never throws. */
export async function endServerSession() {
  try {
    await rawClient.post(buildUrl("/api/auth/logout"), null, { withCredentials: true });
  } catch {
    // ignore: local logout still happens
  }
}
