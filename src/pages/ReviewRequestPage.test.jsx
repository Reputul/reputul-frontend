// ADDED (sms consent): Quick Send by text needs the customer's permission
import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import axios from "axios";
import ReviewRequestsPage from "./ReviewRequestPage";

vi.mock("axios");
vi.mock("../context/AuthContext", () => ({ useAuth: () => ({ token: "t" }) }));
vi.mock("../context/BusinessContext", () => ({
  useBusiness: () => ({ selectedBusiness: { id: 10, name: "Acme Roofing" } }),
}));

const renderPage = () =>
  render(
    <MemoryRouter>
      <ReviewRequestsPage />
    </MemoryRouter>
  );

async function openQuickSendBySms() {
  await userEvent.click(await screen.findByRole("button", { name: /send review requests/i }));
  await userEvent.click(screen.getByRole("radio", { name: /sms/i }));
  await userEvent.type(screen.getByPlaceholderText("John Smith"), "Sam Lee");
  await userEvent.type(screen.getByPlaceholderText("+1 (555) 123-4567"), "3035550100");
  await userEvent.click(screen.getByLabelText(/save as a customer/i)); // send without creating a customer first
}

describe("ReviewRequestPage quick send by SMS", () => {
  beforeEach(() => {
    axios.get.mockResolvedValue({ data: [] });
  });
  afterEach(() => vi.clearAllMocks());

  it("asks for the customer's consent before texting", async () => {
    renderPage();
    await openQuickSendBySms();

    expect(screen.getByLabelText(/agreed to get texts from acme roofing/i)).not.toBeChecked();
    await userEvent.click(screen.getByRole("button", { name: /send sms now/i }));

    expect(await screen.findByText(/confirm this customer agreed to get texts/i)).toBeInTheDocument();
    expect(axios.post).not.toHaveBeenCalled();
  });

  it("sends the consent with the request once it is confirmed", async () => {
    axios.post.mockResolvedValue({ data: { status: "SENT" } });
    renderPage();
    await openQuickSendBySms();

    await userEvent.click(screen.getByLabelText(/agreed to get texts/i));
    await userEvent.click(screen.getByRole("button", { name: /send sms now/i }));

    expect(axios.post).toHaveBeenCalledWith(
      expect.stringContaining("/api/v1/review-requests/send-direct"),
      expect.objectContaining({ deliveryMethod: "SMS", customerPhone: "3035550100", smsConsent: true }),
      expect.anything()
    );
  });

  it("shows the server's reason when the text can't be sent", async () => {
    axios.post.mockResolvedValue({
      data: { status: "FAILED", errorMessage: "SMS not allowed: Customer not eligible for SMS: opted out" },
    });
    renderPage();
    await openQuickSendBySms();

    await userEvent.click(screen.getByLabelText(/agreed to get texts/i));
    await userEvent.click(screen.getByRole("button", { name: /send sms now/i }));

    expect(await screen.findByText(/opted out/i)).toBeInTheDocument();
  });
});
