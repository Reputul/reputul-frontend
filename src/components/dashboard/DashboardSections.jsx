// ADDED (dashboard redesign): the sections of the new dashboard, styled per DESIGN.md ("Report card").
// Flat white tiles on the canvas, 1px rule borders, mono numbers, status as color plus a word.
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Check, CheckCircle2, Circle, Copy, ExternalLink, MessageSquareReply } from "lucide-react";
import { ageLabel, changeSentence, durationLabel, isPublicReview, isReplied, sourceLabel } from "./dashboardStats";

const ICON = { strokeWidth: 1.75, "aria-hidden": true };

export const Card = ({ title, action, children, className = "", labelledBy }) => (
  <section
    aria-labelledby={labelledBy}
    className={`bg-white border border-rule rounded-lg ${className}`}
  >
    {title && (
      <div className="flex items-center justify-between gap-4 px-4 sm:px-5 pt-4 pb-3">
        <h2 id={labelledBy} className="text-lg font-semibold text-ink">
          {title}
        </h2>
        {action}
      </div>
    )}
    {children}
  </section>
);

const toneClass = { good: "text-good", bad: "text-bad", neutral: "text-text-2" };

export const gradeClass = (rating) => {
  const r = Math.round(Number(rating) || 0);
  if (r >= 4) return "text-good";
  if (r === 3) return "text-waiting";
  return "text-bad";
};

/* ---------- Stat tiles ---------- */

export const StatTile = ({ label, value, suffix, change, note, testId, className = "" }) => (
  <div className={`bg-white border border-rule rounded-lg p-4 ${className}`} data-testid={testId}>
    <p className="text-xs text-text-3">{label}</p>
    <p className="mt-1 font-plex-mono font-medium text-[28px] lg:text-[36px] leading-[1.1] text-ink tabular-nums">
      {value}
      {suffix && <span className="text-base text-text-3 ml-1">{suffix}</span>}
    </p>
    {change && <p className={`mt-1 text-xs ${toneClass[change.tone]}`}>{change.text}</p>}
    {note && <p className="mt-1 text-xs text-text-3">{note}</p>}
  </div>
);

export const StatTilesSkeleton = () => (
  <div className="grid grid-cols-2 lg:grid-cols-3 gap-3" aria-hidden="true" data-testid="stats-skeleton">
    {[0, 1, 2].map((i) => (
      <div key={i} className={`bg-white border border-rule rounded-lg p-4 ${i === 2 ? "hidden lg:block" : ""}`}>
        <div className="h-3 w-20 bg-canvas rounded" />
        <div className="h-9 w-16 bg-canvas rounded mt-2" />
        <div className="h-3 w-32 bg-canvas rounded mt-2" />
      </div>
    ))}
  </div>
);

/**
 * Rating, new reviews, reply speed. DESIGN.md: max 3 tiles, never a vanity zero.
 */
export const StatTiles = ({ stats, days }) => {
  const tiles = [];
  if (stats.averageRating != null) {
    tiles.push(
      <StatTile
        key="rating"
        testId="tile-rating"
        label="Average rating"
        value={stats.averageRating.toFixed(1)}
        suffix="★"
        note={`${stats.totalReviews} review${stats.totalReviews === 1 ? "" : "s"} in total`}
        change={changeSentence(stats.periodAverage, stats.previousAverage, { days, decimals: 1 })}
      />
    );
  }
  if (stats.totalReviews > 0) {
    tiles.push(
      <StatTile
        key="new"
        testId="tile-new"
        label={`New reviews, last ${days} days`}
        value={stats.periodCount}
        change={changeSentence(stats.periodCount, stats.previousCount, { days })}
      />
    );
  }
  if (stats.responseRate != null) {
    const time = durationLabel(stats.replyTimeHours);
    const prev = durationLabel(stats.prevReplyTimeHours);
    tiles.push(
      <StatTile
        key="reply"
        testId="tile-reply"
        label="Replied to"
        value={`${stats.responseRate}%`}
        note={time ? `Typical reply in ${time}${prev ? ` (was ${prev})` : ""}` : "of public reviews"}
      />
    );
  }
  if (tiles.length === 0) return null;
  // DESIGN.md: 2 tiles on phones, 3 from lg
  if (tiles.length === 3) tiles[2] = React.cloneElement(tiles[2], { className: "hidden lg:block" });
  return <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">{tiles}</div>;
};

