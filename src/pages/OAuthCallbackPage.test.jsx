// ADDED (fix): an OAuth code is sent to the backend once, even when the session token changes mid-callback
import React from "react";
import { render, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { vi } from "vitest";
import axios from "axios";
import OAuthCallbackPage from "./OAuthCallbackPage";

vi.mock("axios");

let currentToken = null;
vi.mock("../context/AuthContext", () => ({ useAuth: () => ({ token: currentToken }) }));

const renderAt = (url) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/oauth/callback/:platform" element={<OAuthCallbackPage />} />
      </Routes>
    </MemoryRouter>
  );

describe("OAuthCallbackPage", () => {
  afterEach(() => {
    vi.clearAllMocks();
    currentToken = null;
  });

  it("waits for the session, then sends the code exactly once even when the token is refreshed", async () => {
    axios.post.mockResolvedValue({ data: { success: true } });
    const url = "/oauth/callback/facebook?code=the-code&state=abc";
    // The page detects the platform from window.location
    window.history.pushState({}, "", url);

    // No token yet (session still restoring): nothing is sent
    const { rerender } = renderAt(url);
    expect(axios.post).not.toHaveBeenCalled();

    // Session restored, then refreshed again: still exactly one request
    currentToken = "token-1";
    rerender(
      <MemoryRouter initialEntries={[url]}>
        <Routes>
          <Route path="/oauth/callback/:platform" element={<OAuthCallbackPage />} />
        </Routes>
      </MemoryRouter>
    );
    await waitFor(() => expect(axios.post).toHaveBeenCalledTimes(1));

    currentToken = "token-2";
    rerender(
      <MemoryRouter initialEntries={[url]}>
        <Routes>
          <Route path="/oauth/callback/:platform" element={<OAuthCallbackPage />} />
        </Routes>
      </MemoryRouter>
    );
    await new Promise((r) => setTimeout(r, 20));
    expect(axios.post).toHaveBeenCalledTimes(1);
    expect(axios.post).toHaveBeenCalledWith(
      expect.stringContaining("/api/v1/platforms/callback/facebook"),
      { code: "the-code", state: "abc" },
      expect.anything()
    );
  });

  // ADDED (Google listing choice)
  it("goes to the listing picker after Google sign-in", async () => {
    currentToken = "t";
    axios.post.mockResolvedValue({ data: { success: true, needsListing: true, businessId: 10 } });
    const url = "/oauth/callback/google?code=c&state=s";
    window.history.pushState({}, "", url);
    const { findByText } = render(
      <MemoryRouter initialEntries={[url]}>
        <Routes>
          <Route path="/oauth/callback/:platform" element={<OAuthCallbackPage />} />
          <Route path="/connect/google" element={<p>picker</p>} />
        </Routes>
      </MemoryRouter>
    );
    expect(await findByText("picker")).toBeInTheDocument();
  });
});
