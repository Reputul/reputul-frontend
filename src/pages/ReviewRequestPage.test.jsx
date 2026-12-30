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
    axios.post.mockResolvedValue({ data: { textingOn: true, smsText: "Hi", smsSegments: 1 } });
  });
  afterEach(() => vi.clearAllMocks());

  it("opens the Ask form from the main button", async () => {
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "Ask for a review" }));
    expect(screen.getByRole("dialog", { name: "Ask for a review" })).toBeInTheDocument();
    expect(await screen.findByRole("radio", { name: "Both" })).toBeInTheDocument();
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

  // ADDED (text consent)
  it.each([[true, 2], [false, 1]])("sending to saved customers: texting on = %s shows %s ways to send", async (textingOn, count) => {
    axios.get.mockImplementation((url) =>
      Promise.resolve({ data: url.includes("/customers") ? [{ id: 1, name: "Mike", email: "m@example.test", phone: "3035550100" }] : [] })
    );
    axios.post.mockResolvedValue({ data: { textingOn, smsText: "Hi", smsSegments: 1 } });
    renderPage();
    await waitFor(() => expect(axios.post).toHaveBeenCalled());
    await waitFor(() => {
      if (!screen.queryByText("Choose Delivery Method")) {
        fireEvent.click(screen.getByRole("button", { name: "Send to saved customers" }));
      }
      expect(screen.queryByText("Choose Delivery Method")).toBeInTheDocument();
    });
    await waitFor(() => expect(screen.getAllByRole("radio")).toHaveLength(count));
    expect(screen.queryAllByText(/Texting isn't on for your business yet/)).toHaveLength(textingOn ? 0 : 1);
  });

  it("Escape closes the form", async () => {
    renderPage("/review-requests?ask=1");
    await screen.findByRole("dialog");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