/* ---------- Setup checklist (new accounts) ---------- */

export const SetupChecklist = ({ steps }) => {
  const done = steps.filter((s) => s.done).length;
  const current = steps.find((s) => !s.done);
  const pct = Math.round((done / steps.length) * 100);
  return (
    <Card title="Get set up" labelledBy="setup-heading">
      <div className="px-4 sm:px-5 pb-4">
        <p className="text-sm text-text-2">
          About 10 minutes. {done} of {steps.length} done.
        </p>
        <div
          className="mt-3 h-2 rounded-full bg-rule overflow-hidden"
          role="progressbar"
          aria-label="Setup progress"
          aria-valuemin={0}
          aria-valuemax={steps.length}
          aria-valuenow={done}
        >
          <div className="h-full bg-brand-600 rounded-full" style={{ width: `${pct}%` }} />
        </div>
      </div>
      <ol className="border-t border-rule divide-y divide-rule">
        {steps.map((step) => {
          const isCurrent = current && step.key === current.key;
          return (
            <li key={step.key} className="flex items-center gap-3 px-4 sm:px-5 py-3 min-h-[56px]">
              {step.done ? (
                <CheckCircle2 size={20} className="text-good shrink-0" {...ICON} />
              ) : (
                <Circle size={20} className="text-text-3 shrink-0" {...ICON} />
              )}
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-medium ${step.done ? "text-text-2 line-through" : "text-ink"}`}>
                  {step.label}
                  <span className="sr-only">{step.done ? " (done)" : " (to do)"}</span>
                </p>
                {!step.done && step.help && <p className="text-xs text-text-3 mt-0.5">{step.help}</p>}
              </div>
              {isCurrent && step.action}
            </li>
          );
        })}
      </ol>
    </Card>
  );
};

/* ---------- Review rows ---------- */

export const ReviewRow = ({ review, onReply, now, showStatus = false }) => {
  const replied = isReplied(review);
  const canReply = isPublicReview(review); // hand-added reviews and private feedback have no public reply
  const age = ageLabel(review.createdAt, now);
  return (
    <li className="grid grid-cols-[auto_1fr] sm:grid-cols-[auto_1fr_auto] gap-x-3 gap-y-2 px-4 sm:px-5 py-3">
      <span
        className={`font-plex-mono font-medium text-lg leading-6 w-9 ${gradeClass(review.rating)}`}
        aria-label={`${review.rating} out of 5 stars`}
      >
        {review.rating}★
      </span>
      <div className="min-w-0">
        <p className="text-sm">
          <span className="font-semibold text-ink">{review.customerName || "Anonymous"}</span>
          <span className="text-text-3"> · {sourceLabel(review.source)}</span>
          {!replied && canReply && !showStatus ? (
            <span className="text-waiting"> · waiting {age}</span>
          ) : (
            <span className="text-text-3"> · {age}</span>
          )}
        </p>
        {review.comment ? (
          <p className="text-sm text-text-2 line-clamp-1 mt-0.5">{review.comment}</p>
        ) : (
          <p className="text-sm text-text-3 italic mt-0.5">No written review</p>
        )}
      </div>
      <div className="col-span-2 sm:col-span-1 flex items-center gap-2 sm:justify-end">
        {showStatus && canReply && (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-medium ${
              replied ? "bg-good-bg text-good" : "bg-waiting-bg text-waiting"
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${replied ? "bg-good" : "bg-waiting"}`} aria-hidden="true" />
            {replied ? "Replied" : "Waiting"}
          </span>
        )}
        {replied || !canReply ? (
          <button
            type="button"
            onClick={() => onReply(review)}
            className="h-11 px-4 rounded-lg text-sm font-medium text-text-2 hover:bg-canvas transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
            aria-label={`View review from ${review.customerName || "Anonymous"}`}
          >
            View
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onReply(review)}
            className="h-11 w-full sm:w-auto px-4 rounded-lg text-sm font-medium bg-brand-600 hover:bg-brand-700 text-white inline-flex items-center justify-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
            aria-label={`Reply to ${review.customerName || "Anonymous"}`}
          >
            <MessageSquareReply size={18} {...ICON} />
            Reply
          </button>
        )}
      </div>
    </li>
  );
};

