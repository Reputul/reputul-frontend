// CHANGED (ask for review): one-off sends moved from the old Quick Send tab to the shared Ask form; these tests
// cover how the page opens it. The form itself is tested in components/ask/AskForReviewForm.test.jsx.
import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import { vi } from "vitest";
import axios from "axios";
import ReviewRequestsPage from "./ReviewRequestPage";

vi.mock("axios");
vi.mock("../context/AuthContext", () => ({ useAuth: () => ({ token: "t" }) }));
vi.mock("../context/BusinessContext", () => ({
  useBusiness: () => ({ selectedBusiness: { id: 10, name: "Acme Roofing" } }),
}));

const ShowSearch = () => <div data-testid="search">{useLocation().search}</div>;

const renderPage = (path = "/review-requests") =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path="/review-requests"
          element={
            <>
              <ReviewRequestsPage />
              <ShowSearch />
            </>
          }
        />
      </Routes>
    </MemoryRouter>
  );

describe("ReviewRequestPage asking for a review", () => {
  beforeEach(() => {
    axios.get.mockResolvedValue({ data: [] });
    axios.post.mockResolvedValue({ data: { smsText: "Hi", smsSegments: 1 } });
  });
  afterEach(() => vi.clearAllMocks());

  it("opens the Ask form from the main button", async () => {
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "Ask for a review" }));
    expect(screen.getByRole("dialog", { name: "Ask for a review" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Both" })).toBeInTheDocument();
  });

  it("opens the Ask form straight away from the Ask tab (?ask=1), then drops the flag", async () => {
    renderPage("/review-requests?ask=1");
    expect(await screen.findByRole("dialog", { name: "Ask for a review" })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByTestId("search")).toHaveTextContent(""));
  });

  it("with no saved customers, 'Send to saved customers' opens the Ask form", async () => {
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "Send to saved customers" }));
    expect(screen.getByRole("dialog", { name: "Ask for a review" })).toBeInTheDocument();
  });

  it("Escape closes the form", async () => {
    renderPage("/review-requests?ask=1");
    await screen.findByRole("dialog");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
