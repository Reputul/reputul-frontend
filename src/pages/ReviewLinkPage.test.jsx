// ADDED (review-request tracking): the customer's review link page, /r/:token
import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { vi } from "vitest";
import axios from "axios";
import ReviewLinkPage, { browser } from "./ReviewLinkPage";

vi.mock("axios");

const TOKEN = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQ";
const API = `/api/v1/public/review-requests/${TOKEN}`;
const GOOGLE = "https://search.google.com/local/writereview?placeid=abc";

const view = (overrides = {}) => ({
  businessName: "Torres Roofing",
  customerFirstName: "Mike",
  googleAvailable: true,
  facebookAvailable: true,
  yelpAvailable: false,
  feedbackSubmitted: false,
  ...overrides,
});

const renderAt = (path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/r/:token" element={<ReviewLinkPage />} />
        <Route path="/r/:token/feedback" element={<ReviewLinkPage mode="feedback" />} />
      </Routes>
    </MemoryRouter>
  );

const posts = (suffix) => axios.post.mock.calls.filter(([url]) => url.endsWith(`${API}${suffix}`));

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(browser, "go").mockImplementation(() => {});
  vi.spyOn(browser, "replace").mockImplementation(() => {});
  axios.get.mockResolvedValue({ data: view() });
  axios.post.mockImplementation((url, body) => {
    if (url.endsWith("/click")) {
      return Promise.resolve({ data: body?.platform === "google" ? { recorded: true, redirectUrl: GOOGLE } : { recorded: true } });
    }
    return Promise.resolve({ data: view({ submittedRating: body?.rating }) });
  });
});

describe("ReviewLinkPage", () => {
  test("greets the customer, records the visit and offers every review site that's set up", async () => {
    renderAt(`/r/${TOKEN}`);

    expect(await screen.findByRole("heading", { name: "Hi Mike, how did Torres Roofing do?" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /review on google/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /review on facebook/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /review on yelp/i })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /tell torres roofing privately/i })).toHaveAttribute(
      "href",
      `/r/${TOKEN}/feedback`
    );
    await waitFor(() => expect(posts("/click")).toHaveLength(1));
    expect(posts("/click")[0][1]).toEqual({});
  });

  test("a low rating still shows the public review options", async () => {
    renderAt(`/r/${TOKEN}`);

    userEvent.click(await screen.findByRole("button", { name: "1 out of 5 stars" }));

    expect(await screen.findByText(/thanks for the 1-star rating/i)).toBeInTheDocument();
    expect(posts("/rating")[0][1]).toEqual({ rating: 1 });
    expect(screen.getByRole("button", { name: /review on google/i })).toBeInTheDocument();
  });

  test("a review-site button records the tap and opens the URL the server returns", async () => {
    renderAt(`/r/${TOKEN}`);

    userEvent.click(await screen.findByRole("button", { name: /review on google/i }));

    await waitFor(() => expect(browser.go).toHaveBeenCalledWith(GOOGLE));
    expect(posts("/click").some(([, body]) => body?.platform === "google")).toBe(true);
  });

  test("?to=google goes straight to Google", async () => {
    renderAt(`/r/${TOKEN}?to=google`);

    await waitFor(() => expect(browser.replace).toHaveBeenCalledWith(GOOGLE));
    expect(axios.get).not.toHaveBeenCalled();
  });

  test("?to= a site that isn't set up shows the page with the reason", async () => {
    axios.post.mockImplementation((url, body) =>
      body?.platform === "yelp"
        ? Promise.reject({ response: { status: 404, data: { error: "That review site isn't set up for this business yet." } } })
        : Promise.resolve({ data: { recorded: true } })
    );

    renderAt(`/r/${TOKEN}?to=yelp`);

    expect(await screen.findByRole("alert")).toHaveTextContent("That review site isn't set up for this business yet.");
    expect(screen.getByRole("heading", { name: /how did torres roofing do/i })).toBeInTheDocument();
    expect(browser.replace).not.toHaveBeenCalled();
  });

  test("an unknown link explains itself", async () => {
    axios.get.mockRejectedValue({
      response: { status: 404, data: { error: "This link isn't valid anymore. Please contact the business directly." } },
    });

    renderAt(`/r/${TOKEN}`);

    expect(await screen.findByRole("heading", { name: "This link isn't working" })).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("This link isn't valid anymore");
  });

  test("private feedback checks the fields, then sends once", async () => {
    renderAt(`/r/${TOKEN}/feedback`);

    const send = await screen.findByRole("button", { name: "Send feedback" });
    userEvent.click(send);
    expect(await screen.findByRole("alert")).toHaveTextContent("Pick a star rating.");

    userEvent.click(screen.getByRole("radio", { name: "2 out of 5 stars" }));
    userEvent.click(send);
    expect(await screen.findByRole("alert")).toHaveTextContent("Write a few words");
    expect(screen.getByLabelText(/what should they know/i)).toHaveAttribute("aria-describedby", "comment-error");

    userEvent.type(screen.getByLabelText(/what should they know/i), "Gutters were left full of nails.");
    userEvent.click(send);

    expect(await screen.findByRole("heading", { name: "Thanks, Mike" })).toBeInTheDocument();
    expect(posts("/feedback")[0][1]).toEqual({ rating: 2, comment: "Gutters were left full of nails." });
    // The feedback page doesn't count as a new tap
    expect(posts("/click")).toHaveLength(0);
  });

  test("feedback already sent from this link shows the thank-you", async () => {
    axios.get.mockResolvedValue({ data: view({ feedbackSubmitted: true }) });

    renderAt(`/r/${TOKEN}/feedback`);

    expect(await screen.findByRole("heading", { name: "Thanks, Mike" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Send feedback" })).not.toBeInTheDocument();
  });
});
