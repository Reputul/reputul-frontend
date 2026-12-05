// ADDED (service dates)
import { formatServiceDate, parseDateOnly, todayDateOnly } from "./dates";

describe("dates", () => {
  it("reads a YYYY-MM-DD value as that calendar day in local time", () => {
    const d = parseDateOnly("2026-12-01");
    expect([d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([2026, 11, 1]);
  });

  it("formats a service date as the same day it was entered", () => {
    expect(formatServiceDate("2026-12-01")).toBe(new Date(2026, 11, 1).toLocaleDateString());
  });

  it("uses the fallback for missing or unreadable dates", () => {
    expect(formatServiceDate(null, "Recent")).toBe("Recent");
    expect(formatServiceDate("not a date", "Recent")).toBe("Recent");
  });

  it("still accepts full timestamps", () => {
    expect(formatServiceDate("2026-12-01T15:00:00Z")).toBe(new Date("2026-12-01T15:00:00Z").toLocaleDateString());
  });

  it("gives today's local date, even late in the evening", () => {
    expect(todayDateOnly(new Date(2026, 11, 4, 23, 30))).toBe("2026-12-04");
    expect(todayDateOnly(new Date(2026, 0, 9, 0, 5))).toBe("2026-01-09");
  });
});
