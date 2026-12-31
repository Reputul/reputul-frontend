// ADDED (account deletion)
import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import axios from "axios";
import DeleteAccountSection from "./DeleteAccountSection";

vi.mock("axios");
const logout = vi.fn();
vi.mock("../../context/AuthContext", () => ({
  useAuth: () => ({ token: "t", user: { email: "owner@acme.com" }, logout }),
}));

describe("DeleteAccountSection", () => {
  afterEach(() => vi.clearAllMocks());

  it("explains an organization-wide deletion and only deletes after the email is typed", async () => {
    axios.get.mockResolvedValue({ data: { scope: "ORGANIZATION", teammatesRemoved: 2, businesses: 1, allowed: true } });
    axios.delete.mockResolvedValue({ data: { deleted: true, scope: "ORGANIZATION" } });
    const onDeleted = vi.fn();
    render(<DeleteAccountSection onDeleted={onDeleted} />);

    await userEvent.click(screen.getByRole("button", { name: /delete account/i }));
    expect(await screen.findByText(/1 business,/i)).toBeInTheDocument();
    expect(screen.getByText(/2 teammates' accounts/i)).toBeInTheDocument();

    const confirm = screen.getByRole("button", { name: /delete organization permanently/i });
    expect(confirm).toBeDisabled();
    await userEvent.type(screen.getByLabelText(/type your email/i), "wrong@acme.com");
    expect(confirm).toBeDisabled();
    await userEvent.clear(screen.getByLabelText(/type your email/i));
    await userEvent.type(screen.getByLabelText(/type your email/i), "Owner@Acme.com");
    await userEvent.click(confirm);

    await waitFor(() => expect(onDeleted).toHaveBeenCalled());
    expect(axios.delete).toHaveBeenCalledWith(
      expect.stringContaining("/api/v1/users/profile"),
      expect.objectContaining({ data: { confirmEmail: "Owner@Acme.com" } })
    );
  });

  // ADDED (sms disconnect)
  it("warns that the texting number is released for good, only when there is one", async () => {
    const preview = { scope: "ORGANIZATION", teammatesRemoved: 0, businesses: 1, allowed: true };
    axios.get.mockResolvedValue({ data: { ...preview, textingNumberReleased: true } });
    const { unmount } = render(<DeleteAccountSection onDeleted={vi.fn()} />);
    await userEvent.click(screen.getByRole("button", { name: /delete account/i }));
    expect(await screen.findByText(/your texting number, which is permanently released/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /delete organization permanently/i })).toBeDisabled();
    unmount();

    axios.get.mockResolvedValue({ data: preview });
    render(<DeleteAccountSection onDeleted={vi.fn()} />);
    await userEvent.click(screen.getByRole("button", { name: /delete account/i }));
    expect(await screen.findByText(/1 business,/i)).toBeInTheDocument();
    expect(screen.queryByText(/texting number/i)).not.toBeInTheDocument();
  });

  it("tells a teammate only their login goes", async () => {
    axios.get.mockResolvedValue({ data: { scope: "USER", teammatesRemoved: 0, businesses: 0, allowed: true } });
    render(<DeleteAccountSection onDeleted={vi.fn()} />);

    await userEvent.click(screen.getByRole("button", { name: /delete account/i }));

    expect(await screen.findByText(/your organization and its data stay/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /delete my account/i })).toBeInTheDocument();
  });

  it("shows the server's reason and keeps the account when deletion fails", async () => {
    axios.get.mockResolvedValue({ data: { scope: "ORGANIZATION", teammatesRemoved: 0, businesses: 1, allowed: true } });
    axios.delete.mockRejectedValue({ response: { status: 502, data: { error: "We couldn't cancel your subscription, so nothing was deleted." } } });
    const onDeleted = vi.fn();
    render(<DeleteAccountSection onDeleted={onDeleted} />);

    await userEvent.click(screen.getByRole("button", { name: /delete account/i }));
    await userEvent.type(await screen.findByLabelText(/type your email/i), "owner@acme.com");
    await userEvent.click(screen.getByRole("button", { name: /delete organization permanently/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/nothing was deleted/i);
    expect(onDeleted).not.toHaveBeenCalled();
    expect(logout).not.toHaveBeenCalled();
  });

  it("doesn't offer deletion for protected accounts", async () => {
    axios.get.mockResolvedValue({ data: { scope: "ORGANIZATION", teammatesRemoved: 0, businesses: 1, allowed: false } });
    render(<DeleteAccountSection />);

    await userEvent.click(screen.getByRole("button", { name: /delete account/i }));

    expect(await screen.findByText(/can't be deleted/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /permanently|delete my account/i })).not.toBeInTheDocument();
  });
});
