// ADDED (texting policy)
import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import SmsSignupPage from "./SmsSignupPage";

const DUCK = { id: 2, name: "Duck & Co", phone: "3035550111" };
const answer = (status, body) => ({ ok: status < 400, status, json: async () => body });

const open = (path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/sms-signup" element={<SmsSignupPage />} />
        <Route path="/sms-signup/:businessId" element={<SmsSignupPage />} />
      </Routes>
    </MemoryRouter>
  );

const fill = async (phone = "(303) 555-0100") => {
  await userEvent.type(await screen.findByLabelText("Your name"), "Sam");
  await userEvent.type(screen.getByLabelText("Mobile number"), phone);
  await userEvent.click(screen.getByLabelText(/I agree to get texts/));
  await userEvent.click(screen.getByLabelText(/I agree to Reputul's/));
};
const button = () => screen.getByRole("button", { name: "Sign up for texts" });

beforeEach(() => vi.stubGlobal("fetch", vi.fn()));
afterEach(() => vi.unstubAllGlobals());

describe("SmsSignupPage", () => {
  it.each(["/sms-signup", "/sms-signup/abc", "/sms-signup/0", "/sms-signup?business="])(
    "has no form and asks nothing of the server without a business: %s", (path) => {
      open(path);
      expect(screen.getByRole("heading", { name: "This link doesn't name a business" })).toBeInTheDocument();
      expect(screen.queryByRole("button")).not.toBeInTheDocument();
      expect(screen.queryByText(/ABC Roofing/)).not.toBeInTheDocument();
      expect(fetch).not.toHaveBeenCalled();
    }
  );

  it("has no form for a business that doesn't exist", async () => {
    fetch.mockResolvedValue(answer(404, {}));
    open("/sms-signup/99");
    expect(await screen.findByRole("heading", { name: "This link doesn't name a business" })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("offers to try again when the business can't be loaded", async () => {
    fetch.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(answer(200, DUCK));
    open("/sms-signup/2");
    await userEvent.click(await screen.findByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("heading", { name: "Get texts from Duck & Co" })).toBeInTheDocument();
  });

  it("names the business, makes the required statements and signs up with its id", async () => {
    fetch.mockResolvedValueOnce(answer(200, DUCK)).mockResolvedValueOnce(answer(200, { success: true, message: "Check your phone!" }));
    open("/sms-signup?business=2");
    const consent = (await screen.findByText(/I agree to get texts from Duck & Co/)).textContent.replace(/\s+/g, " ");
    ["Message frequency varies.", "Message and data rates may apply.", "Reply STOP to opt out, HELP for help.",
      "Agreeing isn't a condition of any purchase."].forEach((s) => expect(consent).toContain(s));
    expect(screen.getByLabelText(/I agree to get texts/)).not.toBeChecked();
    expect(button()).toBeDisabled();

    await fill();
    await userEvent.click(button());

    const heading = await screen.findByRole("heading", { name: "One more step" });
    expect(heading).toHaveFocus();
    expect(screen.getByText("Check your phone!")).toBeInTheDocument();
    const [url, options] = fetch.mock.calls[1];
    expect(url).toContain("/api/v1/public/sms/opt-in");
    expect(JSON.parse(options.body)).toEqual({
      businessId: 2, name: "Sam", phone: "+13035550100", email: null, agreedToTerms: true, agreedToSms: true,
    });
  });

  it("checks the number before sending", async () => {
    fetch.mockResolvedValue(answer(200, DUCK));
    open("/sms-signup/2");
    await fill("12345");
    await userEvent.click(button());
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a 10-digit US phone number.");
    expect(screen.getByLabelText("Mobile number")).toHaveFocus();
    expect(screen.getByLabelText("Mobile number")).toBeInvalid();
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("checks the email before sending", async () => {
    fetch.mockResolvedValue(answer(200, DUCK));
    open("/sms-signup/2");
    await fill();
    await userEvent.type(screen.getByLabelText("Email (optional)"), "sam@");
    await userEvent.click(button());
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a valid email, or leave it blank.");
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("never shows an internal error code", async () => {
    fetch.mockResolvedValueOnce(answer(200, DUCK)).mockResolvedValueOnce(answer(500, { error: "INTERNAL_ERROR" }));
    open("/sms-signup/2");
    await fill();
    await userEvent.click(button());
    expect(await screen.findByRole("alert")).toHaveTextContent("We couldn't sign you up. Please try again.");
  });

  it("shows the server's reason and keeps the form", async () => {
    fetch.mockResolvedValueOnce(answer(200, DUCK)).mockResolvedValueOnce(answer(409, { error: "This business isn't sending texts yet." }));
    open("/sms-signup/2");
    await fill();
    await userEvent.click(button());
    expect(await screen.findByRole("alert")).toHaveTextContent("isn't sending texts yet");
    expect(screen.getByLabelText("Your name")).toHaveValue("Sam");
  });
});
