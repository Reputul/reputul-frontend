// src/api/planApi.js
// ADDED (plan limits): client for GET /api/v1/plan/status, plus helpers to recognise plan-limit errors.
//
// The backend reports a blocked action in one of two ways:
//   1. 200 with { status: "FAILED", errorMessage, code, upgradeUrl }  (older send endpoints keep this shape)
//   2. 402 problem+json with { detail, code, upgradeUrl }            (everything else)
// getPlanLimitError() understands both, so components don't need to care which one they got.

import axios from "axios";
import { z } from "zod";
import { buildUrl } from "../config/api";

export const PLAN_CHANGED_EVENT = "reputul:plan-changed";

export const PLAN_LIMIT_CODES = ["TRIAL_EXPIRED", "SMS_LIMIT_REACHED", "LOCATION_LIMIT_REACHED"];

const UsageSchema = z.object({
  used: z.number(),
  limit: z.number(), // -1 = unlimited
});

export const PlanStatusSchema = z.object({
  plan: z.string().nullable(), // SOLO | PRO | GROWTH | BETA | null when expired
  status: z.enum(["ACTIVE", "TRIALING", "PAST_DUE", "BETA", "TRIAL", "EXPIRED"]),
  canSend: z.boolean(),
  trialEndsAt: z.string().nullable().optional(),
  periodStart: z.string().nullable().optional(),
  periodEnd: z.string().nullable().optional(),
  locations: UsageSchema,
  sms: UsageSchema,
  maxUsers: z.number().optional(),
  upgradeUrl: z.string().default("/pricing"),
});

const authHeaders = (token) => ({
  headers: { Authorization: `Bearer ${token || localStorage.getItem("token")}` },
});

export async function fetchPlanStatus(token) {
  const res = await axios.get(buildUrl("/api/v1/plan/status"), authHeaders(token));
  return PlanStatusSchema.parse(res.data);
}

/** Tell any mounted PlanBanner to refresh (call after a send or after adding a location). */
export function notifyPlanChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(PLAN_CHANGED_EVENT));
  }
}

/**
 * Returns { code, message, upgradeUrl } when the response body or axios error is a plan-limit block,
 * otherwise null. Accepts either a response body (shape 1) or an axios error (shape 2).
 */
export function getPlanLimitError(bodyOrError) {
  if (!bodyOrError) return null;
  const body = bodyOrError.response ? bodyOrError.response.data : bodyOrError;
  const status = bodyOrError.response ? bodyOrError.response.status : undefined;
  if (!body || typeof body !== "object") return null;

  const code = body.code || (typeof body.error === "string" && PLAN_LIMIT_CODES.includes(body.error) ? body.error : null);
  if (!PLAN_LIMIT_CODES.includes(code) && status !== 402) return null;

  return {
    code: code || "PLAN_LIMIT",
    message: body.errorMessage || body.detail || body.message || "Your plan doesn't allow this right now.",
    upgradeUrl: body.upgradeUrl || "/pricing",
  };
}

/** Days until a date (rounded up), or null. */
export function daysUntil(iso, now = new Date()) {
  if (!iso) return null;
  const ms = new Date(iso).getTime() - now.getTime();
  return Math.max(0, Math.ceil(ms / 86400000));
}
