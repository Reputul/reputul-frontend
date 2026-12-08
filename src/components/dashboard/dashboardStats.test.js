// ADDED (dashboard redesign)
import { describe, it, expect } from "vitest";
import {
  computeDashboardStats,
  changeSentence,
  requestFunnel,
  durationLabel,
  friendlyAge,
  sourceLabel,
} from "./dashboardStats";

const now = new Date("2026-12-08T12:00:00Z");
const daysAgo = (n, h = 0) => new Date(now.getTime() - n * 86400000 + h * 3600000).toISOString();

const reviews = [
  { id: 1, rating: 5, source: "google_my_business", createdAt: daysAgo(2), platformResponse: "Thanks", platformResponseAt: daysAgo(2, 6) },
  { id: 2, rating: 2, source: "facebook", createdAt: daysAgo(5) },
  { id: 3, rating: 4, source: "google_my_business", createdAt: daysAgo(40) },
  { id: 4, rating: 3, source: "private_feedback", createdAt: daysAgo(1) },
  { id: 5, rating: "NaN", source: "manual", createdAt: null },
];

describe("computeDashboardStats", () => {
  const s = computeDashboardStats(reviews, 30, now);

  it("averages only valid ratings", () => {
    expect(s.averageRating).toBeCloseTo((5 + 2 + 4 + 3) / 4);
    expect(s.totalReviews).toBe(5);
  });

  it("counts the period and the previous period", () => {
    expect(s.periodCount).toBe(3);
    expect(s.previousCount).toBe(1);
    expect(s.lowRatedInPeriod).toBe(2);
  });

  it("lists public unanswered reviews oldest first and skips private feedback and hand-added reviews", () => {
    expect(s.waiting.map((r) => r.id)).toEqual([3, 2]); // 4 is private feedback, 5 was added by hand
  });

  it("works out reply rate and typical reply time for the period", () => {
    expect(s.responseRate).toBe(50); // 1 of 2 public reviews in the last 30 days
    expect(s.replyTimeHours).toBeCloseTo(6);
  });

  it("builds the star breakdown, sources and six months", () => {
    expect(s.distribution.find((d) => d.stars === 5).count).toBe(1);
    expect(s.bySource[0]).toMatchObject({ source: "Google", count: 2, inPeriod: 1 });
    expect(s.months).toHaveLength(6);
    expect(s.months[5].count).toBe(3);
  });

  it("handles no reviews without vanity numbers", () => {
    const empty = computeDashboardStats([], 30, now);
    expect(empty.averageRating).toBeNull();
    expect(empty.responseRate).toBeNull();
    expect(empty.waiting).toEqual([]);
    expect(computeDashboardStats(null, 30, now).totalReviews).toBe(0);
  });
});

describe("helpers", () => {
  it("writes change sentences with the right tone", () => {
    expect(changeSentence(5, 3, { days: 30 })).toEqual({ text: "Up 2 from the previous 30 days", tone: "good" });
    expect(changeSentence(4.2, 4.5, { days: 7, decimals: 1 })).toEqual({ text: "Down 0.3 from the previous 7 days", tone: "bad" });
    expect(changeSentence(2, 2)).toMatchObject({ tone: "neutral" });
    expect(changeSentence(null, 2)).toBeNull();
  });

  it("builds the funnel only after something was sent", () => {
    expect(requestFunnel({ totalSent: 0 })).toBeNull();
    const f = requestFunnel({ totalSent: 10, opened: 6, clicked: 4, completed: 2 });
    expect(f.map((x) => x.percent)).toEqual([100, 60, 40, 20]);
  });

  it("writes friendly ages", () => {
    expect(friendlyAge(daysAgo(0, -0.5), now)).toBe("30 minutes ago");
    expect(friendlyAge(daysAgo(1), now)).toBe("yesterday");
    expect(friendlyAge(daysAgo(5), now)).toBe("5 days ago");
    expect(friendlyAge(daysAgo(21), now)).toBe("3 weeks ago");
    expect(friendlyAge(null, now)).toBe("");
  });

  it("formats durations and sources", () => {
    expect(durationLabel(0.5)).toBe("30m");
    expect(durationLabel(6)).toBe("6h");
    expect(durationLabel(72)).toBe("3d");
    expect(sourceLabel("google_my_business")).toBe("Google");
    expect(sourceLabel("manual")).toBe("Added by you");
  });
});
