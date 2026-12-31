// ADDED (sms quiet hours): the business's time zone on Business Profile
import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { vi } from "vitest";
import axios from "axios";
import { toast } from "sonner";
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

// ADDED (logo storage)
describe("Business Profile logo", () => {
  afterEach(() => vi.clearAllMocks());

  it("says when the saved logo can't be found", () => {
    business = { id: 10, name: "Acme Roofing", logoUrl: "https://api.example.com/old.png" };
    render(<BusinessSettingsPage />);
    expect(screen.getByText("Logo uploaded and active")).toBeInTheDocument();
    fireEvent.error(screen.getByAltText("Business logo"));
    expect(screen.getByRole("status")).toHaveTextContent("We can't find your logo. Please upload it again.");
    expect(screen.queryByText("Logo uploaded and active")).not.toBeInTheDocument();
  });

  it("only takes PNG and JPG, and gives the server's reason", async () => {
    axios.post.mockRejectedValue({ response: { data: { error: "Only an owner or admin can change the logo." } } });
    const { container } = render(<BusinessSettingsPage />);
    const input = container.querySelector("#logo-upload");
    fireEvent.change(input, { target: { files: [new File(["x"], "a.svg", { type: "image/svg+xml" })] } });
    expect(toast.error).toHaveBeenCalledWith("Use a PNG or JPG picture.");
    expect(axios.post).not.toHaveBeenCalled();
    fireEvent.change(input, { target: { files: [new File(["x"], "a.png", { type: "image/png" })] } });
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Only an owner or admin can change the logo."));
  });
});
