// ADDED (ask for review)
import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { vi } from "vitest";
import axios from "axios";
import ScheduledRequests from "./ScheduledRequests";

vi.mock("axios");

const later = new Date(Date.now() + 3 * 3600000).toISOString();

describe("ScheduledRequests", () => {
  afterEach(() => vi.clearAllMocks());

  it("shows nothing when nothing is scheduled", async () => {
    axios.get.mockResolvedValue({ data: [] });
    const { container } = render(<ScheduledRequests token="t" businessId={10} />);
    await waitFor(() => expect(axios.get).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });

  it("lists waiting and failed requests, and cancels one", async () => {
    axios.get.mockResolvedValue({
      data: [
        { id: 1, customerName: "Mike Smith", deliveryMethod: "BOTH", sendAt: later, status: "SCHEDULED" },
        { id: 2, customerName: "Ana Ruiz", deliveryMethod: "SMS", sendAt: later, status: "FAILED", errorMessage: "Your trial ended." },
      ],
    });
    axios.delete.mockResolvedValue({});
    render(<ScheduledRequests token="t" businessId={10} />);

    expect(await screen.findByRole("heading", { name: "Scheduled" })).toBeInTheDocument();
    expect(screen.getByText(/by text and email/)).toBeInTheDocument();
    expect(screen.getByText("Didn't send: Your trial ended.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /cancel the request to ana/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Cancel the request to Mike Smith" }));
    await waitFor(() => expect(screen.queryByText("Mike Smith")).not.toBeInTheDocument());
    expect(axios.delete.mock.calls[0][0]).toMatch(/\/api\/v1\/review-requests\/scheduled\/1\?businessId=10$/);
  });

  it("says when a cancel is too late", async () => {
    axios.get.mockResolvedValue({ data: [{ id: 1, customerName: "Mike", deliveryMethod: "SMS", sendAt: later, status: "SCHEDULED" }] });
    axios.delete.mockRejectedValue({ response: { status: 409, data: { error: "It already went out." } } });
    render(<ScheduledRequests token="t" businessId={10} />);
    fireEvent.click(await screen.findByRole("button", { name: /cancel the request to mike/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent("It already went out.");
  });
});
