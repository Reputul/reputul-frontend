// ADDED (dashboard redesign): pure helpers that turn the business's review list into the numbers the
// dashboard shows. Kept free of React so they're easy to test. Everything is computed from
// GET /api/v1/reviews/business/{id}, which is already scoped to the caller's organization.

const DAY = 24 * 60 * 60 * 1000;

const toDate = (value) => {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

const validRating = (r) => Number.isFinite(Number(r?.rating)) && Number(r.rating) >= 1 && Number(r.rating) <= 5;

export const isReplied = (review) => Boolean(review?.platformResponse && String(review.platformResponse).trim());

/** Friendly source names. Platform colors stay inside logos (DESIGN.md), so we only return words. */
export const sourceLabel = (source) => {
  const key = String(source || "manual").toLowerCase();
  if (key.includes("google")) return "Google";
  if (key.includes("facebook")) return "Facebook";
  if (key.includes("yelp")) return "Yelp";
  if (key.includes("feedback") || key.includes("private")) return "Private feedback";
  if (key === "manual") return "Added by you";
  return key.charAt(0).toUpperCase() + key.slice(1).replace(/_/g, " ");
};

/** Reviews that live on a review site and can get a public reply (not hand-added or private feedback). */
export const isPublicReview = (review) => {
  const label = sourceLabel(review?.source);
  return label !== "Private feedback" && label !== "Added by you";
};

export const average = (reviews) => {
  const rated = reviews.filter(validRating);
  if (rated.length === 0) return null;
  return rated.reduce((sum, r) => sum + Number(r.rating), 0) / rated.length;
};

/** Short age like "6h", "3d", "2mo". */
export const ageLabel = (value, now = new Date()) => {
  const d = toDate(value);
  if (!d) return "";
  const mins = Math.max(0, Math.round((now - d) / 60000));
  if (mins < 60) return `${mins}m`;
  const hours = Math.round(mins / 60);
  if (hours < 48) return `${hours}h`;
  const days = Math.round(hours / 24);
  if (days < 60) return `${days}d`;
  const months = Math.round(days / 30);
  if (months < 24) return `${months}mo`;
  return `${Math.round(months / 12)}y`;
};

// ADDED (dashboard friendly style): "5 days ago", "2 weeks ago" for review rows
export const friendlyAge = (value, now = new Date()) => {
  const d = toDate(value);
  if (!d) return "";
  const mins = Math.max(0, Math.round((now - d) / 60000));
  const plural = (n, unit) => `${n} ${unit}${n === 1 ? "" : "s"} ago`;
  if (mins < 2) return "just now";
  if (mins < 60) return plural(mins, "minute");
  const hours = Math.round(mins / 60);
  if (hours < 24) return plural(hours, "hour");
  const days = Math.round(hours / 24);
  if (days < 14) return days === 1 ? "yesterday" : plural(days, "day");
  if (days < 60) return plural(Math.round(days / 7), "week");
  const months = Math.round(days / 30);
  if (months < 24) return plural(months, "month");
  return plural(Math.round(months / 12), "year");
};

/** Hours formatted for people: "45m", "6h", "2.5d". */
export const durationLabel = (hours) => {
  if (hours == null || !Number.isFinite(hours)) return null;
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))}m`;
  if (hours < 48) return `${Math.round(hours)}h`;
  const days = hours / 24;
  return `${days < 10 ? days.toFixed(1).replace(/\.0$/, "") : Math.round(days)}d`;
};

const median = (values) => {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

/** Reviews in [start, end). */
const between = (reviews, start, end) =>
  reviews.filter((r) => {
    const d = toDate(r.createdAt);
    return d && d >= start && d < end;
  });

/**
 * The whole dashboard in one pass.
 * @param {Array} reviews  ReviewDto list
 * @param {number} days    period length (7, 30, 90)
 * @param {Date} now
 */
export function computeDashboardStats(reviews = [], days = 30, now = new Date()) {
  const list = Array.isArray(reviews) ? reviews : [];
  const periodStart = new Date(now.getTime() - days * DAY);
  const prevStart = new Date(now.getTime() - 2 * days * DAY);
  const current = between(list, periodStart, now);
  const previous = between(list, prevStart, periodStart);

  // Public reviews are the ones that can get a public reply; hand-added reviews and private feedback aren't on a site.
  const publicReviews = list.filter(isPublicReview);

  // Waiting on you: unanswered public reviews, oldest first (DESIGN.md: oldest waiting first)
  const waiting = publicReviews
    .filter((r) => !isReplied(r))
    .sort((a, b) => (toDate(a.createdAt)?.getTime() ?? 0) - (toDate(b.createdAt)?.getTime() ?? 0));

  // Response rate and reply time over the period's public reviews (all time if the period is empty)
  const replyBase = between(publicReviews, periodStart, now);
  const rateBase = replyBase.length > 0 ? replyBase : publicReviews;
  const repliedCount = rateBase.filter(isReplied).length;
  const responseRate = rateBase.length > 0 ? Math.round((repliedCount / rateBase.length) * 100) : null;

  const replyHours = (base) =>
    base
      .filter(isReplied)
      .map((r) => {
        const made = toDate(r.createdAt);
        const answered = toDate(r.platformResponseAt);
        return made && answered && answered >= made ? (answered - made) / 3600000 : null;
      })
      .filter((h) => h != null);
  const replyTimeHours = median(replyHours(replyBase.length > 0 ? replyBase : publicReviews));
  const prevReplyTimeHours = median(replyHours(between(publicReviews, prevStart, periodStart)));

  // Star breakdown (all time)
  const distribution = [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: list.filter((r) => validRating(r) && Math.round(Number(r.rating)) === stars).length,
  }));

  // By source (all time)
  const bySourceMap = new Map();
  list.forEach((r) => {
    const label = sourceLabel(r.source);
    const entry = bySourceMap.get(label) || { source: label, count: 0, total: 0, rated: 0, inPeriod: 0 };
    entry.count += 1;
    if (validRating(r)) {
      entry.total += Number(r.rating);
      entry.rated += 1;
    }
    const d = toDate(r.createdAt);
    if (d && d >= periodStart && d < now) entry.inPeriod += 1;
    bySourceMap.set(label, entry);
  });
  const bySource = [...bySourceMap.values()]
    .map(({ total, rated, ...rest }) => ({ ...rest, average: rated > 0 ? total / rated : null }))
    .sort((a, b) => b.count - a.count);

  // Last 6 months: count and average, oldest first
  const months = [];
  for (let i = 5; i >= 0; i -= 1) {
    const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
    const inMonth = between(list, start, end);
    const avg = average(inMonth);
    months.push({
      key: `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, "0")}`,
      label: start.toLocaleString("en-US", { month: "short" }),
      count: inMonth.length,
      average: avg,
    });
  }

  const lastReplied = list
    .filter(isReplied)
    .map((r) => toDate(r.platformResponseAt) || toDate(r.createdAt))
    .filter(Boolean)
    .sort((a, b) => b - a)[0] || null;

  // ADDED (dashboard friendly style): newest sync time, for "synced 4 minutes ago" in the header
  const lastSynced = list
    .map((r) => toDate(r.syncedAt))
    .filter(Boolean)
    .sort((a, b) => b - a)[0] || null;

  return {
    lastSynced,
    totalReviews: list.length,
    averageRating: average(list),
    periodCount: current.length,
    previousCount: previous.length,
    periodAverage: average(current),
    // Birdeye-style "3 stars or less" count for the period
    lowRatedInPeriod: current.filter((r) => validRating(r) && Number(r.rating) <= 3).length,
    previousAverage: average(previous),
    waiting,
    responseRate,
    replyTimeHours,
    prevReplyTimeHours,
    distribution,
    bySource,
    months,
    lastReplied,
    recent: [...list]
      .sort((a, b) => (toDate(b.createdAt)?.getTime() ?? 0) - (toDate(a.createdAt)?.getTime() ?? 0))
      .slice(0, 5),
  };
}

/** "up 3 from the previous 30 days" style sentences. Returns { text, tone } or null. */
export function changeSentence(current, previous, { days = 30, unit = "", decimals = 0, lowerIsBetter = false } = {}) {
  if (current == null || previous == null || !Number.isFinite(current) || !Number.isFinite(previous)) return null;
  const diff = current - previous;
  const rounded = Number(Math.abs(diff).toFixed(decimals));
  const span = `the previous ${days} days`;
  if (rounded === 0) return { text: `Same as ${span}`, tone: "neutral" };
  const better = lowerIsBetter ? diff < 0 : diff > 0;
  return {
    text: `${diff > 0 ? "Up" : "Down"} ${rounded}${unit} from ${span}`,
    tone: better ? "good" : "bad",
  };
}

/** Request funnel from GET /api/v1/review-requests/stats. Returns null until something was sent. */
export function requestFunnel(stats) {
  if (!stats) return null;
  const sent = Number(stats.totalSent) || 0;
  if (sent === 0) return null;
  const step = (label, value) => ({
    label,
    value: Number(value) || 0,
    percent: Math.round(((Number(value) || 0) / sent) * 100),
  });
  return [
    step("Sent", sent),
    step("Opened", stats.opened),
    step("Clicked the link", stats.clicked),
    step("Left a review", stats.completed),
  ];
}
