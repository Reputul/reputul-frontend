// src/components/plan/PlanBanner.jsx
// ADDED (plan limits): top-of-app banner for trial status, expired trials, failed payments and SMS usage.
// Shows nothing when everything is fine (paid or beta, under 80% of texts) or if the status can't be loaded,
// so a backend hiccup never blocks the app.
import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchPlanStatus, daysUntil, PLAN_CHANGED_EVENT } from "../../api/planApi";

const TONES = {
  red: "border-red-200 bg-red-50 text-red-900",
  amber: "border-amber-200 bg-amber-50 text-amber-900",
  blue: "border-indigo-200 bg-indigo-50 text-indigo-900",
};

const BUTTON_TONES = {
  red: "bg-red-600 hover:bg-red-700 focus:ring-red-500",
  amber: "bg-amber-600 hover:bg-amber-700 focus:ring-amber-500",
  blue: "bg-indigo-600 hover:bg-indigo-700 focus:ring-indigo-500",
};

const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : null;

/** Decide what (if anything) to show. Exported for tests. */
export function bannerFor(status, now = new Date()) {
  if (!status) return null;
  const { sms } = status;
  const smsLimited = sms && sms.limit > 0;
  const smsPct = smsLimited ? sms.used / sms.limit : 0;
  const resets = formatDate(status.periodEnd);

  if (status.status === "EXPIRED") {
    return {
      tone: "red",
      text: "Your free trial has ended. Your reviews are still here, but sending review requests is paused until you choose a plan.",
      cta: "Choose a plan",
      to: status.upgradeUrl,
    };
  }
  if (status.status === "PAST_DUE") {
    return {
      tone: "amber",
      text: "Your last payment didn't go through. Update your card to keep sending review requests.",
      cta: "Update billing",
      to: "/account/billing",
    };
  }
  if (smsLimited && smsPct >= 1) {
    return {
      tone: "amber",
      text: `You've used all ${sms.limit} texts this period${resets ? ` (resets ${resets})` : ""}. Email requests are still unlimited.`,
      cta: "Get more texts",
      to: status.upgradeUrl,
      meter: true,
    };
  }
  if (status.status === "TRIAL") {
    const days = daysUntil(status.trialEndsAt, now);
    return {
      tone: "blue",
      text:
        days === null
          ? "You're on a free trial."
          : `${days} day${days === 1 ? "" : "s"} left in your free trial.`,
      cta: "Choose a plan",
      to: status.upgradeUrl,
      meter: smsLimited,
    };
  }
  if (smsLimited && smsPct >= 0.8) {
    return {
      tone: "amber",
      text: `You've used ${sms.used} of ${sms.limit} texts this period${resets ? ` (resets ${resets})` : ""}.`,
      cta: "Upgrade",
      to: status.upgradeUrl,
      meter: true,
    };
  }
  return null;
}

export default function PlanBanner({ token }) {
  const [status, setStatus] = useState(null);

  const load = useCallback(async () => {
    try {
      setStatus(await fetchPlanStatus(token));
    } catch (err) {
      // Not fatal: the app works without the banner.
      console.warn("Plan status unavailable:", err?.message);
      setStatus(null);
    }
  }, [token]);

  useEffect(() => {
    load();
    window.addEventListener(PLAN_CHANGED_EVENT, load);
    return () => window.removeEventListener(PLAN_CHANGED_EVENT, load);
  }, [load]);

  const banner = bannerFor(status);
  if (!banner) return null;

  const { sms } = status;
  const pct = sms.limit > 0 ? Math.min(100, Math.round((sms.used / sms.limit) * 100)) : 0;

  return (
    <div
      role="status"
      data-testid="plan-banner"
      className={`mx-4 mt-4 flex flex-col gap-3 rounded-xl border px-4 py-3 sm:flex-row sm:items-center ${TONES[banner.tone]}`}
    >
      <div className="flex-1">
        <p className="text-sm font-medium">{banner.text}</p>
        {banner.meter && (
          <div className="mt-2 flex items-center gap-3">
            <div
              role="progressbar"
              aria-label="Texts used this period"
              aria-valuemin={0}
              aria-valuemax={sms.limit}
              aria-valuenow={Math.min(sms.used, sms.limit)}
              className="h-2 w-40 overflow-hidden rounded-full bg-white/70"
            >
              <div className="h-full rounded-full bg-current opacity-60" style={{ width: `${pct}%` }} />
            </div>
            <span className="text-xs">
              {sms.used} / {sms.limit} texts
            </span>
          </div>
        )}
      </div>
      <Link
        to={banner.to}
        className={`inline-flex items-center justify-center rounded-lg px-3 py-1.5 text-sm font-semibold text-white focus:outline-none focus:ring-2 focus:ring-offset-2 ${BUTTON_TONES[banner.tone]}`}
      >
        {banner.cta}
      </Link>
    </div>
  );
}
