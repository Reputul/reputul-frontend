// ADDED (texting setup)
import React from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import axios from "axios";
import AdminTextingPage from "./AdminTextingPage";

vi.mock("axios");
vi.mock("../context/AuthContext", () => ({ useAuth: () => ({ token: "t" }) }));

const REGISTERED = "This number is used only by Acme LLC, the end business, in a dedicated subaccount of Reputul, LLC (ISV).";
const request = {
  id: 7, status: "RECEIVED", legalName: "Acme LLC", customerFacingName: "Acme", companyType: "PRIVATE_PROFIT", einLast4: "6789",
  einSaved: true, street: "1 Main St", city: "Denver", state: "CO", postalCode: "80202", website: "https://a.example.com",
  privacyPolicyUrl: "https://a.example.com/p", termsUrl: "https://a.example.com/t", optInType: "VERBAL", contactFirstName: "Ann",
  contactLastName: "Lee", contactEmail: "ann@a.example.com", contactPhone: "+13035550142", version: 3, certifiedByName: "Ann",
  certificationText: "This is accurate", certifiedAt: "2026-12-30T10:00:00Z", submittedAt: "2026-12-30T10:00:00Z",
  filledIn: { useCases: ["MARKETING", "CUSTOMER_CARE"], monthlyVolume: "100", sampleMessage: "Acme: please review", additionalInfo: REGISTERED },
};
const detail = (change = {}) => ({
  organizationId: 3, organizationName: "Acme", proofUrl: "https://app.reputul.com/optin/tok", einViews: [], request: { ...request, ...change },
});
const show = (path) => render(<MemoryRouter initialEntries={[path]}><AdminTextingPage /></MemoryRouter>);

describe("AdminTextingPage", () => {
  const writeText = vi.fn();
  beforeEach(() => {
    vi.resetAllMocks();
    writeText.mockResolvedValue();
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  });

  it("lists requests and opens one", async () => {
    axios.get.mockImplementation((url) =>
      Promise.resolve({ data: /\/7$/.test(url) ? detail() : { items: [{ ...request, organizationName: "Acme" }], page: 0, totalPages: 1, total: 1 } })
    );
    show("/admin/texting");
    fireEvent.click(await screen.findByRole("button", { name: "Open Acme" }));
    expect(await screen.findByText("https://a.example.com/p")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Copy Legal business name" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("Acme LLC"));
    fireEvent.click(screen.getByRole("button", { name: "Copy Public link to the picture" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("https://app.reputul.com/optin/tok"));
    // The exact registration wording, unlike the plain line owners see
    expect(screen.getByText(REGISTERED)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Copy Additional info" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(REGISTERED));
  });

  it("tells anyone else they don't have access", async () => {
    axios.get.mockRejectedValue({ response: { status: 403 } });
    show("/admin/texting?request=7");
    expect(await screen.findByRole("alert")).toHaveTextContent("You don't have access to this page.");
  });

  it("shows the EIN only when asked, and hides it again", async () => {
    axios.get.mockResolvedValue({ data: detail() });
    show("/admin/texting?request=7");
    expect(await screen.findByTestId("ein")).toHaveTextContent("••-•••6789");
    expect(axios.post).not.toHaveBeenCalled();
    axios.post.mockResolvedValue({ data: { ein: "12-3456789" } });
    fireEvent.click(screen.getByRole("button", { name: "Show EIN" }));
    await waitFor(() => expect(screen.getByTestId("ein")).toHaveTextContent("12-3456789"));
    expect(axios.post.mock.calls[0][0]).toMatch(/\/admin\/texting-requests\/7\/ein-views$/);
    fireEvent.click(screen.getByRole("button", { name: "Hide" }));
    expect(screen.getByTestId("ein")).toHaveTextContent("••-•••6789");
  });

  it("needs a reason before asking for a fix", async () => {
    axios.get.mockResolvedValue({ data: detail() });
    show("/admin/texting?request=7");
    fireEvent.click(await screen.findByRole("button", { name: "Needs a fix" }));
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Send to owner" }));
    expect(within(dialog).getByRole("alert")).toHaveTextContent("Say what the owner needs to fix.");
    expect(axios.patch).not.toHaveBeenCalled();
    fireEvent.change(within(dialog).getByLabelText("Reason"), { target: { value: "Name doesn't match" } });
    axios.patch.mockResolvedValue({ data: detail({ status: "NEEDS_FIX", fixReason: "Name doesn't match" }) });
    fireEvent.click(within(dialog).getByRole("button", { name: "Send to owner" }));
    expect(await screen.findByText("Asked the owner to fix: Name doesn't match")).toBeInTheDocument();
    expect(axios.patch.mock.calls[0][1]).toEqual({ status: "NEEDS_FIX", reason: "Name doesn't match", version: 3 });
  });

  it("warns before approving, then the EIN is gone", async () => {
    axios.get.mockResolvedValue({ data: detail({ status: "IN_REVIEW" }) });
    show("/admin/texting?request=7");
    fireEvent.click(await screen.findByRole("button", { name: "Approve" }));
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("This can't be undone.");
    axios.patch.mockRejectedValueOnce({ response: { status: 409, data: { error: "This request changed since you opened it." } } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Approve" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("changed since you opened it");
    axios.patch.mockResolvedValue({ data: detail({ status: "APPROVED", einSaved: false }) });
    fireEvent.click(within(dialog).getByRole("button", { name: "Approve" }));
    expect(await screen.findByText("The full EIN was deleted on approval.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Show EIN" })).not.toBeInTheDocument();
  });
});
