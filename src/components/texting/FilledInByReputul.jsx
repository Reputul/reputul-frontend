// ADDED (texting setup): the parts of the request Reputul writes, read-only so the owner can see them.
import React from "react";
import { USE_CASES } from "./texting";

export const filledInRows = (t) => [
  ["Use cases", (t.useCases || []).map((u) => USE_CASES[u] || u).join(" + ")],
  ["Estimated texts a month", t.monthlyVolume],
  ["What the texts are for", t.useCaseDescription],
  ["Sample text", t.sampleMessage],
  ["Reply when someone agrees", t.optInConfirmation],
  ["Reply to HELP", t.helpMessage],
  ["Additional info", t.additionalInfo],
  ["Status updates go to", t.notificationEmail],
];

/** Fills the {placeholders} in the server's template with what's typed so far. */
export const fillTemplate = (template, values) =>
  Object.fromEntries(
    Object.entries(template || {}).map(([key, text]) => [
      key,
      typeof text === "string" ? text.replace(/\{(\w+)\}/g, (whole, name) => values[name] ?? whole) : text,
    ])
  );

// CHANGED (texting setup): owners read this line in plain words. The exact registration wording stays in what's
// saved with the request and on the admin page (filledInRows).
const forOwner = (text, legalName) => ({
  ...text,
  additionalInfo: `We register this number only for ${legalName}, through Reputul.`,
});

const FilledInByReputul = ({ text, legalName }) => (
  <details className="rounded-lg border border-slate-200 bg-slate-50">
    <summary className="min-h-[44px] px-4 flex items-center cursor-pointer text-sm font-medium text-slate-900 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500">
      See what Reputul fills in for you
    </summary>
    <dl className="px-4 pb-4 space-y-3">
      {filledInRows(forOwner(text, legalName)).map(([label, value]) => (
        <div key={label}>
          <dt className="text-xs font-medium text-slate-500">{label}</dt>
          <dd className="text-sm text-slate-900 break-words">{value}</dd>
        </div>
      ))}
    </dl>
  </details>
);

export default FilledInByReputul;
