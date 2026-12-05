// ADDED (insights NaN): the API sent "wilsonScore": "NaN" (a string) for all-5-star businesses, and
// wilsonScore.toFixed(2) threw, so the ErrorBoundary showed the "500 Server Error" page.
import React from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import axios from "axios";
import InsightsPage from "./InsightsPage";

vi.mock("axios");
vi.mock("../context/AuthContext", () => ({ useAuth: () => ({ token: "t" }) }));
vi.mock("../context/BusinessContext", () => ({
  useBusiness: () => ({ selectedBusiness: { id: 7, name: "A Roofing" } }),
}));

const insights = (overrides = {}) => ({
  overallRating: 5,
  totalReviews: 10,
  reviewDistribution: [],
  reputationMetrics: { score: 19, badge: "Building Reputation", wilsonScore: 4.31 },
  ratingGoals: [{ target: 4.8, reviewsNeeded: 0, progress: 100 }],
  platformPerformance: [],
  sentiment: { positive: { count: 10, percentage: 100 }, negative: { count: 0, percentage: 0 } },
  timeSeries: [],
  statistics: { averagePerMonth: 1, totalSinceJoining: 10, memberSince: null },
  ...overrides,
});

const renderPage = () =>
  render(
    <MemoryRouter>
      <InsightsPage />
    </MemoryRouter>
  );

describe("InsightsPage", () => {
  afterEach(() => vi.clearAllMocks());

  it("renders the scores from the API", async () => {
    axios.get.mockResolvedValue({ data: insights() });
    renderPage();
    expect(await screen.findByText("4.31")).toBeInTheDocument();
    expect(axios.get).toHaveBeenCalledWith(
      expect.stringContaining("/api/v1/insights/business/7?period=90d"),
      expect.anything()
    );
  });

  it("does not crash when a score comes back as a non-number such as \"NaN\"", async () => {
    axios.get.mockResolvedValue({
      data: insights({
        overallRating: "NaN",
        reputationMetrics: { score: "NaN", badge: "Building Reputation", wilsonScore: "NaN" },
      }),
    });
    renderPage();
    expect(await screen.findByText("Wilson Score")).toBeInTheDocument();
    expect(screen.getByText("0.00")).toBeInTheDocument();
  });
});
