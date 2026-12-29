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

  it("explains a listing linked by name while sign-in isn't available", async () => {
    mockApi(google({ connectionMethod: "PLACES" }));
    renderPage();
    expect(await screen.findByText(/isn't available yet/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Connect Google" })).not.toBeInTheDocument();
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
