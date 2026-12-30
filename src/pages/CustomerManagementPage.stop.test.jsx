// ADDED (STOP lock): staff can't turn texts back on for a customer who replied STOP
import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import axios from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CustomerManagementPage from "./CustomerManagementPage";

vi.mock("axios");
vi.mock("../context/AuthContext", () => ({ useAuth: () => ({ token: "t" }) }));

const sam = {
  id: 5,
  name: "Sam Lee",
  email: "sam@test.example",
  phone: "+13035550100",
  serviceDate: "2026-12-01",
  serviceType: "Roof repair",
  status: "COMPLETED",
  tags: [],
  notes: "",
  business: { id: 3, name: "Acme Roofing" },
  smsOptIn: true,
  smsConsentMethod: "WRITTEN", // STOP leaves the earlier opt-in in place
  smsOptOut: true,
  smsOptOutMethod: "STOP_REPLY",
};

const show = async (customer) => {
  axios.get.mockImplementation((url) => {
    if (url.includes("/dashboard")) return Promise.resolve({ data: [{ id: 3, name: "Acme Roofing" }] });
    if (url.includes("/customers")) return Promise.resolve({ data: [customer] });
    return Promise.resolve({ data: [] });
  });
  render(<MemoryRouter><CustomerManagementPage /></MemoryRouter>);
  await screen.findByTitle("Agreed to texts");
};
const openEdit = async () => {
  fireEvent.click(await screen.findByRole("button", { name: "Edit Customer" }));
  return screen.findByRole("checkbox", { name: "Agreed to texts" });
};

describe("CustomerManagementPage: customer replied STOP", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(window, "alert").mockImplementation(() => {});
    axios.put.mockResolvedValue({ data: {} });
  });

  it.each(["STOP_REPLY", undefined])("offers no way to turn texts on (method %s)", async (smsOptOutMethod) => {
    await show({ ...sam, smsOptOutMethod });
    fireEvent.click(screen.getByTitle("Agreed to texts"));
    expect(screen.getByText(/Sam Lee replied STOP/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /mark as agreed|turn texts back on/i })).not.toBeInTheDocument();
  });

  it("still lets staff undo an opt-out they recorded", async () => {
    await show({ ...sam, smsOptOutMethod: "MANUAL" });
    fireEvent.click(screen.getByTitle("Agreed to texts"));
    expect(screen.getByRole("button", { name: "Turn texts back on" })).toBeInTheDocument();
  });

  it("locks the consent box in the edit form, and other changes still save", async () => {
    await show(sam);
    const box = await openEdit();
    expect(box).toBeDisabled();
    expect(box).not.toBeChecked();
    expect(box).toHaveAccessibleDescription(/replied STOP/);
    fireEvent.change(screen.getByDisplayValue("Sam Lee"), { target: { value: "Sam Leigh" } });
    fireEvent.click(screen.getByRole("button", { name: /update customer|save/i }));
    await waitFor(() => expect(axios.put).toHaveBeenCalled());
    expect(axios.put.mock.calls[0][1]).toMatchObject({ name: "Sam Leigh" });
    expect(axios.put.mock.calls[0][1]).not.toHaveProperty("smsOptOut");
  });

  it("leaves the box usable for everyone else", async () => {
    await show({ ...sam, smsOptOut: false, smsOptOutMethod: null });
    const box = await openEdit();
    expect(box).toBeEnabled();
    expect(box).toBeChecked();
  });
});
