// ADDED (session refresh): interceptor behaviour with a fake network adapter
import { vi } from "vitest";
import axios from "axios";

let API; // the app's API base, whatever VITE_API_BASE is in this environment

/** Unsigned test JWT expiring in `secondsFromNow`. */
const jwt = (secondsFromNow, sub = "john@example.com") => {
  const now = Math.floor(Date.now() / 1000);
  const enc = (o) => btoa(JSON.stringify(o)).replace(/=+$/, "");
  return `${enc({ alg: "HS256" })}.${enc({ sub, iat: now, exp: now + secondsFromNow })}.sig`;
};

let session;
let client;
let routes; // url -> (config) => { status, data }
let calls;

const httpError = (config, status, data = {}) => {
  const err = new Error(`HTTP ${status}`);
  err.config = config;
  err.response = { status, data, config };
  return err;
};

beforeEach(async () => {
  vi.resetModules();
  localStorage.clear();
  calls = [];
  routes = {};
  // Every axios instance created from here on (including the module's raw refresh client) uses this adapter.
  axios.defaults.adapter = async (config) => {
    const auth = config.headers && (config.headers.get ? config.headers.get("Authorization") : config.headers.Authorization);
    calls.push({ url: config.url, auth });
    const handler = routes[config.url];
    if (!handler) throw httpError(config, 404);
    const { status, data } = handler(config);
    if (status >= 400) throw httpError(config, status, data);
    return { status, data, headers: {}, config, statusText: "OK" };
  };
  session = await import("./session");
  API = (await import("../config/api")).buildUrl("");
  client = axios.create();
  session.installAuthInterceptors(client);
});

afterEach(() => {
  delete axios.defaults.adapter;
});

const refreshCalls = () => calls.filter((c) => c.url.endsWith("/api/auth/refresh")).length;

describe("session interceptors", () => {
  it("sends the newest stored token even if the page captured an older one", async () => {
    const latest = jwt(600);
    localStorage.setItem("token", latest);
    routes[`${API}/api/v1/thing`] = () => ({ status: 200, data: {} });

    await client.get(`${API}/api/v1/thing`, { headers: { Authorization: "Bearer stale" } });
    expect(calls[0].auth).toBe(`Bearer ${latest}`);
  });

  it("refreshes once before requests when the token is about to expire", async () => {
    localStorage.setItem("token", jwt(30));
    const fresh = jwt(900);
    routes[`${API}/api/auth/refresh`] = () => ({ status: 200, data: { token: fresh, expiresIn: 900 } });
    routes[`${API}/api/v1/thing`] = () => ({ status: 200, data: {} });

    await Promise.all([1, 2, 3].map(() => client.get(`${API}/api/v1/thing`, { headers: { Authorization: "Bearer x" } })));

    expect(refreshCalls()).toBe(1);
    expect(localStorage.getItem("token")).toBe(fresh);
    calls.filter((c) => c.url.endsWith("/thing")).forEach((c) => expect(c.auth).toBe(`Bearer ${fresh}`));
  });

  it("refreshes and retries once after a 401", async () => {
    localStorage.setItem("token", jwt(600));
    const fresh = jwt(900);
    let attempts = 0;
    routes[`${API}/api/auth/refresh`] = () => ({ status: 200, data: { token: fresh } });
    routes[`${API}/api/v1/thing`] = () => (++attempts === 1 ? { status: 401 } : { status: 200, data: { ok: true } });

    const res = await client.get(`${API}/api/v1/thing`, { headers: { Authorization: "Bearer x" } });
    expect(res.data.ok).toBe(true);
    expect(attempts).toBe(2);
  });

  it("signals an ended session when the refresh cookie is no longer valid", async () => {
    localStorage.setItem("token", jwt(600));
    const expired = vi.fn();
    window.addEventListener(session.SESSION_EXPIRED_EVENT, expired);
    routes[`${API}/api/auth/refresh`] = () => ({ status: 401, data: { code: "SESSION_EXPIRED" } });
    routes[`${API}/api/v1/thing`] = () => ({ status: 401 });

    await expect(client.get(`${API}/api/v1/thing`, { headers: { Authorization: "Bearer x" } })).rejects.toThrow("HTTP 401");
    expect(expired).toHaveBeenCalledTimes(1);
    window.removeEventListener(session.SESSION_EXPIRED_EVENT, expired);
  });

  it("leaves a real 'forbidden' alone when the token is still valid", async () => {
    localStorage.setItem("token", jwt(600));
    routes[`${API}/api/v1/thing`] = () => ({ status: 403 });

    await expect(client.get(`${API}/api/v1/thing`, { headers: { Authorization: "Bearer x" } })).rejects.toThrow("HTTP 403");
    expect(refreshCalls()).toBe(0);
  });

  it("does not sign anyone out when the refresh call has a network error", async () => {
    localStorage.setItem("token", jwt(600));
    const expired = vi.fn();
    window.addEventListener(session.SESSION_EXPIRED_EVENT, expired);
    routes[`${API}/api/auth/refresh`] = (config) => {
      throw new Error("Network Error");
    };
    routes[`${API}/api/v1/thing`] = () => ({ status: 401 });

    await expect(client.get(`${API}/api/v1/thing`, { headers: { Authorization: "Bearer x" } })).rejects.toThrow();
    expect(expired).not.toHaveBeenCalled();
    window.removeEventListener(session.SESSION_EXPIRED_EVENT, expired);
  });

  it("ignores requests to other sites and to the auth endpoints", async () => {
    localStorage.setItem("token", jwt(30));
    routes["https://example.com/x"] = () => ({ status: 200, data: {} });
    await client.get("https://example.com/x", { headers: { Authorization: "Bearer keep" } });
    expect(calls[0].auth).toBe("Bearer keep");
    expect(refreshCalls()).toBe(0);
  });
});
