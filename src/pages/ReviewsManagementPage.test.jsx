// ADDED (Google listing choice): an empty All Reviews says why, and a failed load isn't "no reviews"
import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import axios from "axios";
import ReviewsManagementPage from "./ReviewsManagementPage";

vi.mock("axios");
vi.mock("../context/AuthContext", () => ({ useAuth: () => ({ token: "t" }) }));
const business = { id: 10, name: "Le Palace" };
vi.mock("../context/BusinessContext", () => ({ useBusiness: () => ({ selectedBusiness: business }) }));
vi.mock("../components/ReviewManageModal", () => ({ default: () => null }));
vi.mock("../components/settings/GoogleConnectionModal", () => ({ default: () => <div role="dialog">Connect</div> }));

const mockApi = (platforms) =>
  axios.get.mockImplementation((url) =>
    Promise.resolve({ data: url.includes("/platforms/business/10") ? platforms : [] })
  );
const google = (extra) => [{ platform: "GOOGLE_MY_BUSINESS", status: "ACTIVE", ...extra }];
const renderPage = () => render(<MemoryRouter><ReviewsManagementPage /></MemoryRouter>);

describe("ReviewsManagementPage with no reviews", () => {
  afterEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it("offers Connect Google when it isn't connected", async () => {
    localStorage.setItem("reputul:google-oauth", "on");
    mockApi([]);
    renderPage();
    await userEvent.click(await screen.findByRole("button", { name: "Connect Google" }));
    expect(screen.queryByText("Total Reviews")).not.toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  // CHANGED (Google link or sign in): a linked listing shows its reviews, read-only
  const summary = {
    connected: true,
    connectionMethod: "PLACES",
    summary: {
      placeId: "p1",
      rating: 4.6,
      userRatingCount: 212,
      attribution: "Google Maps",
      reviews: [{ rating: 5, text: "Lovely place", authorName: "Dana", googleMapsUri: "https://maps.google.com/r/1" }],
    },
  };
  const mockLinked = (stored) =>
    axios.get.mockImplementation((url) => {
      if (url.includes("/platforms/business/10")) return Promise.resolve({ data: google({ connectionMethod: "PLACES" }) });
      if (url.includes("/google/summary")) return Promise.resolve({ data: summary });
      return Promise.resolve({ data: stored });
    });

  it("shows a linked listing's Google reviews with a link to reply on Google", async () => {
    mockLinked([]);
    renderPage();
    expect(await screen.findByText("Lovely place")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Reply on Google to Dana" })).toHaveAttribute("href", "https://maps.google.com/r/1");
    expect(screen.getByText(/up to 5 reviews/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Sign in with Google" })).not.toBeInTheDocument();
  });

  it("shows them alongside reviews from Facebook", async () => {
    mockLinked([{ id: 1, rating: 4, source: "facebook", customerName: "Lee", comment: "Nice job", createdAt: "2026-12-01T00:00:00Z" }]);
    renderPage();
    expect(await screen.findByText("Lovely place")).toBeInTheDocument();
    expect(screen.getByText("Nice job")).toBeInTheDocument();
  });

  it("doesn't ask Google for live reviews when they already sync", async () => {
    axios.get.mockImplementation((url) =>
      Promise.resolve({
        data: url.includes("/platforms/business/10")
          ? google({ connectionMethod: "OAUTH" })
          : [{ id: 1, rating: 4, source: "google_my_business", customerName: "Lee", comment: "Nice job", createdAt: "2026-12-01T00:00:00Z" }],
      })
    );
    renderPage();
    expect(await screen.findByText("Nice job")).toBeInTheDocument();
    expect(axios.get.mock.calls.some(([u]) => u.includes("/google/summary"))).toBe(false);
  });

  it("offers the last step when signed in without a listing", async () => {
    mockApi(google({ connectionMethod: "OAUTH", status: "PENDING", awaitingListing: true }));
    renderPage();
    expect(await screen.findByRole("button", { name: "Choose listing" })).toBeInTheDocument();
  });

  it("says when syncing failed", async () => {
    mockApi(google({ connectionMethod: "OAUTH", lastSyncStatus: "FAILED" }));
    renderPage();
    expect(await screen.findByText("We couldn't get your Google reviews")).toBeInTheDocument();
  });

  it("shows a failed load as an error with a retry", async () => {
    axios.get.mockRejectedValueOnce({ response: { data: { error: "Reviews are down" } } });
    renderPage();
    expect(await screen.findByRole("alert")).toHaveTextContent("Reviews are down");
    mockApi([]);
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("button", { name: "Connect Google" })).toBeInTheDocument();
  });
});
