// ADDED (Google sync): "Is this your business?" flow + link fallback no longer wipes Facebook/Yelp
import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import axios from "axios";
import GoogleConnectionModal from "./GoogleConnectionModal";
import * as googleApi from "../../api/googleApi";

vi.mock("axios");
vi.mock("../../api/googleApi", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, searchGooglePlaces: vi.fn(), connectGooglePlace: vi.fn(), startGoogleOAuth: vi.fn() };
});

const business = { id: 10, name: "Acme Roofing", address: "123 Main St, Denver, CO" };

describe("GoogleConnectionModal", () => {
  afterEach(() => vi.clearAllMocks());

  it("searches by business name + address on open and connects the picked listing", async () => {
    googleApi.searchGooglePlaces.mockResolvedValue([
      { placeId: "ChIJAAAAAAAAAAAAAAAAAAAAAA1", name: "Acme Roofing", formattedAddress: "123 Main St, Denver, CO" },
    ]);
    googleApi.connectGooglePlace.mockResolvedValue({ businessId: 10, placeId: "ChIJAAAAAAAAAAAAAAAAAAAAAA1" });
    const onSuccess = vi.fn();

    render(<GoogleConnectionModal isOpen business={business} onClose={vi.fn()} onSuccess={onSuccess} />);

    await userEvent.click(screen.getByRole("button", { name: /search by name/i }));
    expect(googleApi.searchGooglePlaces).toHaveBeenCalledWith(10, "Acme Roofing 123 Main St, Denver, CO");
    await userEvent.click(await screen.findByRole("button", { name: /this is my business: acme roofing/i }));

    expect(googleApi.connectGooglePlace).toHaveBeenCalledWith(10, "ChIJAAAAAAAAAAAAAAAAAAAAAA1");
    expect(await screen.findByRole("status")).toHaveTextContent(/connected/i);
    await waitFor(() => expect(onSuccess).toHaveBeenCalled(), { timeout: 2500 });
  });

  it("shows a helpful message when nothing matches", async () => {
    googleApi.searchGooglePlaces.mockResolvedValue([]);
    render(<GoogleConnectionModal isOpen business={business} onClose={vi.fn()} onSuccess={vi.fn()} />);
    await userEvent.click(screen.getByRole("button", { name: /search by name/i }));
    expect(await screen.findByText(/no google listings matched/i)).toBeInTheDocument();
  });

  it("link fallback sends only the Google field (Facebook/Yelp untouched)", async () => {
    googleApi.searchGooglePlaces.mockResolvedValue([]);
    axios.put.mockResolvedValue({ data: { googlePlaceId: null } });
    render(<GoogleConnectionModal isOpen business={business} onClose={vi.fn()} onSuccess={vi.fn()} />);

    await userEvent.type(screen.getByLabelText(/google business profile link/i), "https://g.page/r/CZfH8POGJQGsEAI/review");
    await userEvent.click(screen.getByRole("button", { name: /link listing/i }));

    await waitFor(() => expect(axios.put).toHaveBeenCalled());
    const body = axios.put.mock.calls[0][1];
    expect(body.googleReviewShortUrl).toBe("https://g.page/r/CZfH8POGJQGsEAI/review");
    expect(body).not.toHaveProperty("facebookPageUrl");
    expect(body).not.toHaveProperty("yelpPageUrl");
  });

  // ADDED (SAB fix)
  it("link fallback finishes the connection when the backend matched the link to a listing", async () => {
    googleApi.searchGooglePlaces.mockResolvedValue([]);
    axios.put.mockResolvedValue({ data: { googlePlaceId: "ChIJduckweedduckweed123" } });
    googleApi.connectGooglePlace.mockResolvedValue({ businessId: 10, placeId: "ChIJduckweedduckweed123" });
    render(<GoogleConnectionModal isOpen business={business} onClose={vi.fn()} onSuccess={vi.fn()} />);

    await userEvent.type(screen.getByLabelText(/google business profile link/i), "https://maps.app.goo.gl/JUVninvn7sUd4Vww9");
    await userEvent.click(screen.getByRole("button", { name: /link listing/i }));

    await waitFor(() => expect(googleApi.connectGooglePlace).toHaveBeenCalledWith(10, "ChIJduckweedduckweed123"));
    expect(await screen.findByRole("status")).toHaveTextContent(/connected/i);
  });

  // ADDED (SAB fix)
  it("link fallback does not claim success when the link couldn't be matched", async () => {
    googleApi.searchGooglePlaces.mockResolvedValue([]);
    axios.put.mockResolvedValue({ data: { googlePlaceId: null } });
    const onSuccess = vi.fn();
    render(<GoogleConnectionModal isOpen business={business} onClose={vi.fn()} onSuccess={onSuccess} />);

    await userEvent.type(screen.getByLabelText(/google business profile link/i), "https://maps.app.goo.gl/nomatch");
    await userEvent.click(screen.getByRole("button", { name: /link listing/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/couldn't match it to a Google listing/i);
    expect(screen.getByRole("search")).toBeInTheDocument(); // offers the search by name instead
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(googleApi.connectGooglePlace).not.toHaveBeenCalled();
    expect(onSuccess).not.toHaveBeenCalled();
  });

  // ADDED (Google OAuth)
  describe("Sign in with Google", () => {
    const realLocation = window.location;
    beforeEach(() => {
      googleApi.searchGooglePlaces.mockResolvedValue([]);
      Object.defineProperty(window, "location", {
        configurable: true,
        value: { ...realLocation, pathname: "/settings", assign: vi.fn() },
      });
    });
    afterEach(() => {
      Object.defineProperty(window, "location", { configurable: true, value: realLocation });
      localStorage.removeItem("reputul:google-oauth");
      sessionStorage.clear();
    });

    it("is a disabled teaser until Google OAuth is enabled", async () => {
      render(<GoogleConnectionModal isOpen business={business} onClose={vi.fn()} onSuccess={vi.fn()} />);
      expect(await screen.findByRole("button", { name: /sign in with google/i })).toBeDisabled();
      expect(screen.getByText(/coming soon/i)).toBeInTheDocument();
    });

    it("sends the user to Google and remembers where to come back to", async () => {
      localStorage.setItem("reputul:google-oauth", "on");
      googleApi.startGoogleOAuth.mockResolvedValue("https://accounts.google.com/o/oauth2/v2/auth?client_id=x");
      render(<GoogleConnectionModal isOpen business={business} onClose={vi.fn()} onSuccess={vi.fn()} />);

      await userEvent.click(await screen.findByRole("button", { name: /sign in with google/i }));

      expect(googleApi.startGoogleOAuth).toHaveBeenCalledWith(10);
      await waitFor(() =>
        expect(window.location.assign).toHaveBeenCalledWith("https://accounts.google.com/o/oauth2/v2/auth?client_id=x")
      );
      expect(sessionStorage.getItem("reputul:oauth-return-to")).toBe("/settings");
    });

    it("shows an error and stays put if sign-in can't start", async () => {
      localStorage.setItem("reputul:google-oauth", "on");
      googleApi.startGoogleOAuth.mockRejectedValue(new Error("boom"));
      render(<GoogleConnectionModal isOpen business={business} onClose={vi.fn()} onSuccess={vi.fn()} />);

      await userEvent.click(await screen.findByRole("button", { name: /sign in with google/i }));

      expect(await screen.findByText(/couldn't start google sign-in|boom/i)).toBeInTheDocument();
      expect(window.location.assign).not.toHaveBeenCalled();
    });

    // ADDED (Google listing choice)
    it("offers signing in and pasting a link side by side, and searches by name only when asked", async () => {
      localStorage.setItem("reputul:google-oauth", "on");
      render(<GoogleConnectionModal isOpen business={business} onClose={vi.fn()} onSuccess={vi.fn()} />);

      expect(screen.getByRole("heading", { name: "How would you like to link your Google listing?" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Sign in with Google" })).toBeEnabled();
      expect(screen.getByLabelText(/google business profile link/i)).toBeInTheDocument();
      expect(googleApi.searchGooglePlaces).not.toHaveBeenCalled();

      await userEvent.click(screen.getByRole("button", { name: /search by name/i }));
      expect(screen.getByRole("search")).toBeInTheDocument();
      await waitFor(() => expect(googleApi.searchGooglePlaces).toHaveBeenCalledTimes(1));
    });
  });

  // ADDED (Google link or sign in)
  it("links the pasted listing when you press Enter", async () => {
    axios.put.mockResolvedValue({ data: { googlePlaceId: "ChIJduckweedduckweed123" } });
    googleApi.connectGooglePlace.mockResolvedValue({ businessId: 10, placeId: "ChIJduckweedduckweed123" });
    render(<GoogleConnectionModal isOpen business={business} onClose={vi.fn()} onSuccess={vi.fn()} />);
    await userEvent.type(screen.getByLabelText(/google business profile link/i), "https://maps.app.goo.gl/abc{Enter}");
    await waitFor(() => expect(googleApi.connectGooglePlace).toHaveBeenCalledWith(10, "ChIJduckweedduckweed123"));
  });

  it("shows link examples on request", async () => {
    render(<GoogleConnectionModal isOpen business={business} onClose={vi.fn()} onSuccess={vi.fn()} />);
    await userEvent.click(screen.getByRole("button", { name: /see link examples/i }));
    expect(screen.getByText(/tap Share, then copy the link/i)).toBeInTheDocument();
  });
});