export const ReviewRowsSkeleton = ({ rows = 3 }) => (
  <ul className="divide-y divide-rule border-t border-rule" aria-hidden="true" data-testid="rows-skeleton">
    {Array.from({ length: rows }).map((_, i) => (
      <li key={i} className="flex gap-3 px-4 sm:px-5 py-4">
        <div className="h-5 w-8 bg-canvas rounded" />
        <div className="flex-1 space-y-2">
          <div className="h-3 w-40 bg-canvas rounded" />
          <div className="h-3 w-full bg-canvas rounded" />
        </div>
      </li>
    ))}
  </ul>
);

const MAX_WAITING = 5;

export const WaitingOnYou = ({ waiting, lastReplied, onReply, onAsk, now }) => {
  if (waiting.length === 0) {
    return (
      <Card labelledBy="caught-up-heading">
        <div className="px-4 sm:px-5 py-6 flex flex-col sm:flex-row sm:items-center gap-4">
          <CheckCircle2 size={24} className="text-good shrink-0" {...ICON} />
          <div className="flex-1">
            <h2 id="caught-up-heading" className="text-lg font-semibold text-ink">
              You're caught up
            </h2>
            <p className="text-sm text-text-2">
              Every review has a reply.
              {lastReplied ? ` Last one was ${ageLabel(lastReplied, now)} ago.` : ""}
            </p>
          </div>
          {onAsk && (
            <button
              type="button"
              onClick={onAsk}
              className="h-11 px-4 rounded-lg text-sm font-medium bg-white border border-rule-strong text-ink hover:bg-canvas transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
            >
              Ask for a review
            </button>
          )}
        </div>
      </Card>
    );
  }
  const shown = waiting.slice(0, MAX_WAITING);
  return (
    <Card
      labelledBy="waiting-heading"
      title={
        <>
          Waiting on you{" "}
          <span className="font-plex-mono text-waiting" aria-label={`${waiting.length} reviews`}>
            {waiting.length}
          </span>
        </>
      }
      action={
        <Link
          to="/reviews"
          className="text-sm font-medium text-brand-600 hover:text-brand-700 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
        >
          See all reviews
        </Link>
      }
    >
      <ul className="divide-y divide-rule border-t border-rule">
        {shown.map((r) => (
          <ReviewRow key={r.id} review={r} onReply={onReply} now={now} />
        ))}
      </ul>
      {waiting.length > shown.length && (
        <p className="px-4 sm:px-5 py-3 border-t border-rule text-sm text-text-2">
          {waiting.length - shown.length} more waiting.{" "}
          <Link to="/reviews" className="text-brand-600 font-medium hover:text-brand-700">
            Open reviews
          </Link>
        </p>
      )}
    </Card>
  );
};

/* ---------- Reviews over time (single-series bar chart) ---------- */

