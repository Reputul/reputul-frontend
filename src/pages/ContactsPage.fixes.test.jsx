// ADDED (contact fixes): adding a contact, importing a CSV and the numbers at the top
import React from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ContactsPage from "./ContactsPage";
import { guessMapping } from "../components/contacts/ImportModal";
import { contactsApi } from "../api/Contacts";

vi.mock("axios", async (original) => {
  const real = await original();
  return { ...real, default: Object.assign(real.default, { get: vi.fn(() => Promise.resolve({ data: [] })) }) };
});
vi.mock("../context/AuthContext", () => ({ useAuth: () => ({ token: "t" }) }));
vi.mock("../api/Contacts", async (original) => ({
  ...(await original()),
  contactsApi: {
    getContacts: vi.fn(), getContactStats: vi.fn(), createContact: vi.fn(), prepareCsvImport: vi.fn(), commitCsvImport: vi.fn(),
  },
}));

const refused = (detail) => Promise.reject({ response: { status: 400, data: { detail } } });
const show = async () => {
  render(<MemoryRouter><ContactsPage /></MemoryRouter>);
  await waitFor(() => expect(contactsApi.getContactStats).toHaveBeenCalled());
};
const tile = (label) => screen.getByText(label).nextSibling;

describe("ContactsPage: numbers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    contactsApi.getContacts.mockResolvedValue({ data: { content: [], totalPages: 0, totalElements: 5 } });
  });

  it("shows the server's numbers", async () => {
    contactsApi.getContactStats.mockResolvedValue({
      data: { totalContacts: 5, contactsWithPhone: 4, contactsWithEmail: 3, smsOptIn: 0, emailOptIn: 2, contactsThisMonth: 1 },
    });
    await show();
    await waitFor(() => expect(tile("With Phone")).toHaveTextContent("4"));
    expect(tile("With Email")).toHaveTextContent("3");
    expect(tile("SMS Opt-In (not used for sending)")).toHaveTextContent("0");
    expect(tile("Email Opt-In")).toHaveTextContent("2");
    expect(tile("Added This Month")).toHaveTextContent("1");
  });

  it("shows dashes, not zeros, when they can't be loaded", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    contactsApi.getContactStats.mockRejectedValue(new Error("down"));
    await show();
    expect(tile("With Phone")).toHaveTextContent("—");
  });
});

describe("ContactsPage: add a contact", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    contactsApi.getContacts.mockResolvedValue({ data: { content: [], totalPages: 0, totalElements: 0 } });
    contactsApi.getContactStats.mockResolvedValue({ data: {} });
    await show();
    fireEvent.click(screen.getAllByRole("button", { name: /Add.*Contact/ })[0]);
    fireEvent.change(document.querySelector('form input[name="name"]'), { target: { name: "name", value: "Ana" } });
  });
  const submit = () => fireEvent.submit(document.querySelector('form input[name="name"]').closest("form"));

  it("saves with consent left unanswered", async () => {
    contactsApi.createContact.mockResolvedValue({ data: {} });
    submit();
    expect(await screen.findByText("Contact created successfully!")).toBeInTheDocument();
    expect(contactsApi.createContact.mock.calls[0][0]).toMatchObject({ name: "Ana", smsConsent: null, emailConsent: null });
  });

  it("saves the consent button that was clicked, even twice", async () => {
    contactsApi.createContact.mockResolvedValue({ data: {} });
    const [sms, email] = screen.getAllByRole("button", { name: "No" });
    fireEvent.click(sms);
    const yes = within(email.parentElement).getByRole("button", { name: "Yes" });
    fireEvent.click(yes);
    fireEvent.click(yes);
    expect(yes).toHaveAttribute("aria-pressed", "true");
    submit();
    await waitFor(() => expect(contactsApi.createContact).toHaveBeenCalled());
    expect(contactsApi.createContact.mock.calls[0][0]).toMatchObject({ smsConsent: false, emailConsent: true });
  });

  it("says inside the form why it was refused", async () => {
    contactsApi.createContact.mockImplementation(() => refused("Contact already exists: email match found"));
    submit();
    await waitFor(() => expect(within(document.querySelector('form input[name="name"]').closest("form")).getByRole("alert"))
      .toHaveTextContent("Contact already exists: email match found"));
  });
});

