// ADDED (service dates): date-only values (the backend's LocalDate, "YYYY-MM-DD") are calendar days, not moments.
// `new Date("2026-12-01")` reads them as midnight UTC, which shows as Nov 30 anywhere west of UTC,
// and `toISOString().split("T")[0]` gives tomorrow's date in the evening in the Americas.

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Parses "YYYY-MM-DD" as that day in the user's time zone. Other values go to `new Date` unchanged. */
export const parseDateOnly = (value) => {
  if (value instanceof Date) return value;
  const match = typeof value === "string" ? DATE_ONLY.exec(value) : null;
  if (match) return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return new Date(value);
};

/** Formats a service date for display; returns `fallback` when it's missing or unreadable. */
export const formatServiceDate = (value, fallback = "") => {
  if (!value) return fallback;
  const date = parseDateOnly(value);
  return Number.isNaN(date.getTime()) ? fallback : date.toLocaleDateString();
};

/** Today's date as "YYYY-MM-DD" in the user's time zone (not UTC). */
export const todayDateOnly = (now = new Date()) => {
  const pad = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};
