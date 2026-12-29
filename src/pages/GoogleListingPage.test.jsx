// ADDED (Google listing choice)
import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { vi } from "vitest";
import GoogleListingPage from "./GoogleListingPage";
import * as googleApi from "../api/googleApi";

const refreshBusinesses = vi.fn();
vi.mock("../context/BusinessContext", () => ({
  useBusiness: () => ({ businesses: [{ id: 10, name: "Le Palace" }], refreshBusinesses }),
}));
vi.mock("../api/googleApi", async (importOriginal) => ({
  ...(await importOriginal()),
  fetchGoogleListings: vi.fn(),
  chooseGoogleListing: vi.fn(),
}));
vi.mock("../components/settings/GoogleConnectionModal", () => ({ default: () => <div role="dialog">Sign in</div> }));

const palace = { locationName: "locations/2", title: "Le Palace", address: "1 Main St", suggested: true };
const other = { locationName: "locations/1", title: "Another Client", address: null, suggested: false };

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={["/connect/google?businessId=10"]}>
      <Routes>
        <Route path="/connect/google" element={<GoogleListingPage />} />
        <Route path="/reviews" element={<p>all reviews</p>} />
      </Routes>
    </MemoryRouter>
  );

describe("GoogleListingPage", () => {
  afterEach(() => vi.clearAllMocks());

  it("pre-selects the clear match, connects it and leads to the reviews", async () => {
    googleApi.fetchGoogleListings.mockResolvedValue([palace, other]);
    googleApi.chooseGoogleListing.mockResolvedValue({ businessId: 10, listingName: "Le Palace", syncSucceeded: true, reviewsImported: 12 });
    renderPage();

    expect(await screen.findByRole("radio", { name: /le palace/i })).toBeChecked();
    await userEvent.click(screen.getByRole("button", { name: "Connect this listing" }));

    expect(googleApi.chooseGoogleListing).toHaveBeenCalledWith(10, "locations/2");
    expect(await screen.findByRole("status")).toHaveTextContent("We brought in 12 reviews");
    expect(refreshBusinesses).toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "See my reviews" }));
    expect(screen.getByText("all reviews")).toBeInTheDocument();
  });

  it("makes the owner choose when nothing clearly matches", async () => {
    googleApi.fetchGoogleListings.mockResolvedValue([other, { ...palace, suggested: false }]);
    renderPage();
    await screen.findByRole("radio", { name: /another client/i });
    expect(screen.getByRole("button", { name: "Connect this listing" })).toBeDisabled();
    await userEvent.click(screen.getByRole("radio", { name: /le palace/i }));
    expect(screen.getByRole("button", { name: "Connect this listing" })).toBeEnabled();
  });

  it("shows the server's message and offers signing in again", async () => {
    googleApi.fetchGoogleListings.mockRejectedValue({ response: { data: { detail: "Your Google sign-in has expired." } } });
    renderPage();
    expect(await screen.findByRole("alert")).toHaveTextContent("sign-in has expired");
    await userEvent.click(screen.getByRole("button", { name: "Use another Google account" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("explains an account with no listings", async () => {
    googleApi.fetchGoogleListings.mockResolvedValue([]);
    renderPage();
    expect(await screen.findByText(/doesn't manage any listings/i)).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("button", { name: "Connect this listing" })).not.toBeInTheDocument());
  });
});
