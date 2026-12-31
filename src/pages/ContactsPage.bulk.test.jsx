// ADDED (contact bulk actions): add a tag to, export and delete the ticked contacts
import React from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ContactsPage from "./ContactsPage";
import { contactsApi, downloadCsvFile } from "../api/Contacts";

vi.mock("axios", async (original) => {
  const real = await original();
  return { ...real, default: Object.assign(real.default, { get: vi.fn(() => Promise.resolve({ data: [] })) }) };
});
vi.mock("../context/AuthContext", () => ({ useAuth: () => ({ token: "t" }) }));
vi.mock("../api/Contacts", async (original) => ({
  ...(await original()),
  downloadCsvFile: vi.fn(),
  contactsApi: {
    getContacts: vi.fn(), getContactStats: vi.fn(), bulkAddTag: vi.fn(), bulkDelete: vi.fn(), bulkExport: vi.fn(),
    deleteContact: vi.fn(),
  },
}));

const contact = (id, name) => ({ id, name, email: null, phone: null, lastJobDate: null, tags: [], createdAt: "2026-12-01T12:00:00Z" });
const refused = (message) => Promise.reject({ response: { status: 400, data: { title: "Bad Request", detail: message, properties: { error: message } } } });
const click = (name) => fireEvent.click(screen.getByRole("button", { name }));
const tick = (name) => fireEvent.click(screen.getByRole("checkbox", { name: `Select ${name}` }));

const show = async (totalPages = 1) => {
  contactsApi.getContacts.mockImplementation(({ page }) => Promise.resolve({
    data: { content: page === 0 ? [contact(1, "Ana"), contact(2, "Bo")] : [contact(3, "Cy")], totalPages, totalElements: 3 },
  }));
  render(<MemoryRouter><ContactsPage /></MemoryRouter>);
  await screen.findByRole("checkbox", { name: "Select Ana" });
};

describe("ContactsPage: ticked contacts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    contactsApi.getContactStats.mockResolvedValue({ data: {} });
  });

  it("adds a tag, reports the server's count and reloads the list", async () => {
    contactsApi.bulkAddTag.mockResolvedValue({ data: { count: 2 } });
    await show();
    tick("Ana");
    tick("Bo");
    click("Add Tag");
    fireEvent.change(screen.getByLabelText("Tag"), { target: { value: " VIP " } });
    const loads = contactsApi.getContacts.mock.calls.length;
    click("Add tag");
    expect(await screen.findByText('Tag "vip" added to 2 contacts.')).toBeInTheDocument();
    expect(contactsApi.bulkAddTag).toHaveBeenCalledWith([1, 2], "vip");
    expect(contactsApi.getContacts.mock.calls.length).toBeGreaterThan(loads);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByText(/selected$/)).not.toBeInTheDocument();
  });

  it("asks for a tag, and keeps the dialog open with the reason if saving fails", async () => {
    contactsApi.bulkAddTag.mockImplementation(() => refused("Choose up to 500 contacts at a time."));
    await show();
    tick("Ana");
    click("Add Tag");
    click("Add tag");
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a tag.");
    expect(contactsApi.bulkAddTag).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText("Tag"), { target: { value: "vip" } });
    click("Add tag");
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Choose up to 500 contacts at a time."));
    expect(screen.getByLabelText("Tag")).toHaveValue("vip");
  });

  it("deletes only after confirming", async () => {
    contactsApi.bulkDelete.mockResolvedValue({ data: { count: 1 } });
    await show();
    tick("Ana");
    click("Delete Selected");
    expect(screen.getByText("This can't be undone.")).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancel" }));
    expect(contactsApi.bulkDelete).not.toHaveBeenCalled();
    click("Delete Selected");
    click("Delete 1 contact");
    expect(await screen.findByText("1 contact deleted.")).toBeInTheDocument();
    expect(contactsApi.bulkDelete).toHaveBeenCalledWith([1]);
  });

  it("warns about ticked contacts on another page, then goes back to the first page", async () => {
    contactsApi.bulkDelete.mockResolvedValue({ data: { count: 2 } });
    await show(2);
    tick("Ana");
    fireEvent.click(screen.getAllByRole("button", { name: "Next" })[0]);
    await screen.findByRole("checkbox", { name: "Select Cy" });
    tick("Cy");
    click("Delete Selected");
    expect(screen.getByText(/includes 1 contact you ticked earlier/)).toBeInTheDocument();
    click("Delete 2 contacts");
    expect(await screen.findByText("2 contacts deleted.")).toBeInTheDocument();
    expect(await screen.findByRole("checkbox", { name: "Select Ana" })).toBeInTheDocument();
  });

  it("exports the ticked contacts, and says so if it can't", async () => {
    contactsApi.bulkExport.mockResolvedValueOnce({ data: "name\nBo\n" });
    await show();
    tick("Bo");
    click("Export Selected");
    expect(await screen.findByText("Selected contacts exported.")).toBeInTheDocument();
    expect(contactsApi.bulkExport).toHaveBeenCalledWith([2]);
    const [file, name] = downloadCsvFile.mock.calls[0];
    expect(file.size).toBe(8);
    expect(name).toMatch(/^selected_contacts_\d{4}-\d\d-\d\d\.csv$/);

    contactsApi.bulkExport.mockImplementation(() => refused("Those contacts no longer exist. Reload the page."));
    click("Export Selected");
    expect(await screen.findByText("Those contacts no longer exist. Reload the page.")).toBeInTheDocument();
    expect(screen.queryByText("Selected contacts exported.")).not.toBeInTheDocument();
    expect(downloadCsvFile).toHaveBeenCalledTimes(1);
  });

  it("can't be closed while the delete is running, so it never looks cancelled", async () => {
    let finish;
    contactsApi.bulkDelete.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    await show();
    tick("Ana");
    click("Delete Selected");
    click("Delete 1 contact");
    fireEvent.keyDown(document, { key: "Escape" });
    click("Close");
    expect(screen.getByRole("button", { name: "Deleting…" })).toBeDisabled();
    finish({ data: { count: 1 } });
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("1 contact deleted."));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveFocus();
    expect(contactsApi.bulkDelete).toHaveBeenCalledTimes(1);
  });

  it("says so when the contacts were already gone", async () => {
    contactsApi.bulkDelete.mockResolvedValue({ data: { count: 0 } });
    await show();
    tick("Ana");
    click("Delete Selected");
    click("Delete 1 contact");
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Those contacts no longer exist."));
  });

  it("select all covers this page only and keeps ticks from other pages", async () => {
    await show(2);
    tick("Ana");
    fireEvent.click(screen.getAllByRole("button", { name: "Next" })[0]);
    await screen.findByRole("checkbox", { name: "Select Cy" });
    const all = () => screen.getByRole("checkbox", { name: "Select all contacts on this page" });
    expect(all()).not.toBeChecked();
    fireEvent.click(all());
    expect(all()).toBeChecked();
    expect(screen.getByText("2 contacts selected")).toBeInTheDocument();
    fireEvent.click(all());
    expect(screen.getByText("1 contact selected")).toBeInTheDocument();
  });

  it("unticks a contact deleted from its own row", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    contactsApi.deleteContact.mockResolvedValue({});
    await show();
    tick("Ana");
    tick("Bo");
    fireEvent.click(within(screen.getByRole("checkbox", { name: "Select Ana" }).closest("tr")).getByTitle(/delete/i));
    expect(await screen.findByText("1 contact selected")).toBeInTheDocument();
  });
});
