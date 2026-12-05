// ADDED (review gating): every rating sees the same public review options, with private feedback alongside
import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { vi } from "vitest";
import axios from "axios";
import FeedbackGatePage from "./FeedbackGatePage";

vi.mock("axios");

const GOOGLE = "https://search.google.com/local/writereview?placeid=abc";
const FACEBOOK = "https://www.facebook.com/torresroofing/reviews";

// The shape the backend's FeedbackGateService.buildCompliantGateResponse returns
const rateResponse = (rating, overrides = {}) => ({
  routingDecision: rating >= 4 ? "PUBLIC_ENCOURAGED" : "DETAILED_FEEDBACK_ENCOURAGED",
  customerId: 42,
  businessName: "Torres Roofing",
  submittedRating: rating,
  googleReviewUrl: GOOGLE,
  facebookReviewUrl: FACEBOOK,
  yelpReviewUrl: null,
  privateFeedbackUrl: "https://app.reputul.com/feedback/42",
  success: true,
  ...overrides,
});

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={["/feedback-gate/42"]}>
      <Routes>
        <Route path="/feedback-gate/:customerId" element={<FeedbackGatePage />} />
      </Routes>
    </MemoryRouter>
  );

const rate = async (stars, response) => {
  axios.get.mockResolvedValue({
    data: { customer: { name: "Mike", serviceType: "roof repair" }, business: { name: "Torres Roofing" } },
  });
  axios.post.mockResolvedValue({ data: response ?? rateResponse(stars) });
  renderPage();
  fireEvent.click(await screen.findByRole("button", { name: `${stars} star${stars !== 1 ? "s" : ""}` }));
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  return screen.findByRole("heading", { name: "Would you share your experience?" });
};

const reviewSiteLinks = () =>
  within(screen.getByRole("list", { name: "Public review sites" })).getAllByRole("link");

describe("FeedbackGatePage", () => {
  afterEach(() => vi.clearAllMocks());

  it.each([1, 2, 3, 4, 5])("shows the same public review sites and a private option for a %i-star rating", async (stars) => {
    await rate(stars);

    const links = reviewSiteLinks();
    expect(links.map((a) => a.textContent)).toEqual(["Review on Google", "Review on Facebook"]);
    expect(links[0]).toHaveAttribute("href", GOOGLE);
    expect(links[1]).toHaveAttribute("href", FACEBOOK);
    expect(screen.getByRole("link", { name: "Send private feedback" })).toHaveAttribute("href", "/feedback/42");
    // Nothing is tucked away behind a collapsed section
    expect(document.querySelector("details")).toBeNull();
  });

  it("sends the rating to the backend", async () => {
    await rate(2);
    expect(axios.post).toHaveBeenCalledWith(
      expect.stringContaining("/api/v1/customers/42/rate"),
      { rating: 2, source: "feedback_gate" }
    );
  });

  it("still reads the older reviewUrls shape", async () => {
    await rate(5, { googleReviewUrl: undefined, facebookReviewUrl: undefined, reviewUrls: { google: GOOGLE } });
    expect(reviewSiteLinks().map((a) => a.getAttribute("href"))).toEqual([GOOGLE]);
  });

  it("offers private feedback as the main action when the business has no review sites set up", async () => {
    await rate(4, rateResponse(4, { googleReviewUrl: null, facebookReviewUrl: null }));
    expect(screen.queryByRole("list", { name: "Public review sites" })).toBeNull();
    expect(screen.getByRole("link", { name: "Send your feedback" })).toHaveAttribute("href", "/feedback/42");
  });

  it("doesn't show customers a 'Google Compliant' claim", async () => {
    await rate(1);
    expect(screen.queryByText(/google compliant/i)).toBeNull();
  });
});
