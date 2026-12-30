// ADDED (popups): deleting a customer asks in an in-app dialog, and messages show in the page, not in browser popups.
import React from "react";
import { render, screen, waitFor, within, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";
import axios from "axios";
import { toast } from "sonner";
import CustomerManagementPage from "./CustomerManagementPage";

vi.mock("axios");
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("../context/AuthContext", () => ({ useAuth: () => ({ token: "t" }) }));

const mike = {
  id: 41,
  name: "Mike Smith",
  email: "mike@example.com",
  phone: "",
  serviceDate: "2026-12-01",
  serviceType: "Roof repair",
  status: "COMPLETED",
  tags: [],
  notes: "",
  business: { id: 3, name: "Acme Roofing" },
};

function mockLoad() {
  axios.get.mockImplementation((url) => {
    if (url.includes("/dashboard")) return Promise.resolve({ data: [{ id: 3, name: "Acme Roofing" }] });
    if (url.includes("/customers")) return Promise.resolve({ data: [mike] });
    return Promise.resolve({ data: [] });
  });
}

async function openMikeDetails() {
  render(
    <MemoryRouter>
      <CustomerManagementPage />
    </MemoryRouter>
  );
  const heading = await screen.findByRole("heading", { name: "Mike Smith" });
  // The card's view button is the first button in the card's header row
  const card = heading.closest("div.rounded-xl");
  fireEvent.click(within(card).getAllByRole("button")[0]);
  return screen.getByRole("button", { name: "Delete" });
}

describe("CustomerManagementPage popups", () => {
  let alertSpy;
  let confirmSpy;
  beforeEach(() => {
    alertSpy = vi.spyOn(window, "alert").mockImplementation(() => {});
    confirmSpy = vi.spyOn(window, "confirm").mockImplementation(() => true);
    mockLoad();
  });
  afterEach(() => {
    vi.clearAllMocks();
    alertSpy.mockRestore();
    confirmSpy.mockRestore();
  });

  it("names the customer in the delete dialog and deletes on confirm", async () => {
    axios.delete.mockResolvedValue({});
    const deleteButton = await openMikeDetails();
    fireEvent.click(deleteButton);

    const dialog = screen.getByRole("dialog", { name: "Delete Mike Smith?" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Delete customer" }));

    await waitFor(() => expect(axios.delete).toHaveBeenCalledWith(expect.stringContaining("/api/v1/customers/41"), expect.anything()));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Deleted Mike Smith"));
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(alertSpy).not.toHaveBeenCalled();
  });

  it("does nothing when the owner cancels", async () => {
    const deleteButton = await openMikeDetails();
    fireEvent.click(deleteButton);
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Delete Mike Smith?" })).toBeNull());
    expect(axios.delete).not.toHaveBeenCalled();
  });

  it("shows a failed delete next to the customer, in plain words", async () => {
    axios.delete.mockRejectedValue({ response: { status: 500, data: { error: "INTERNAL_ERROR" } } });
    const deleteButton = await openMikeDetails();
    fireEvent.click(deleteButton);
    fireEvent.click(screen.getByRole("button", { name: "Delete customer" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't delete Mike Smith. Try again.");
    expect(screen.queryByText("INTERNAL_ERROR")).toBeNull();
    expect(alertSpy).not.toHaveBeenCalled();
  });

  it("shows a load failure in the page with Try again", async () => {
    axios.get.mockRejectedValue({ message: "Network Error" });
    render(
      <MemoryRouter>
        <CustomerManagementPage />
      </MemoryRouter>
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(/check your connection/i);
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
    expect(alertSpy).not.toHaveBeenCalled();
  });

  // ADDED (popups): the consent update used to go to "/api/v1/ scustomers/..." and always failed
  it("turns texts on at the customer's real address", async () => {
    const withPhone = { ...mike, phone: "+13035550100", smsOptIn: false, smsOptOut: false };
    axios.get.mockImplementation((url) => {
      if (url.includes("/dashboard")) return Promise.resolve({ data: [{ id: 3, name: "Acme Roofing" }] });
      if (url.includes("/customers")) return Promise.resolve({ data: [withPhone] });
      return Promise.resolve({ data: [] });
    });
    axios.put.mockResolvedValue({ data: {} });
    render(
      <MemoryRouter>
        <CustomerManagementPage />
      </MemoryRouter>
    );
    fireEvent.click(await screen.findByTitle("Manage SMS Consent"));
    fireEvent.click(screen.getByRole("button", { name: "Enable SMS Consent" }));

    await waitFor(() =>
      expect(axios.put).toHaveBeenCalledWith(
        expect.stringMatching(/\/api\/v1\/customers\/41$/),
        expect.objectContaining({ smsOptIn: true, smsOptOut: false }),
        expect.anything()
      )
    );
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Texts turned on for Mike Smith"));
  });
});
