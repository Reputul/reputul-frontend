// ADDED (email unsubscribe): the customer's unsubscribe page
import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { vi } from "vitest";
import axios from "axios";
import UnsubscribePage from "./UnsubscribePage";

vi.mock("axios");

const TOKEN = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQ";
const API = "/api/v1/public/email-preferences";

const renderAt = (path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/unsubscribe" element={<UnsubscribePage />} />
        <Route path="/unsubscribe/:token" element={<UnsubscribePage />} />
      </Routes>
    </MemoryRouter>
  );

beforeEach(() => {
  vi.resetAllMocks();
  axios.get.mockResolvedValue({ data: { businessName: "Torres Roofing", unsubscribed: false } });
  axios.post.mockImplementation((url) => {
    if (url.endsWith("/unsubscribe") && url.includes(TOKEN)) {
      return Promise.resolve({ data: { businessName: "Torres Roofing", unsubscribed: true } });
    }
    if (url.endsWith("/resubscribe")) {
      return Promise.resolve({ data: { businessName: "Torres Roofing", unsubscribed: false } });
    }
    return Promise.resolve({ data: { message: "If that address gets emails from this business, it won't anymore." } });
  });
});

describe("UnsubscribePage", () => {
  test("opening the link changes nothing until the customer presses Unsubscribe", async () => {
    renderAt(`/unsubscribe/${TOKEN}`);

    expect(await screen.findByRole("heading", { name: "Stop emails from Torres Roofing?" })).toBeInTheDocument();
    expect(axios.post).not.toHaveBeenCalled();

    userEvent.click(screen.getByRole("button", { name: "Unsubscribe" }));

    expect(await screen.findByRole("heading", { name: "You're unsubscribed" })).toBeInTheDocument();
    expect(axios.post.mock.calls[0][0]).toContain(`${API}/${TOKEN}/unsubscribe`);
  });

  test("an unsubscribed customer can resubscribe", async () => {
    axios.get.mockResolvedValue({ data: { businessName: "Torres Roofing", unsubscribed: true } });
    renderAt(`/unsubscribe/${TOKEN}`);

    userEvent.click(await screen.findByRole("button", { name: "Resubscribe" }));

    expect(await screen.findByRole("heading", { name: "Stop emails from Torres Roofing?" })).toBeInTheDocument();
    expect(axios.post.mock.calls[0][0]).toContain(`${API}/${TOKEN}/resubscribe`);
  });

  test("a bad link says how to stop the emails", async () => {
    axios.get.mockRejectedValue({
      response: { status: 404, data: { error: "This unsubscribe link isn't valid. Reply to the email and ask the business to stop emailing you." } },
    });
    renderAt(`/unsubscribe/${TOKEN}`);

    expect(await screen.findByRole("heading", { name: "This link isn't working" })).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Reply to the email");
  });

  test("an old customer-id link asks for the address first", async () => {
    renderAt("/unsubscribe/42");

    const button = screen.getByRole("button", { name: "Unsubscribe" });
    userEvent.click(button);
    expect(await screen.findByRole("alert")).toHaveTextContent("Enter the email address");
    expect(screen.getByLabelText(/email address/i)).toHaveAttribute("aria-describedby", "unsub-email-error");
    expect(axios.post).not.toHaveBeenCalled();

    userEvent.type(screen.getByLabelText(/email address/i), "mike@example.com");
    userEvent.click(button);

    expect(await screen.findByRole("heading", { name: "Done" })).toBeInTheDocument();
    expect(axios.post).toHaveBeenCalledWith(expect.stringContaining(`${API}/legacy/unsubscribe`), {
      customerId: 42,
      organizationId: undefined,
      email: "mike@example.com",
    });
    expect(axios.get).not.toHaveBeenCalled();
  });

  test("an old ?org= link sends the organization", async () => {
    renderAt("/unsubscribe?org=7");

    userEvent.type(screen.getByLabelText(/email address/i), "mike@example.com");
    userEvent.click(screen.getByRole("button", { name: "Unsubscribe" }));

    await waitFor(() =>
      expect(axios.post).toHaveBeenCalledWith(expect.stringContaining(`${API}/legacy/unsubscribe`), {
        customerId: undefined,
        organizationId: 7,
        email: "mike@example.com",
      })
    );
  });

  test("a link with nothing usable explains how to stop the emails", () => {
    renderAt("/unsubscribe");
    expect(screen.getByRole("heading", { name: "This link isn't working" })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
