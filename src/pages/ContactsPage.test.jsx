// ADDED (popups): deleting a contact asks in an in-app dialog instead of window.confirm.
import React from "react";
import { render, screen, waitFor, within, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";
import ContactsPage from "./ContactsPage";
import { contactsApi } from "../api/Contacts";

vi.mock("axios", () => {
  const instance = { get: vi.fn(() => Promise.resolve({ data: [] })), interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } } };
  return { default: { ...instance, create: () => instance } };
});
vi.mock("../context/AuthContext", () => ({ useAuth: () => ({ token: "t" }) }));
vi.mock("../api/Contacts", async (orig) => {
  const actual = await orig();
  return {
    ...actual,
    contactsApi: {
      getContacts: vi.fn(),
      getContactStats: vi.fn(() => Promise.resolve({ data: {} })),
      deleteContact: vi.fn(() => Promise.resolve({})),
      bulkDelete: vi.fn(() => Promise.resolve({})),
    },
  };
});

const pat = { id: 7, name: "Pat Lee", email: "pat@example.com", phone: "", tags: [], smsConsent: null, emailConsent: null };

describe("ContactsPage delete", () => {
  let confirmSpy;
  beforeEach(() => {
    confirmSpy = vi.spyOn(window, "confirm").mockImplementation(() => true);
    contactsApi.getContacts.mockResolvedValue({ data: { content: [pat], totalPages: 1, totalElements: 1 } });
  });
  afterEach(() => {
    vi.clearAllMocks();
    confirmSpy.mockRestore();
  });

  it("asks with the contact's name and deletes on confirm", async () => {
    render(
      <MemoryRouter>
        <ContactsPage />
      </MemoryRouter>
    );
    const del = await screen.findByTitle("Delete");
    fireEvent.click(del);

    const dialog = screen.getByRole("dialog", { name: "Delete Pat Lee?" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Delete contact" }));

    await waitFor(() => expect(contactsApi.deleteContact).toHaveBeenCalledWith(7));
    expect(await screen.findByText("Deleted Pat Lee.")).toBeInTheDocument();
    expect(confirmSpy).not.toHaveBeenCalled();
  });

  it("keeps the contact when the owner presses Escape", async () => {
    render(
      <MemoryRouter>
        <ContactsPage />
      </MemoryRouter>
    );
    fireEvent.click(await screen.findByTitle("Delete"));
    fireEvent.keyDown(document.activeElement, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(contactsApi.deleteContact).not.toHaveBeenCalled();
  });
});
