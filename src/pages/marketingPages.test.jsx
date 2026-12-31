// ADDED (truthful marketing): the public pages must only make true claims (Google OAuth and Twilio check them)
import { readFileSync } from "node:fs";
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import LandingPage from "./LandingPage";
import OptInPolicy from "./OptInPolicy";
import PrivacyPolicyPage from "./PrivacyPolicyPage";
import TermsOfServicePage from "./TermsOfServicePage";
import waitlistService from "../api/WaitlistService";

vi.mock("../api/WaitlistService", () => ({
  default: { addToWaitlist: vi.fn(), getWaitlistCount: vi.fn() },
}));

const textOf = (Page) => {
  const { container } = render(<MemoryRouter><Page /></MemoryRouter>);
  return container.textContent.replace(/\s+/g, " ");
};

beforeEach(() => vi.clearAllMocks());

describe("LandingPage", () => {
  it("makes no invented or unsourced claims", () => {
    const text = textOf(LandingPage);
    [
      /4\.9/, /early users/i, /\d+\s*%/, /spots? remaining/i, /total slots/i, /other contractors/i, /contractor/i,
      /yelp/i, /detects/i, /buffer/i, /one-stars/i, /for life/i, /PlumbingPro|RoofRight|EliteHVAC|GreenScapes|AutoFix/i,
      /castle rock|123 main/i,
    ].forEach((claim) => expect(text).not.toMatch(claim));
    expect(waitlistService.getWaitlistCount).not.toHaveBeenCalled();
  });

  it("describes what the app does and shows the real address", () => {
    const text = textOf(LandingPage);
    expect(text).toContain("send it now or schedule it for later");
    expect(text).toContain("They see every review option, whatever their rating.");
    expect(text).toContain("Google and Facebook reviews");
    expect(text).toContain("Denver, CO");
    expect(screen.getByRole("link", { name: "Privacy Policy" })).toHaveAttribute("href", "/privacy");
  });

  // ADDED (one header): App.jsx shows the shared Navbar above this page, so the page must not add its own
  it("doesn't add a second header", () => {
    render(<MemoryRouter><LandingPage /></MemoryRouter>);
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
    expect(screen.getAllByAltText("Reputul")).toHaveLength(1); // footer logo
  });

  it("has no private beta tag or waitlist button", () => {
    expect(textOf(LandingPage)).not.toMatch(/private beta/i);
    expect(screen.queryByRole("button", { name: /waitlist/i })).not.toBeInTheDocument();
  });

  it("joins the waitlist without showing a count", async () => {
    waitlistService.addToWaitlist.mockResolvedValue({ success: true, waitlistCount: 7648 });
    const text = () => document.body.textContent;
    render(<MemoryRouter><LandingPage /></MemoryRouter>);
    fireEvent.change(screen.getByPlaceholderText(/email address/i), { target: { value: "owner@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Get early access" }));
    expect(await screen.findByText("You're on the list.")).toBeInTheDocument();
    expect(waitlistService.addToWaitlist).toHaveBeenCalledWith("owner@example.com");
    expect(text()).not.toMatch(/7,?648/);
  });

  it("shows an error when joining fails", async () => {
    waitlistService.addToWaitlist.mockResolvedValue({ success: false, message: "You're already on our waitlist!" });
    render(<MemoryRouter><LandingPage /></MemoryRouter>);
    fireEvent.change(screen.getByPlaceholderText(/email address/i), { target: { value: "owner@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Get early access" }));
    expect(await screen.findByText(/already on our waitlist/)).toBeInTheDocument();
  });
});

describe("page title and description", () => {
  it("are industry-neutral and make no unsourced claims", () => {
    const html = readFileSync("index.html", "utf8");
    expect(html).toContain("<title>Reputul - Review Management for Local Service Businesses</title>");
    expect(html).not.toMatch(/contractors|3x more|before it hurts/i);
  });
});

describe("legal pages", () => {
  // ADDED (one header): the shared Navbar is the only header here too
  it.each([["Privacy Policy", PrivacyPolicyPage], ["Terms of Service", TermsOfServicePage], ["Communication policy", OptInPolicy]])(
    "%s doesn't add a second header", (title, Page) => {
      render(<MemoryRouter><Page /></MemoryRouter>);
      expect(screen.getByRole("heading", { level: 1, name: title })).toBeInTheDocument();
      expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
      expect(screen.queryByAltText("Reputul")).not.toBeInTheDocument();
    }
  );
});

describe("PrivacyPolicyPage", () => {
  it("has Google's Limited Use statement, linked to the policy", () => {
    expect(textOf(PrivacyPolicyPage)).toContain(
      "Reputul's use and transfer of information received from Google APIs adheres to the Google API Services User Data Policy, including the Limited Use requirements."
    );
    expect(screen.getByRole("link", { name: "Google API Services User Data Policy" })).toHaveAttribute(
      "href", "https://developers.google.com/terms/api-services-user-data-policy"
    );
  });

  it("explains in-app account deletion with support as the fallback", () => {
    const text = textOf(PrivacyPolicyPage);
    expect(text).toContain("Account & Billing → Delete account");
    expect(text).toContain("email support@reputul.com and we'll delete it within 30 days");
    expect(text).toContain("Last Updated: December 29, 2026");
  });
});

// CHANGED (texting policy)
describe("texting wording", () => {
  it.each([["policy", OptInPolicy], ["Terms", TermsOfServicePage]])("%s says who texts and how to stop", (_, Page) => {
    const text = textOf(Page);
    [
      "Reputul doesn't text people itself. Businesses that use Reputul text their own customers, from their own number, and only after the customer agrees.",
      "review requests and follow-ups", "essage frequency varies", "essage and data rates may apply",
      "isn't a condition of any purchase", "aren't shared with third parties for marketing", "December 31, 2026",
    ].forEach((s) => expect(text).toContain(s));
    expect(text).toMatch(/reply STOP to opt out or HELP for help/i);
    expect(text).not.toMatch(/JOIN|toll-free|business partners|appointment|TCPA|GDPR|CTIA|CAN-SPAM|per week|Program|2025|castle rock/);
  });

  it("the Terms make the business responsible for consent", () => {
    expect(textOf(TermsOfServicePage)).toContain("You are responsible for getting each customer's consent before you text them.");
  });

  it("the policy shows the real address and links to pages that exist", () => {
    expect(textOf(OptInPolicy)).toContain("Reputul, LLC · Denver, CO");
    screen.getAllByRole("link", { name: "Privacy Policy" }).forEach((a) => expect(a).toHaveAttribute("href", "/privacy"));
    expect(screen.getByRole("link", { name: "Terms of Service" })).toHaveAttribute("href", "/terms");
  });

  it("the Twilio proof page is gone", () => {
    expect(readFileSync("src/App.jsx", "utf8")).not.toMatch(/twilio-?proof/i);
  });
});
