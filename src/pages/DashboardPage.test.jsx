// ADDED (dashboard redesign)
import React from "react";
import { render, screen, within, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import axios from "axios";
import DashboardPage from "./DashboardPage";

vi.mock("axios");
vi.mock("../context/AuthContext", () => ({ useAuth: () => ({ token: "t", user: { name: "Rj Culley" } }) })); // CHANGED (dashboard friendly style): user for the greeting
let business = { id: 7, name: "Torres Roofing", googlePlaceId: "abc" };
vi.mock("../context/BusinessContext", () => ({
  useBusiness: () => ({ selectedBusiness: business, businesses: [business], refreshBusinesses: vi.fn() }),
}));
vi.mock("../components/google/GoogleRatingCard", () => ({ default: () => <div data-testid="google-card" /> }));
vi.mock("../components/ReviewManageModal", () => ({
  default: ({ isOpen, review }) => (isOpen ? <div role="dialog">Replying to {review.customerName}</div> : null),
}));

const iso = (daysAgo) => new Date(Date.now() - daysAgo * 86400000).toISOString();

const mockApi = ({ reviews = [], stats = { totalSent: 4, opened: 3, clicked: 2, completed: 1 }, reviewsFail = false } = {}) => {
  axios.get.mockImplementation((url) => {
    if (url.includes("/review-requests/stats")) return Promise.resolve({ data: stats });
    if (url.includes("/reviews/business/7")) {
      return reviewsFail
        ? Promise.reject({ response: { data: { error: "Reviews are down" } } })
        : Promise.resolve({ data: reviews });
    }
    return Promise.resolve({ data: {} });
  });
};

const renderPage = () =>
  render(
    <MemoryRouter>
      <DashboardPage />
    </MemoryRouter>
  );

describe("DashboardPage", () => {
  afterEach(() => {
    vi.clearAllMocks();
    business = { id: 7, name: "Torres Roofing", googlePlaceId: "abc" };
  });

  it("shows stats, reviews waiting on a reply and the request funnel", async () => {
    mockApi({
      reviews: [
        { id: 1, rating: 2, customerName: "Dana", source: "google_my_business", comment: "Late", createdAt: iso(3) },
        { id: 2, rating: 5, customerName: "Lee", source: "facebook", comment: "Great", createdAt: iso(1), platformResponse: "Thanks", platformResponseAt: iso(0.5) },
      ],
    });
    renderPage();

    await screen.findAllByRole("button", { name: "Reply to Dana" }); // wait past the skeleton (also in Latest reviews)
    const waiting = screen.getByRole("region", { name: /waiting on you/i });
    expect(within(waiting).getByText("Dana")).toBeInTheDocument();
    expect(within(waiting).queryByText("Lee")).not.toBeInTheDocument();

    expect(screen.getByTestId("tile-rating")).toHaveTextContent("3.5");
    expect(screen.getByTestId("tile-new")).toHaveTextContent("2");
    expect(screen.getByTestId("tile-reply")).toHaveTextContent("50%");
    expect(screen.getByRole("region", { name: /review requests/i })).toHaveTextContent("Left a review");
    expect(screen.getByRole("region", { name: /how people rate you/i })).toHaveTextContent("3 stars or less");
    expect(screen.getByRole("region", { name: /where reviews come from/i })).toHaveTextContent("Facebook");

    fireEvent.click(within(waiting).getByRole("button", { name: "Reply to Dana" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("Replying to Dana");
  });

  // ADDED (dashboard friendly style)
  it("greets the user by first name and names the business", async () => {
    mockApi({ reviews: [{ id: 1, rating: 5, source: "google", createdAt: iso(2), syncedAt: iso(0.003) }] });
    renderPage();
    expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent("Hi Rj, here's how Torres Roofing is doing");
    expect(await screen.findByText(/Last 30 days · synced/)).toBeInTheDocument();
  });

  it("shows the caught-up state when every review has a reply", async () => {
    mockApi({
      reviews: [{ id: 1, rating: 5, customerName: "Lee", source: "google", createdAt: iso(2), platformResponse: "Thanks" }],
    });
    renderPage();
    expect(await screen.findByText("You're all caught up")).toBeInTheDocument();
  });

  it("shows the setup checklist for a new account", async () => {
    business = { id: 7, name: "Torres Roofing" };
    mockApi({ reviews: [], stats: { totalSent: 0 } });
    renderPage();
    expect(await screen.findByRole("region", { name: /get you set up/i })).toHaveTextContent("1 of 3 done");
    expect(screen.getByRole("progressbar", { name: /setup progress/i })).toHaveAttribute("aria-valuenow", "1");
    // Only the current step gets its button
    expect(screen.getByRole("button", { name: "Connect Google" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Send a request" })).not.toBeInTheDocument();
  });

  it("changes the period", async () => {
    mockApi({ reviews: [{ id: 1, rating: 4, source: "google", createdAt: iso(20) }] });
    renderPage();
    expect(await screen.findByTestId("tile-new")).toHaveTextContent("1");
    fireEvent.click(screen.getByRole("button", { name: "7 days" }));
    expect(screen.getByTestId("tile-new")).toHaveTextContent("New reviews, last 7 days0");
    expect(screen.getByRole("button", { name: "7 days" })).toHaveAttribute("aria-pressed", "true");
  });

  it("shows the API's error message when reviews can't load", async () => {
    mockApi({ reviewsFail: true });
    renderPage();
    expect(await screen.findByRole("alert")).toHaveTextContent("Reviews are down");
  });
});
