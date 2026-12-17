// ADDED (ask for review): "send later" choices and how a send time reads in the UI.

export const WHEN_OPTIONS = [
  { value: "now", label: "Now" },
  { value: "2h", label: "In 2 hours" },
  { value: "tomorrow", label: "Tomorrow 9 AM" },
  { value: "custom", label: "Pick a time" },
];

/** The moment to send, or null for now. custom is a datetime-local value ("2026-12-17T14:30"). */
export function sendAtFor(when, custom, now = new Date()) {
  if (when === "2h") return new Date(now.getTime() + 2 * 60 * 60 * 1000);
  if (when === "tomorrow") {
    const d = new Date(now);
    d.setDate(d.getDate() + 1);
    d.setHours(9, 0, 0, 0);
    return d;
  }
  if (when === "custom") {
    if (!custom) return undefined; // not picked yet
    const d = new Date(custom);
    return Number.isNaN(d.getTime()) ? undefined : d;
  }
  return null;
}

/** "today at 2:30 PM", "tomorrow at 9:00 AM", "Fri, Dec 19 at 9:00 AM". */
export function formatSendTime(value, now = new Date()) {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const time = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const day = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(d) - day(now)) / 86400000);
  if (diff === 0) return `today at ${time}`;
  if (diff === 1) return `tomorrow at ${time}`;
  const date = d.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
  return `${date} at ${time}`;
}

/** The value for a datetime-local input's min, in local time. */
export function localInputValue(d) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function channelWords(method) {
  if (method === "BOTH") return "text and email";
  return method === "EMAIL" ? "email" : "text";
}