describe("ContactsPage: import", () => {
  const done = { insertedCount: 1, updatedCount: 0, skippedCount: 0, errorCount: 0, sampleErrors: [] };

  beforeEach(async () => {
    vi.clearAllMocks();
    contactsApi.getContacts.mockResolvedValue({ data: { content: [], totalPages: 0, totalElements: 0 } });
    contactsApi.getContactStats.mockResolvedValue({ data: {} });
  });
  const upload = async (csv, detectedHeaders) => {
    await show();
    contactsApi.prepareCsvImport.mockResolvedValue({ data: { uploadId: "u-1", detectedHeaders, sampleRows: [{ [detectedHeaders[0]]: "Sample" }], totalRows: 1 } });
    fireEvent.click(screen.getAllByRole("button", { name: /Import.*CSV/ })[0]);
    fireEvent.change(screen.getByLabelText("CSV file"), { target: { files: [new File([csv], "c.csv", { type: "text/csv" })] } });
    await screen.findByText("Map CSV Columns to Fields");
  };
  const go = () => fireEvent.click(screen.getByRole("button", { name: "Import Contacts" }));

  it("sends what the server expects, with the choice made", async () => {
    contactsApi.commitCsvImport.mockResolvedValue({ data: done });
    await upload("Full Name,E-mail\nAna,a@test.example\n", ["Full Name", "E-mail"]);
    fireEvent.click(screen.getByRole("radio", { name: /Update the contact/ }));
    go();
    expect(await screen.findByText("Import completed: 1 added, 0 updated, 0 skipped")).toBeInTheDocument();
    expect(contactsApi.commitCsvImport).toHaveBeenCalledWith({
      uploadId: "u-1", columnMap: { name: "Full Name", email: "E-mail" }, mode: "upsert",
    });
    fireEvent.click(screen.getAllByRole("button", { name: /Import.*CSV/ })[0]);
    expect(screen.getByLabelText("CSV file")).toBeInTheDocument();
  });

  it("keeps the reason on screen when the import fails", async () => {
    contactsApi.commitCsvImport.mockImplementation(() => refused("Upload session expired or not found"));
    await upload("Name\nAna\n", ["Name"]);
    go();
    await waitFor(() => expect(screen.getByText("Upload session expired or not found", { selector: "[role=alert] p" })).toBeInTheDocument());
  });

  it("says which rows were left out", async () => {
    contactsApi.commitCsvImport.mockResolvedValue({
      data: { ...done, errorCount: 2, sampleErrors: [{ rowNumber: 3, error: "Name is required" }] },
    });
    await upload("Name\nAna\n", ["Name"]);
    go();
    expect(await screen.findByText(/2 couldn't be imported\. Row 3: Name is required\./)).toBeInTheDocument();
  });

  it("needs a name column", async () => {
    await upload("Email\na@test.example\n", ["Email"]);
    expect(screen.getByText("Choose which column holds the name.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Import Contacts" })).toBeDisabled();
  });

  it("reads the app's own export, one column for each field", () => {
    expect(guessMapping(["name", "email", "phone", "last_job_date", "tags", "sms_consent", "email_consent", "created_at"]))
      .toEqual({ 0: "name", 1: "email", 2: "phone", 3: "lastJobDate", 4: "tags", 5: "smsConsent", 6: "emailConsent" });
  });

  it.each([
    [["First Name", "Last Name", "Mobile"], ["name", "lastName", "phone"]],
    [["Customer ID", "Customer Name", "Email"], [undefined, "name", "email"]],
    [["Name", "Mailing Address", "Email Address", "Phone Number"], ["name", undefined, "email", "phone"]],
    [["Name", "Job Type", "Last Service Date", "Stage"], ["name", undefined, "lastJobDate", undefined]],
    [["Full Name", "Last Name", "Company Name"], ["name", undefined, undefined]],
    [["fullName", "lastJobDate", "Customer Email"], ["name", "lastJobDate", "email"]],
    [["Customer", "Cell", "Category"], ["name", "phone", "tags"]],
  ])("suggests columns for %j", (headers, fields) => {
    const mapping = guessMapping(headers);
    expect(headers.map((_, i) => mapping[i])).toEqual(fields);
  });

  it("previews what the server read, and says what it couldn't read", async () => {
    contactsApi.commitCsvImport.mockResolvedValue({ data: { ...done, unreadableCount: 1 } });
    await upload("Name;Phone\nAna;x\n", ["Name", "Phone"]);
    expect(screen.getByText("Sample: Sample")).toBeInTheDocument();
    expect(screen.getByLabelText("Field for Phone")).toHaveValue("phone");
    go();
    expect(await screen.findByText(/1 contact saved without a phone or date we couldn't read\./)).toBeInTheDocument();
  });
});
