// ADDED (sms quiet hours): the business's time zone on Business Profile
import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { vi } from "vitest";
import axios from "axios";
import BusinessSettingsPage from "./BusinessSettingsPage";

vi.mock("axios");
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("../context/AuthContext", () => ({ useAuth: () => ({ token: "t" }) }));
const refreshBusinesses = vi.fn();
let business = { id: 10, name: "Acme Roofing", timeZone: null };
vi.mock("../context/BusinessContext", () => ({
  useBusiness: () => ({ selectedBusiness: business, refreshBusinesses }),
}));

describe("Business Profile time zone", () => {
  afterEach(() => vi.clearAllMocks());

  it("says what it's for and saves the chosen zone", async () => {
    axios.put.mockResolvedValue({ data: {} });
    render(<BusinessSettingsPage />);
    const select = screen.getByLabelText("Time zone");
    expect(select).toHaveValue("");
    expect(screen.getByText(/only go out 8 AM–8 PM in this time zone/)).toBeInTheDocument();

    fireEvent.change(select, { target: { value: "America/Chicago" } });
    fireEvent.click(screen.getByRole("button", { name: /save/i }));

    await waitFor(() => expect(axios.put).toHaveBeenCalled());
    expect(axios.put.mock.calls[0][1]).toMatchObject({ timeZone: "America/Chicago" });
  });

  it("sends no zone when none is picked, so the saved one stays", async () => {
    axios.put.mockResolvedValue({ data: {} });
    render(<BusinessSettingsPage />);
    fireEvent.click(screen.getByRole("button", { name: /save/i }));
    await waitFor(() => expect(axios.put).toHaveBeenCalled());
    expect(axios.put.mock.calls[0][1].timeZone).toBeNull();
  });

  it("shows a zone set elsewhere", () => {
    business = { id: 10, name: "Acme Roofing", timeZone: "America/Denver" };
    render(<BusinessSettingsPage />);
    expect(screen.getByLabelText("Time zone")).toHaveValue("America/Denver");
  });
});
