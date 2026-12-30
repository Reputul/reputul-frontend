// ADDED (text consent): the "Agreed to texts" checkbox and "How did they agree?", used in the customer forms and Ask.
import React, { useId } from "react";
import { CONSENT_METHODS, CUSTOMER_TEXTED } from "./textConsent";

const SELECT =
  "w-full min-h-[44px] px-3 rounded-lg border border-slate-300 bg-white text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent";

export const ConsentMethodSelect = ({ id, value, onChange, describedBy }) => (
  <div>
    <label htmlFor={id} className="block text-sm font-medium text-slate-700 mb-1">
      How did they agree?
    </label>
    <select id={id} value={value || ""} onChange={(e) => onChange(e.target.value)} className={SELECT} aria-describedby={describedBy}>
      <option value="">Choose one</option>
      {CONSENT_METHODS.map((m) => (
        <option key={m.value} value={m.value}>
          {m.label}
        </option>
      ))}
      {value === CUSTOMER_TEXTED.value && <option value={value}>{CUSTOMER_TEXTED.label}</option>}
    </select>
  </div>
);

const TextConsentFields = ({ agreed, method, onChange, disabled = false, help, label = "Agreed to texts" }) => {
  const id = useId();
  return (
    <div>
      <div className="flex items-start gap-3 min-h-[44px]">
        <input
          id={`${id}-agreed`}
          type="checkbox"
          checked={agreed}
          disabled={disabled}
          onChange={(e) => onChange({ agreed: e.target.checked, method: e.target.checked ? method : "" })}
          aria-describedby={help ? `${id}-help` : undefined}
          className="mt-0.5 h-5 w-5 rounded border-slate-300 text-[#7d2ae8] focus:ring-purple-500 disabled:opacity-50"
        />
        <div>
          <label htmlFor={`${id}-agreed`} className="block text-sm font-medium text-slate-700">
            {label}
          </label>
          {help && (
            <p id={`${id}-help`} className="text-sm text-slate-500 mt-0.5">
              {help}
            </p>
          )}
          {/* ADDED (texting setup): a new tab, so a half-filled form isn't lost */}
          <a
            href="/settings/texting#why"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 inline-block text-sm font-medium text-[#7d2ae8] hover:text-purple-700 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
          >
            Why do I need this?<span className="sr-only"> (opens in a new tab)</span>
          </a>
        </div>
      </div>
      {agreed && !disabled && (
        <div className="mt-2 sm:pl-8">
          <ConsentMethodSelect id={`${id}-method`} value={method} onChange={(m) => onChange({ agreed: true, method: m })} />
        </div>
      )}
    </div>
  );
};

export default TextConsentFields;
