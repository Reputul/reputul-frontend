// src/components/plan/UpgradePrompt.jsx
// ADDED (plan limits): inline message shown when a send or "add location" is blocked by the plan.
import React from "react";
import { Link } from "react-router-dom";
import { Lock, MessageSquareOff, Building2, X } from "lucide-react";

const ICONS = {
  TRIAL_EXPIRED: Lock,
  SMS_LIMIT_REACHED: MessageSquareOff,
  LOCATION_LIMIT_REACHED: Building2,
};

const TITLES = {
  TRIAL_EXPIRED: "Your free trial has ended",
  SMS_LIMIT_REACHED: "You're out of texts for this period",
  LOCATION_LIMIT_REACHED: "You've reached your location limit",
  PAID_PLAN_NEEDED: "Texting needs a paid plan", // ADDED (texting setup)
};

export default function UpgradePrompt({ error, onDismiss, className = "" }) {
  if (!error) return null;
  const Icon = ICONS[error.code] || Lock;
  const title = TITLES[error.code] || "Plan limit reached";

  return (
    <div
      role="alert"
      data-testid="upgrade-prompt"
      className={`flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900 ${className}`}
    >
      <Icon className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-600" aria-hidden="true" />
      <div className="flex-1">
        <p className="font-semibold">{title}</p>
        <p className="mt-1 text-sm">{error.message}</p>
        <Link
          to={error.upgradeUrl || "/pricing"}
          className="mt-3 inline-flex items-center rounded-lg bg-amber-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-amber-700 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-2"
        >
          See plans
        </Link>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss"
          className="rounded p-1 text-amber-700 hover:bg-amber-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
