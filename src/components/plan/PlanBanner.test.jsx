// ADDED (plan limits): banner states and the plan-limit error helper
import React from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import PlanBanner, { bannerFor } from "./PlanBanner";
import * as planApi from "../../api/planApi";
import { getPlanLimitError } from "../../api/planApi";

vi.mock("../../api/planApi", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, fetchPlanStatus: vi.fn() };
});

const NOW = new Date("2026-11-30T12:00:00Z");

const status = (overrides = {}) => ({
  plan: "SOLO",
  status: "ACTIVE",
  canSend: true,
  trialEndsAt: null,
  periodStart: "2026-11-01T00:00:00Z",
  periodEnd: "2026-12-01T00:00:00Z",
  locations: { used: 1, limit: 1 },
  sms: { used: 10, limit: 100 },
  maxUsers: 1,
  upgradeUrl: "/pricing",
  ...overrides,
});

const renderBanner = () =>
  render(
    <MemoryRouter>
      <PlanBanner token="t" />
    </MemoryRouter>
  );

describe("bannerFor", () => {
  it("shows nothing for a paid plan under 80% of texts", () => {
    expect(bannerFor(status(), NOW)).toBeNull();
  });

  it("shows nothing for beta (unlimited texts)", () => {
    expect(bannerFor(status({ plan: "BETA", status: "BETA", sms: { used: 5000, limit: -1 } }), NOW)).toBeNull();
  });

  it("warns at 80% of texts", () => {
    const b = bannerFor(status({ sms: { used: 80, limit: 100 } }), NOW);
    expect(b.tone).toBe("amber");
    expect(b.text).toMatch(/80 of 100 texts/);
  });

  it("says texts are used up but email is unlimited", () => {
    const b = bannerFor(status({ sms: { used: 100, limit: 100 } }), NOW);
    expect(b.text).toMatch(/used all 100 texts/);
    expect(b.text).toMatch(/Email requests are still unlimited/);
  });

  it("counts trial days left", () => {
    const b = bannerFor(status({ status: "TRIAL", trialEndsAt: "2026-12-03T12:00:00Z" }), NOW);
    expect(b.text).toBe("3 days left in your free trial.");
  });

  it("sends past-due accounts to billing", () => {
    expect(bannerFor(status({ status: "PAST_DUE" }), NOW).to).toBe("/account/billing");
  });
});

describe("PlanBanner", () => {
  afterEach(() => vi.clearAllMocks());

  it("explains read-only mode when the trial has ended", async () => {
    planApi.fetchPlanStatus.mockResolvedValue(
      status({ plan: null, status: "EXPIRED", canSend: false, sms: { used: 0, limit: 0 }, locations: { used: 1, limit: 0 } })
    );
    renderBanner();
    expect(await screen.findByText(/free trial has ended/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /choose a plan/i })).toHaveAttribute("href", "/pricing");
  });

  it("shows an accessible SMS meter during the trial", async () => {
    planApi.fetchPlanStatus.mockResolvedValue(
      status({ status: "TRIAL", trialEndsAt: "2026-12-10T00:00:00Z", sms: { used: 25, limit: 100 } })
    );
    renderBanner();
    const meter = await screen.findByRole("progressbar", { name: /texts used/i });
    expect(meter).toHaveAttribute("aria-valuenow", "25");
    expect(screen.getByText("25 / 100 texts")).toBeInTheDocument();
  });

  it("renders nothing if the status can't be loaded", async () => {
    planApi.fetchPlanStatus.mockRejectedValue(new Error("network"));
    const { container } = renderBanner();
    await new Promise((r) => setTimeout(r, 0));
    expect(container).toBeEmptyDOMElement();
  });
});

describe("getPlanLimitError", () => {
  it("reads the 200 FAILED shape", () => {
    expect(
      getPlanLimitError({ status: "FAILED", errorMessage: "Out of texts", code: "SMS_LIMIT_REACHED", upgradeUrl: "/pricing" })
    ).toEqual({ code: "SMS_LIMIT_REACHED", message: "Out of texts", upgradeUrl: "/pricing" });
  });

  it("reads a 402 problem+json axios error", () => {
    const err = { response: { status: 402, data: { detail: "Your Solo plan includes 1 location.", code: "LOCATION_LIMIT_REACHED", upgradeUrl: "/pricing" } } };
    expect(getPlanLimitError(err).message).toBe("Your Solo plan includes 1 location.");
  });

  it("ignores ordinary failures", () => {
    expect(getPlanLimitError({ status: "FAILED", errorMessage: "Customer email is required" })).toBeNull();
    expect(getPlanLimitError({ response: { status: 500, data: { error: "boom" } } })).toBeNull();
  });
});
