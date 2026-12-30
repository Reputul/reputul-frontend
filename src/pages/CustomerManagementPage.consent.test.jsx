// ADDED (text consent): marking customers as agreeing to texts, one at a time, in bulk and by import
import React from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import axios from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CustomerManagementPage from "./CustomerManagementPage";

vi.mock("axios");
vi.mock("../context/AuthContext", () => ({ useAuth: () => ({ token: "t" }) }));

const ana = {
  id: 7, name: "Ana Ruiz", email: null, phone: "+13035550101", serviceDate: "2026-12-01", serviceType: "Gutters",
  status: "COMPLETED", tags: [], notes: "", business: { id: 3, name: "Acme Roofing" }, smsOptIn: false, smsOptOut: false,
};
const agreed = { ...ana, id: 8, name: "Bo Diaz", email: "bo@test.example", smsOptIn: true, smsConsentMethod: "ONLINE_FORM" };
const WARNING = "Only mark customers who agreed to get texts from you.";

const show = async (customers) => {
  axios.get.mockImplementation((url) => {
    if (url.includes("/dashboard")) return Promise.resolve({ data: [{ id: 3, name: "Acme Roofing" }] });
    if (url.includes("/customers")) return Promise.resolve({ data: customers });
    return Promise.resolve({ data: [] });
  });
  render(<MemoryRouter><CustomerManagementPage /></MemoryRouter>);
  await screen.findAllByTitle("Agreed to texts");
};
const pick = (value) => fireEvent.change(screen.getByLabelText("How did they agree?"), { target: { value } });
const posts = (path) => axios.post.mock.calls.filter(([url]) => url.endsWith(path));

describe("CustomerManagementPage: agreed to texts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(window, "alert").mockImplementation(() => {});
    axios.put.mockResolvedValue({ data: {} });
  });

  it("marks one customer, only after asking how they agreed", async () => {
    await show([ana]);
    fireEvent.click(screen.getByTitle("Agreed to texts"));
    expect(screen.getByText(WARNING)).toBeInTheDocument();
    const button = screen.getByRole("button", { name: "Mark as agreed" });
    expect(button).toBeDisabled();
    pick("IN_PERSON_OR_PHONE");
    fireEvent.click(button);
    await waitFor(() => expect(axios.put).toHaveBeenCalled());
    expect(axios.put.mock.calls[0][0]).toMatch(/\/api\/v1\/customers\/7$/);
    expect(axios.put.mock.calls[0][1]).toMatchObject({ businessId: 3, smsOptIn: true, smsConsentMethod: "IN_PERSON_OR_PHONE" });
  });

  it("searches customers who have no email", async () => {
    await show([ana, agreed]);
    fireEvent.change(screen.getByPlaceholderText(/search/i), { target: { value: "bo d" } });
    await waitFor(() => expect(screen.getAllByTitle("Agreed to texts")).toHaveLength(1));
  });

  it("edit: a new number unticks the box, and the old one brings it back", async () => {
    await show([agreed]);
    fireEvent.click(screen.getByRole("button", { name: "Edit Customer" }));
    const box = await screen.findByRole("checkbox", { name: "Agreed to texts" });
    expect(box).toBeChecked();
    expect(screen.getByLabelText("How did they agree?")).toHaveValue("ONLINE_FORM");
    const phone = document.querySelector('input[name="phone"]');
    fireEvent.change(phone, { target: { name: "phone", value: "3035550199" } });
    expect(box).not.toBeChecked();
    fireEvent.change(phone, { target: { name: "phone", value: "(303) 555-0101" } });
    expect(box).toBeChecked();
  });

  it("bulk: needs a method, shows the warning, and says who was skipped", async () => {
    axios.post.mockResolvedValue({ data: { marked: 1, alreadyAgreed: 1, stopped: 0, noPhone: 0 } });
    await show([ana, agreed]);
    fireEvent.click(screen.getAllByRole("checkbox")[0]);
    fireEvent.click(await screen.findByRole("button", { name: "Select all 2" }));
    fireEvent.click(await screen.findByRole("button", { name: "Mark as agreed to texts" }));
    const dialog = screen.getByRole("dialog", { name: "Mark as agreed to texts" });
    expect(within(dialog).getByText(WARNING)).toBeInTheDocument();
    const confirm = within(dialog).getByRole("button", { name: "They agreed: mark 2 customers" });
    fireEvent.click(confirm);
    expect(within(dialog).getByRole("alert")).toHaveTextContent("Choose how they agreed to texts.");
    expect(posts("/sms-consents")).toHaveLength(0);
    pick("WRITTEN");
    fireEvent.click(confirm);
    expect(await within(dialog).findByText("Marked 1 customer.")).toBeInTheDocument();
    expect(within(dialog).getByText("1 customer had already agreed.")).toBeInTheDocument();
    const body = posts("/sms-consents")[0][1];
    expect(body).toMatchObject({ smsConsentMethod: "WRITTEN", confirmed: true });
    expect([...body.customerIds].sort()).toEqual([7, 8]);
  });

  it("import: asks to confirm before saving customers marked as agreed", async () => {
    axios.post.mockImplementation((url, form) =>
      form.get("confirmed") === "true"
        ? Promise.resolve({ data: { added: 2, alreadyCustomers: 0, skipped: 1, agreed: 1, problemCount: 1, problems: [{ row: 3, message: "Add an email or phone." }] } })
        : Promise.reject({ response: { status: 409, data: { code: "CONSENT_CONFIRMATION_NEEDED", agreed: 1, error: "x" } } })
    );
    await show([ana]);
    fireEvent.click(screen.getByRole("button", { name: "Import customers" }));
    fireEvent.click(screen.getByRole("button", { name: "Import" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Choose a CSV file.");
    const file = new File(["Name,Phone\nMike,3035550100"], "c.csv", { type: "text/csv" });
    fireEvent.change(screen.getByLabelText("CSV file"), { target: { files: [file] } });
    fireEvent.click(screen.getByRole("button", { name: "Import" }));
    expect(await screen.findByText(WARNING)).toBeInTheDocument();
    expect(screen.getByText("Your file says 1 customer agreed to texts.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "They agreed: import" }));
    expect(await screen.findByText("Added 2 customers.")).toBeInTheDocument();
    expect(screen.getByText(/Add an email or phone\./)).toBeInTheDocument();
    expect(posts("/imports").map(([, f]) => [f.get("businessId"), f.get("confirmed")])).toEqual([["3", "false"], ["3", "true"]]);
  });
});
