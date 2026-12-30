// ADDED (popups): disconnecting from Add Accounts asks once, then really calls the API
import React from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import axios from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";
import SettingsPage from "./SettingsPage";

vi.mock("axios");
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("../context/AuthContext", () => ({ useAuth: () => ({ token: "t" }) }));
const business = { id: 7, name: "Apex Roofing" };
vi.mock("../context/BusinessContext", () => ({ useBusiness: () => ({ selectedBusiness: business }) }));

const openDisconnect = async () => {
  render(<MemoryRouter><SettingsPage /></MemoryRouter>);
  await screen.findByRole("button", { name: "Options" });
  fireEvent.click(screen.getByRole("button", { name: "ADD ACCOUNTS" }));
  fireEvent.click(screen.getByRole("button", { name: "DISCONNECT" }));
  return screen.findByRole("dialog", { name: "Disconnect Facebook?" });
};

describe("SettingsPage: disconnect from Add Accounts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    axios.get.mockImplementation((url) =>
      Promise.resolve({
        data: url.includes("/platforms/business/") ? [{ id: 42, platform: "FACEBOOK", status: "ACTIVE" }] : {},
      })
    );
    axios.delete.mockResolvedValue({});
  });

  it("asks once, then deletes the connection by its id", async () => {
    const dialog = await openDisconnect();
    expect(axios.delete).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole("button", { name: "Disconnect" }));
    await waitFor(() => expect(axios.delete).toHaveBeenCalledTimes(1));
    expect(axios.delete.mock.calls[0][0]).toMatch(/\/api\/v1\/platforms\/42$/);
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("keeps the connection when cancelled", async () => {
    const dialog = await openDisconnect();
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(axios.delete).not.toHaveBeenCalled();
  });
});