export const ReviewsOverTime = ({ months }) => {
  const [hover, setHover] = useState(null);
  const max = Math.max(1, ...months.map((m) => m.count));
  const total = months.reduce((s, m) => s + m.count, 0);
  const H = 120;
  return (
    <Card title="Reviews by month" labelledBy="months-heading">
      <div className="px-4 sm:px-5 pb-4">
        {total === 0 ? (
          <p className="text-sm text-text-2 py-6">No reviews in the last 6 months yet.</p>
        ) : (
          <>
            <div className="relative" style={{ height: H + 24 }} aria-hidden="true">
              {/* baseline */}
              <div className="absolute left-0 right-0 border-t border-rule" style={{ top: H }} />
              <div className="absolute inset-x-0 top-0 flex items-end gap-2" style={{ height: H }}>
                {months.map((m, i) => {
                  const isLast = i === months.length - 1;
                  const h = m.count === 0 ? 0 : Math.max(4, Math.round((m.count / max) * (H - 18)));
                  return (
                    <div
                      key={m.key}
                      className="relative flex-1 h-full flex flex-col justify-end items-center"
                      onMouseEnter={() => setHover(i)}
                      onMouseLeave={() => setHover(null)}
                    >
                      {(hover === i || isLast || m.count === max) && m.count > 0 && (
                        <span className="text-xs font-plex-mono text-ink mb-1 tabular-nums">{m.count}</span>
                      )}
                      <div
                        className={`w-full max-w-[28px] rounded-t ${isLast ? "bg-brand-600" : "bg-ink"} ${
                          hover === i ? "opacity-80" : ""
                        }`}
                        style={{ height: h }}
                      />
                      {hover === i && (
                        <div className="absolute bottom-full mb-1 z-10 whitespace-nowrap bg-white border border-rule rounded-lg shadow-float px-2 py-1 text-xs text-ink">
                          {m.label}: {m.count} review{m.count === 1 ? "" : "s"}
                          {m.average != null ? `, ${m.average.toFixed(1)}★ avg` : ""}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="absolute inset-x-0 flex gap-2" style={{ top: H + 6 }}>
                {months.map((m) => (
                  <span key={m.key} className="flex-1 text-center text-xs text-text-3">
                    {m.label}
                  </span>
                ))}
              </div>
            </div>
            <table className="sr-only">
              <caption>Reviews by month</caption>
              <thead>
                <tr>
                  <th scope="col">Month</th>
                  <th scope="col">Reviews</th>
                  <th scope="col">Average rating</th>
                </tr>
              </thead>
              <tbody>
                {months.map((m) => (
                  <tr key={m.key}>
                    <th scope="row">{m.label}</th>
                    <td>{m.count}</td>
                    <td>{m.average != null ? m.average.toFixed(1) : "none"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </div>
    </Card>
  );
};

/* ---------- Rating breakdown ---------- */

export const RatingBreakdown = ({ distribution, total, lowRated, days }) => {
  if (!total) return null;
  const max = Math.max(1, ...distribution.map((d) => d.count));
  const barClass = (stars) => (stars >= 4 ? "bg-good" : stars === 3 ? "bg-waiting" : "bg-bad");
  return (
    <Card title="Rating breakdown" labelledBy="breakdown-heading">
      <ul className="px-4 sm:px-5 pb-4 space-y-2">
        {distribution.map((d) => {
          const pct = Math.round((d.count / total) * 100);
          return (
            <li key={d.stars} className="grid grid-cols-[32px_1fr_64px] items-center gap-3 text-sm">
              <span className="font-plex-mono text-ink">{d.stars}★</span>
              <div className="h-2 rounded-full bg-canvas overflow-hidden" aria-hidden="true">
                <div className={`h-full rounded-full ${barClass(d.stars)}`} style={{ width: `${(d.count / max) * 100}%` }} />
              </div>
              <span className="font-plex-mono text-right text-text-2 tabular-nums">
                {d.count}
                <span className="sr-only"> reviews,</span>
                <span className="text-text-3"> {pct}%</span>
              </span>
            </li>
          );
        })}
      </ul>
      {lowRated != null && (
        <p className="px-4 sm:px-5 py-3 border-t border-rule text-sm text-text-2">
          {lowRated === 0 ? (
            <>No reviews of 3★ or less in the last {days} days.</>
          ) : (
            <>
              <span className="font-plex-mono text-bad">{lowRated}</span> review{lowRated === 1 ? "" : "s"} of 3★ or less
              in the last {days} days.{" "}
              <Link to="/reviews" className="text-brand-600 font-medium hover:text-brand-700">
                Review them
              </Link>
            </>
          )}
        </p>
      )}
    </Card>
  );
};

/* ---------- By source ---------- */

export const BySource = ({ rows, days }) => {
  if (!rows || rows.length === 0) return null;
  return (
    <Card title="Where reviews come from" labelledBy="sources-heading">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-y border-rule text-xs uppercase tracking-wide text-text-3">
            <th scope="col" className="text-left font-medium px-4 sm:px-5 py-2">Site</th>
            <th scope="col" className="text-right font-medium px-2 py-2">Reviews</th>
            <th scope="col" className="text-right font-medium px-2 py-2">Avg</th>
            <th scope="col" className="text-right font-medium px-4 sm:px-5 py-2">
              <span className="hidden sm:inline">Last {days}d</span>
              <span className="sm:hidden">New</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-rule">
          {rows.map((r) => (
            <tr key={r.source} className="h-[52px]">
              <th scope="row" className="text-left font-medium text-ink px-4 sm:px-5">{r.source}</th>
              <td className="text-right font-plex-mono text-ink px-2 tabular-nums">{r.count}</td>
              <td className="text-right font-plex-mono text-ink px-2 tabular-nums">
                {r.average != null ? `${r.average.toFixed(1)}★` : "–"}
              </td>
              <td className="text-right font-plex-mono text-text-2 px-4 sm:px-5 tabular-nums">
                {r.inPeriod > 0 ? `+${r.inPeriod}` : "0"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
};

/* ---------- Review requests: funnel + review link ---------- */

export const RequestsCard = ({ funnel, loading, error, reviewLink, multiLocation, onAsk }) => {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(reviewLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };
  return (
    <Card
      title="Review requests"
      labelledBy="requests-heading"
      action={
        <Link
          to="/review-requests"
          className="text-sm font-medium text-brand-600 hover:text-brand-700 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
        >
          See all
        </Link>
      }
    >
      <div className="px-4 sm:px-5 pb-4">
        {loading ? (
          <div className="space-y-2" aria-hidden="true" data-testid="funnel-skeleton">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-4 bg-canvas rounded" />
            ))}
          </div>
        ) : error ? (
          <p className="text-sm text-bad" role="alert">
            {error}
          </p>
        ) : funnel ? (
          <>
            {multiLocation && <p className="text-xs text-text-3 mb-2">All your locations, all time</p>}
            <ul className="space-y-2">
              {funnel.map((step) => (
                <li key={step.label} className="grid grid-cols-[1fr_auto] gap-1 text-sm">
                  <span className="text-ink">{step.label}</span>
                  <span className="font-plex-mono text-ink tabular-nums">
                    {step.value}
                    {step.label !== "Sent" && <span className="text-text-3"> · {step.percent}%</span>}
                  </span>
                  <div className="col-span-2 h-2 rounded-full bg-canvas overflow-hidden" aria-hidden="true">
                    <div className="h-full rounded-full bg-ink" style={{ width: `${step.percent}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <div className="py-2">
            <p className="text-sm text-text-2">
              No requests sent yet. Customers who get a text or email are far more likely to leave a review.
            </p>
            {onAsk && (
              <button
                type="button"
                onClick={onAsk}
                className="mt-3 h-11 px-4 rounded-lg text-sm font-medium bg-white border border-rule-strong text-ink hover:bg-canvas transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
              >
                Send your first request
              </button>
            )}
          </div>
        )}

        {reviewLink && (
          <div className="mt-4 pt-4 border-t border-rule">
            <label htmlFor="dashboard-review-link" className="text-sm font-medium text-ink">
              Your Google review link
            </label>
            <p className="text-xs text-text-2 mt-0.5">Text it, put it on invoices, or print it as a QR code.</p>
            <div className="mt-2 flex gap-2">
              <input
                id="dashboard-review-link"
                readOnly
                value={reviewLink}
                className="flex-1 min-w-0 h-11 bg-white border border-rule-strong rounded-lg px-3 text-sm text-text-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
              />
              <button
                type="button"
                onClick={copy}
                className="h-11 px-3 rounded-lg text-sm font-medium bg-white border border-rule-strong text-ink hover:bg-canvas inline-flex items-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
              >
                {copied ? <Check size={18} {...ICON} /> : <Copy size={18} {...ICON} />}
                {copied ? "Copied" : "Copy"}
              </button>
              <a
                href={reviewLink}
                target="_blank"
                rel="noopener noreferrer"
                className="h-11 w-11 shrink-0 rounded-lg border border-rule-strong inline-flex items-center justify-center text-text-2 hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
                aria-label="Open review link in a new tab"
              >
                <ExternalLink size={18} {...ICON} />
              </a>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
};

/* ---------- Recent reviews (replied and waiting) ---------- */

export const RecentReviews = ({ reviews, onOpen, now }) => {
  if (!reviews || reviews.length === 0) return null;
  return (
    <Card
      title="Latest reviews"
      labelledBy="recent-heading"
      action={
        <Link
          to="/reviews"
          className="text-sm font-medium text-brand-600 hover:text-brand-700 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
        >
          See all
        </Link>
      }
    >
      <ul className="divide-y divide-rule border-t border-rule">
        {reviews.map((r) => (
          <ReviewRow key={r.id} review={r} onReply={onOpen} now={now} showStatus />
        ))}
      </ul>
    </Card>
  );
};

export const PeriodPicker = ({ value, onChange }) => (
  <div role="group" aria-label="Time period" className="inline-flex bg-white border border-rule-strong rounded-lg p-0.5">
    {[7, 30, 90].map((d) => (
      <button
        key={d}
        type="button"
        aria-pressed={value === d}
        onClick={() => onChange(d)}
        className={`h-10 px-3 rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 ${
          value === d ? "bg-brand-50 text-brand-600" : "text-text-2 hover:bg-canvas"
        }`}
      >
        {d} days
      </button>
    ))}
  </div>
);
