// ADDED (ask for review): the shared Ask form
import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import axios from "axios";
import AskForReviewForm, { resultSentence } from "./AskForReviewForm";

vi.mock("axios");

const business = { id: 10, name: "Torres Roofing" };
const PREVIEW = { textingOn: true, smsText: "Hi Mike, thanks for choosing Torres Roofing! https://app.reputul.com/r/abc Reply STOP to opt out", smsSegments: 1 };

const renderRaw = (props = {}) =>
  render(
    <MemoryRouter>
      <AskForReviewForm token="t" business={business} {...props} />
    </MemoryRouter>
  );

// CHANGED (text consent): the form first checks whether the business can text
const renderForm = async (props = {}) => {
  renderRaw(props);
  await screen.findByRole("radio", { name: "Text" });
};
const agree = (method = "WRITTEN") => {
  fireEvent.click(screen.getByLabelText(/agreed to get a text/));
  fireEvent.change(screen.getByLabelText("How did they agree?"), { target: { value: method } });
};

const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const send = () => fireEvent.click(screen.getByRole("button", { name: /send now|schedule/i }));

describe("AskForReviewForm", () => {
  beforeEach(() => {
    axios.post.mockImplementation((url) =>
      url.endsWith("/ask/preview") ? Promise.resolve({ data: PREVIEW }) : Promise.resolve({ data: {} })
    );
  });
  afterEach(() => vi.clearAllMocks());

  const askCalls = () => axios.post.mock.calls.filter(([url]) => url.endsWith("/review-requests/ask"));

  it("defaults to text, shows the exact text the customer gets, and focuses the name", async () => {
    await renderForm();
    expect(screen.getByLabelText("Customer's name")).toHaveFocus();
    expect(screen.getByRole("radio", { name: "Text" })).toBeChecked();
    expect(screen.getByLabelText("Mobile number")).toBeInTheDocument();
    expect(screen.queryByLabelText("Email address")).not.toBeInTheDocument();
    expect(await screen.findByTestId("sms-preview")).toHaveTextContent("thanks for choosing Torres Roofing");
    expect(screen.getByText(/1 text message/)).toBeInTheDocument();
  });

  // CHANGED (text consent)
  it("asks how they agreed before sending", async () => {
    await renderForm();
    type("Customer's name", "Mike Smith");
    type("Mobile number", "303-555-0100");
    fireEvent.click(screen.getByLabelText(/agreed to get a text/));
    send();
    expect(await screen.findByRole("alert")).toHaveTextContent("Choose how Mike agreed to texts.");
    expect(askCalls()).toHaveLength(0);
  });

  it("never claims consent the owner didn't tick, and shows why it went by email", async () => {
    const note = "Sent by email. Mark this customer as agreeing to texts to text them next time.";
    axios.post.mockImplementation((url) =>
      url.endsWith("/ask/preview")
        ? Promise.resolve({ data: PREVIEW })
        : Promise.resolve({ data: { status: "SENT", customerName: "Mike", note, channels: [{ channel: "EMAIL", status: "SENT" }] } })
    );
    await renderForm();
    type("Customer's name", "Mike");
    type("Mobile number", "3035550100");
    send();
    expect(await screen.findByText(note)).toBeInTheDocument();
    expect(screen.getByText("Sent to Mike by email.")).toBeInTheDocument();
    expect(askCalls()[0][1]).toMatchObject({ smsConsent: false, smsConsentMethod: null });
  });

  it.each([
    ["the business can't text yet", () => Promise.resolve({ data: { ...PREVIEW, textingOn: false } }), /Texting isn't on for your business yet/],
    ["an older server doesn't say", () => Promise.resolve({ data: { smsText: "Hi" } }), /Texting isn't on for your business yet/],
    ["the check fails", () => Promise.reject(new Error("offline")), /couldn't check whether you can text/],
  ])("offers email only when %s", async (_, preview, reason) => {
    axios.post.mockImplementation((url) => (url.endsWith("/ask/preview") ? preview() : Promise.resolve({ data: {} })));
    renderRaw();
    expect(screen.getByRole("button", { name: "Send now" })).toBeDisabled(); // while checking
    expect(await screen.findByText(reason)).toBeInTheDocument();
    expect(screen.queryByRole("radio", { name: "Text" })).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Mobile number")).not.toBeInTheDocument();
    type("Customer's name", "Mike");
    type("Email address", "mike@example.test");
    send();
    await waitFor(() => expect(askCalls()).toHaveLength(1));
    expect(askCalls()[0][1]).toMatchObject({ deliveryMethod: "EMAIL", smsConsent: false, smsConsentMethod: null });
  });

  it("sends a text now and says so in the page", async () => {
    axios.post.mockImplementation((url) =>
      url.endsWith("/ask/preview")
        ? Promise.resolve({ data: PREVIEW })
        : Promise.resolve({ data: { status: "SENT", customerName: "Mike Smith", channels: [{ channel: "SMS", status: "SENT" }] } })
    );
    const onSent = vi.fn();
    await renderForm({ onSent });
    type("Customer's name", "Mike Smith");
    type("Mobile number", "303-555-0100");
    expect(screen.getByLabelText(/Mike agreed to get a text from Torres Roofing/)).toBeInTheDocument();
    agree();
    send();

    expect(await screen.findByText("Sent to Mike by text.")).toBeInTheDocument();
    expect(askCalls()[0][1]).toEqual({
      businessId: 10,
      customerName: "Mike Smith",
      customerPhone: "303-555-0100",
      customerEmail: null,
      deliveryMethod: "SMS",
      smsConsent: true,
      smsConsentMethod: "WRITTEN",
      sendAt: null,
      timeZone: expect.any(String), // ADDED (sms quiet hours): the browser's zone
    });
    expect(onSent).toHaveBeenCalled();
  });

  it("both: needs the email too, and sends both", async () => {
    await renderForm();
    fireEvent.click(screen.getByRole("radio", { name: "Both" }));
    type("Customer's name", "Mike");
    type("Mobile number", "3035550100");
    agree();
    send();
    expect(await screen.findByRole("alert")).toHaveTextContent("Add an email address to send an email.");

    type("Email address", "mike@example.test");
    send();
    await waitFor(() => expect(askCalls()).toHaveLength(1));
    expect(askCalls()[0][1]).toMatchObject({ deliveryMethod: "BOTH", customerEmail: "mike@example.test", smsConsent: true });
  });

  it("email only: no phone, no consent box", async () => {
    await renderForm();
    fireEvent.click(screen.getByRole("radio", { name: "Email" }));
    expect(screen.queryByLabelText("Mobile number")).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/agreed to get a text/)).not.toBeInTheDocument();
    type("Customer's name", "Mike");
    type("Email address", "mike@example.test");
    send();
    await waitFor(() => expect(askCalls()).toHaveLength(1));
    expect(askCalls()[0][1]).toMatchObject({ deliveryMethod: "EMAIL", customerPhone: null, smsConsent: false });
  });

  it("schedules for later and says when", async () => {
    axios.post.mockImplementation((url, body) =>
      url.endsWith("/ask/preview")
        ? Promise.resolve({ data: PREVIEW })
        : Promise.resolve({ data: { status: "SCHEDULED", customerName: "Mike", sendAt: body.sendAt, channels: [] } })
    );
    await renderForm();
    type("Customer's name", "Mike");
    type("Mobile number", "3035550100");
    agree();
    fireEvent.click(screen.getByRole("radio", { name: "In 2 hours" }));
    expect(screen.getByText(/^Sends (today|tomorrow) at/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Schedule" }));

    expect(await screen.findByText(/^Scheduled\. Mike gets it by text (today|tomorrow) at/)).toBeInTheDocument();
    const at = new Date(askCalls()[0][1].sendAt).getTime();
    expect(Math.abs(at - (Date.now() + 7200000))).toBeLessThan(60000);
  });

  it("asks for a date when 'Pick a time' has none", async () => {
    await renderForm();
    fireEvent.click(screen.getByRole("radio", { name: "Email" }));
    type("Customer's name", "Mike");
    type("Email address", "mike@example.test");
    fireEvent.click(screen.getByRole("radio", { name: "Pick a time" }));
    expect(screen.getByLabelText("Date and time")).toBeInTheDocument();
    send();
    expect(await screen.findByRole("alert")).toHaveTextContent("Pick a date and time to send it.");
  });

  it("shows the server's reason in the form", async () => {
    axios.post.mockImplementation((url) =>
      url.endsWith("/ask/preview")
        ? Promise.resolve({ data: PREVIEW })
        : Promise.reject({ response: { status: 422, data: { error: "We can't text this customer: opted out" } } })
    );
    await renderForm();
    fireEvent.click(screen.getByRole("radio", { name: "Email" }));
    type("Customer's name", "Mike");
    type("Email address", "mike@example.test");
    send();
    expect(await screen.findByRole("alert")).toHaveTextContent("We can't text this customer: opted out");
  });

  it("shows the upgrade prompt for a plan limit", async () => {
    axios.post.mockImplementation((url) =>
      url.endsWith("/ask/preview")
        ? Promise.resolve({ data: PREVIEW })
        : Promise.reject({ response: { status: 402, data: { code: "SMS_LIMIT_REACHED", detail: "You've used all 100 texts." } } })
    );
    await renderForm();
    type("Customer's name", "Mike");
    type("Mobile number", "3035550100");
    agree();
    send();
    expect(await screen.findByText("You're out of texts for this period")).toBeInTheDocument();
  });

  it("partial: says which one didn't go through", async () => {
    axios.post.mockImplementation((url) =>
      url.endsWith("/ask/preview")
        ? Promise.resolve({ data: PREVIEW })
        : Promise.resolve({
            data: {
              status: "PARTIAL",
              customerName: "Mike",
              channels: [
                { channel: "SMS", status: "FAILED", error: "You've used all 100 texts this month." },
                { channel: "EMAIL", status: "SENT" },
              ],
            },
          })
    );
    await renderForm();
    fireEvent.click(screen.getByRole("radio", { name: "Both" }));
    type("Customer's name", "Mike");
    type("Mobile number", "3035550100");
    type("Email address", "mike@example.test");
    agree();
    send();
    expect(await screen.findByText("Sent to Mike by email.")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("The text didn't go through. You've used all 100 texts this month.");
  });
});

// ADDED (sms quiet hours)
describe("AskForReviewForm after hours", () => {
  const resumeAt = new Date(Date.now() + 10 * 3600000).toISOString();
  const NIGHT = { ...PREVIEW, timeZone: "America/Denver", allowedHours: "8 AM–8 PM", textsAllowedNow: false, textsResumeAt: resumeAt };
  afterEach(() => vi.clearAllMocks());

  const askCalls = () => axios.post.mock.calls.filter(([url]) => url.endsWith("/review-requests/ask"));

  it("says texts wait for 8 AM and schedules instead of sending", async () => {
    axios.post.mockImplementation((url, body) =>
      url.endsWith("/ask/preview")
        ? Promise.resolve({ data: NIGHT })
        : Promise.resolve({ data: { status: "SCHEDULED", customerName: "Mike", sendAt: body.sendAt, channels: [] } })
    );
    await renderForm();
    type("Customer's name", "Mike");
    type("Mobile number", "3035550100");
    agree();

    expect(await screen.findByRole("note")).toHaveTextContent("Texts only go out 8 AM–8 PM your customer's time");
    const button = screen.getByRole("button", { name: /^Schedule for (today|tomorrow) at/ });
    fireEvent.click(button);

    await waitFor(() => expect(askCalls()).toHaveLength(1));
    expect(askCalls()[0][1].sendAt).toBe(resumeAt);
    expect(await screen.findByText(/^Scheduled\. Mike gets it by text/)).toBeInTheDocument();
  });

  it("email isn't held back", async () => {
    axios.post.mockImplementation((url) =>
      url.endsWith("/ask/preview") ? Promise.resolve({ data: NIGHT }) : Promise.resolve({ data: {} })
    );
    await renderForm();
    fireEvent.click(screen.getByRole("radio", { name: "Email" }));
    await waitFor(() => expect(axios.post).toHaveBeenCalled());
    expect(screen.queryByRole("note")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send now" })).toBeInTheDocument();
  });

  it("shows the server's note when it moved a scheduled text", async () => {
    axios.post.mockImplementation((url, body) =>
      url.endsWith("/ask/preview")
        ? Promise.resolve({ data: PREVIEW })
        : Promise.resolve({
            data: { status: "SCHEDULED", customerName: "Mike", sendAt: body.sendAt, channels: [],
              note: "Texts can only go out 8 AM–8 PM your customer's time. It's set for tomorrow at 8:00 AM." },
          })
    );
    await renderForm();
    type("Customer's name", "Mike");
    type("Mobile number", "3035550100");
    agree();
    fireEvent.click(screen.getByRole("radio", { name: "In 2 hours" }));
    fireEvent.click(screen.getByRole("button", { name: "Schedule" }));
    expect(await screen.findByText(/It's set for tomorrow at 8:00 AM\./)).toBeInTheDocument();
  });
});

it("resultSentence", () => {
  expect(resultSentence({ status: "SENT", customerName: "Ana Ruiz", channels: [{ channel: "SMS", status: "SENT" }, { channel: "EMAIL", status: "SENT" }] }, "BOTH"))
    .toBe("Sent to Ana by text and email.");
});
