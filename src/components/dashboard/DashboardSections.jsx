// ADDED (dashboard redesign): the sections of the dashboard.
// CHANGED (dashboard friendly style): restyled to option A from the design canvas ("warm and rounded"): Nunito,
// white rounded cards on a soft canvas, amber stars, outlined secondary buttons. Color only ever sits on small
// solid marks (stars, dots, bars, icons, the one primary button), never as a pale tint behind same-color text.
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, Check, CheckCircle2, Circle, Copy, ExternalLink } from "lucide-react";
import ReviewerAvatar from "../ReviewerAvatar";
import { changeSentence, durationLabel, friendlyAge, isPublicReview, isReplied, sourceLabel } from "./dashboardStats";

const ICON = { strokeWidth: 2, "aria-hidden": true };
const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2";
export const CARD = "bg-white rounded-[20px] shadow-[0_1px_2px_rgba(31,27,46,0.06)]";
export const BTN_PRIMARY = `h-12 px-6 rounded-full bg-brand-600 hover:bg-brand-700 text-white font-extrabold text-[15px] inline-flex items-center justify-center gap-2 transition-colors ${FOCUS}`;
export const BTN_OUTLINE = `h-11 px-5 rounded-full bg-white border-[1.5px] border-rule-strong hover:border-text-3 text-ink font-extrabold text-[15px] inline-flex items-center justify-center gap-2 transition-colors ${FOCUS}`;
const LINK = `font-bold text-[15px] text-brand-600 hover:text-brand-700 rounded ${FOCUS}`;

export const Card = ({ title, action, children, className = "", labelledBy, padded = true }) => (
  <section aria-labelledby={labelledBy} className={`${CARD} ${padded ? "p-5 sm:p-6" : "py-2"} ${className}`}>
    {title && (
      <div className={`flex items-center justify-between gap-4 ${padded ? "mb-5" : "px-5 sm:px-6 pt-4 pb-2"}`}>
        <h2 id={labelledBy} className="text-[19px] sm:text-[21px] font-extrabold text-ink">
          {title}
        </h2>
        {action}
      </div>
    )}
    {children}
  </section>
);

/** Amber stars with a text alternative. */
export const Stars = ({ value, className = "" }) => {
  const filled = Math.max(0, Math.min(5, Math.round(Number(value) || 0)));
  return (
    <span className={`tracking-[2px] ${className}`} role="img" aria-label={`${filled} out of 5 stars`}>
      <span className="text-[#F59E0B]">{"★".repeat(filled)}</span>
      <span className="text-[#E5E1EE]">{"★".repeat(5 - filled)}</span>
    </span>
  );
};

const toneClass = { good: "text-good font-bold", bad: "text-bad font-bold", neutral: "text-text-2" };

/* ---------- Stat tiles ---------- */

export const StatTile = ({ label, value, extra, change, note, testId, className = "" }) => (
  <div className={`${CARD} px-6 py-[22px] ${className}`} data-testid={testId}>
    <p className="text-[15px] font-bold text-text-2">{label}</p>
    <div className="flex items-baseline gap-2.5 mt-1.5 flex-wrap">
      <span className="text-[36px] lg:text-[44px] leading-none font-extrabold text-ink tabular-nums">{value}</span>
      {extra}
    </div>
    {change && <p className={`mt-2 text-sm ${toneClass[change.tone]}`}>{change.text}</p>}
    {note && <p className="mt-1 text-sm text-text-2">{note}</p>}
  </div>
);

export const StatTilesSkeleton = () => (
  <div className="grid grid-cols-2 lg:grid-cols-3 gap-4" aria-hidden="true" data-testid="stats-skeleton">
    {[0, 1, 2].map((i) => (
      <div key={i} className={`${CARD} p-6 ${i === 2 ? "hidden lg:block" : ""}`}>
        <div className="h-4 w-28 bg-canvas rounded-full" />
        <div className="h-10 w-20 bg-canvas rounded-xl mt-3" />
        <div className="h-3 w-36 bg-canvas rounded-full mt-3" />
      </div>
    ))}
  </div>
);

/** Rating, new reviews, reply rate. Hidden until there's data. */
export const StatTiles = ({ stats, days }) => {
  const tiles = [];
  if (stats.averageRating != null) {
    tiles.push(
      <StatTile
        key="rating"
        testId="tile-rating"
        label="Average rating"
        value={stats.averageRating.toFixed(1)}
        extra={<Stars value={stats.averageRating} className="text-[22px]" />}
        change={changeSentence(stats.periodAverage, stats.previousAverage, { days, decimals: 1 })}
      />
    );
  }
  if (stats.totalReviews > 0) {
    const change = changeSentence(stats.periodCount, stats.previousCount, { days });
    tiles.push(
      <StatTile
        key="new"
        testId="tile-new"
        label={`New reviews, last ${days} days`}
        value={stats.periodCount}
        note={`${change ? `${change.text} · ` : ""}${stats.totalReviews} in total`}
      />
    );
  }
  if (stats.responseRate != null) {
    const time = durationLabel(stats.replyTimeHours);
    tiles.push(
      <StatTile
        key="reply"
        testId="tile-reply"
        label="Reviews you replied to"
        value={`${stats.responseRate}%`}
        note={time ? `You usually reply within ${time}` : "Of reviews on Google and Facebook"}
      />
    );
  }
  if (tiles.length === 0) return null;
  // 2 tiles on phones, 3 from lg
  if (tiles.length === 3) tiles[2] = React.cloneElement(tiles[2], { className: "hidden lg:block" });
  return <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">{tiles}</div>;
};

/* ---------- Setup checklist (new accounts) ---------- */

export const SetupChecklist = ({ steps }) => {
  const done = steps.filter((s) => s.done).length;
  const current = steps.find((s) => !s.done);
  const pct = Math.round((done / steps.length) * 100);
  return (
    <Card title="Let's get you set up" labelledBy="setup-heading">
      <p className="text-base text-text-2 -mt-3">
        About 10 minutes. {done} of {steps.length} done.
      </p>
      <div
        className="mt-3 h-3 rounded-full bg-[#F3F1F8] overflow-hidden"
        role="progressbar"
        aria-label="Setup progress"
        aria-valuemin={0}
        aria-valuemax={steps.length}
        aria-valuenow={done}
      >
        <div className="h-full bg-brand-600 rounded-full" style={{ width: `${pct}%` }} />
      </div>
      <ol className="mt-4 divide-y divide-rule">
        {steps.map((step) => {
          const isCurrent = current && step.key === current.key;
          return (
            <li key={step.key} className="flex flex-wrap sm:flex-nowrap items-center gap-3 py-4 min-h-[64px]">
              {step.done ? (
                <CheckCircle2 size={26} className="text-good shrink-0" {...ICON} />
              ) : (
                <Circle size={26} className="text-rule-strong shrink-0" {...ICON} />
              )}
              <div className="flex-1 min-w-0">
                <p className={`text-base font-bold ${step.done ? "text-text-2 line-through" : "text-ink"}`}>
                  {step.label}
                  <span className="sr-only">{step.done ? " (done)" : " (to do)"}</span>
                </p>
                {!step.done && step.help && <p className="text-sm text-text-2 mt-0.5">{step.help}</p>}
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

const AVATAR = "w-11 h-11 rounded-full bg-white border-[1.5px] border-rule-strong flex items-center justify-center shrink-0";

export const ReviewRow = ({ review, onReply, now, showStatus = false }) => {
  const replied = isReplied(review);
  const canReply = isPublicReview(review); // hand-added reviews and private feedback have no public reply
  const name = review.customerName || "Anonymous";
  return (
    <li className="flex flex-wrap sm:flex-nowrap items-center gap-x-4 gap-y-3 px-5 sm:px-6 py-4 border-t border-rule">
      <ReviewerAvatar review={review} className={AVATAR} textClassName="font-extrabold text-ink text-[15px]" />
      <div className="flex-1 min-w-0">
        <p className="text-base">
          <span className="font-extrabold text-ink">{name}</span>{" "}
          <Stars value={review.rating} className="text-[15px] ml-1" />
          <span className="block sm:inline text-sm text-text-2">
            <span className="hidden sm:inline"> · </span>
            {sourceLabel(review.source)} · {friendlyAge(review.createdAt, now)}
          </span>
        </p>
        {review.comment ? (
          <p className="text-[15px] text-text-2 truncate mt-1">{review.comment}</p>
        ) : (
          <p className="text-[15px] text-text-2 italic mt-1">No written review</p>
        )}
      </div>
      <div className="w-full sm:w-auto flex items-center gap-3 sm:justify-end">
        {showStatus && canReply && (
          <span className="inline-flex items-center gap-2 text-sm font-bold text-text-2 mr-1">
            <span className={`w-2 h-2 rounded-full ${replied ? "bg-good" : "bg-[#F59E0B]"}`} aria-hidden="true" />
            {replied ? "Replied" : "Waiting"}
          </span>
        )}
        {replied || !canReply ? (
          <button
            type="button"
            onClick={() => onReply(review)}
            className={`h-11 px-4 rounded-full text-[15px] font-bold text-text-2 hover:text-ink transition-colors ${FOCUS}`}
            aria-label={`View review from ${name}`}
          >
            View
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onReply(review)}
            className={`${BTN_OUTLINE} w-full sm:w-auto`}
            aria-label={`Reply to ${name}`}
          >
            Reply
          </button>
        )}
      </div>
    </li>
  );
};

export const ReviewRowsSkeleton = ({ rows = 3 }) => (
  <ul aria-hidden="true" data-testid="rows-skeleton">
    {Array.from({ length: rows }).map((_, i) => (
      <li key={i} className="flex items-center gap-4 px-5 sm:px-6 py-4 border-t border-rule">
        <div className="w-11 h-11 rounded-full bg-canvas" />
        <div className="flex-1 space-y-2">
          <div className="h-3 w-48 bg-canvas rounded-full" />
          <div className="h-3 w-full bg-canvas rounded-full" />
        </div>
      </li>
    ))}
  </ul>
);

const MAX_WAITING = 5;

export const WaitingOnYou = ({ waiting, lastReplied, onReply, onAsk, now }) => {
  if (waiting.length === 0) {
    return (
      <section aria-labelledby="caught-up-heading" className={`${CARD} p-6 flex flex-col sm:flex-row sm:items-center gap-4`}>
        <CheckCircle2 size={32} className="text-good shrink-0" {...ICON} />
        <div className="flex-1">
          <h2 id="caught-up-heading" className="text-[21px] font-extrabold text-ink">
            You're all caught up
          </h2>
          <p className="text-base text-text-2">
            Every review has a reply.
            {lastReplied ? ` The last one was ${friendlyAge(lastReplied, now)}.` : ""}
          </p>
        </div>
        {onAsk && (
          <button type="button" onClick={onAsk} className={BTN_OUTLINE}>
            Ask for a review
          </button>
        )}
      </section>
    );
  }
  const shown = waiting.slice(0, MAX_WAITING);
  return (
    <Card
      padded={false}
      labelledBy="waiting-heading"
      title={
        <>
          Waiting on you <span className="text-text-3 font-bold whitespace-nowrap">· {waiting.length}</span>
        </>
      }
      action={
        <Link to="/reviews" className={`${LINK} whitespace-nowrap`}>
          See all
        </Link>
      }
    >
      <ul>
        {shown.map((r) => (
          <ReviewRow key={r.id} review={r} onReply={onReply} now={now} />
        ))}
      </ul>
      {waiting.length > shown.length && (
        <p className="px-5 sm:px-6 py-4 border-t border-rule text-[15px] text-text-2">
          {waiting.length - shown.length} more waiting.{" "}
          <Link to="/reviews" className={LINK}>
            Open reviews
          </Link>
        </p>
      )}
    </Card>
  );
};

/* ---------- Reviews by month (single-series bars) ---------- */

export const ReviewsOverTime = ({ months }) => {
  const [hover, setHover] = useState(null);
  const max = Math.max(1, ...months.map((m) => m.count));
  const total = months.reduce((s, m) => s + m.count, 0);
  const H = 150;
  return (
    <Card title="Reviews by month" labelledBy="months-heading">
      {total === 0 ? (
        <p className="text-base text-text-2 py-6">No reviews in the last 6 months yet.</p>
      ) : (
        <>
          <div aria-hidden="true">
            <div className="flex items-end gap-3.5 border-b-2 border-rule" style={{ height: H + 20 }}>
              {months.map((m, i) => {
                const isLast = i === months.length - 1;
                const h = m.count === 0 ? 0 : Math.max(6, Math.round((m.count / max) * H));
                return (
                  <div
                    key={m.key}
                    className="relative flex-1 h-full flex flex-col justify-end items-center gap-1.5"
                    onMouseEnter={() => setHover(i)}
                    onMouseLeave={() => setHover(null)}
                  >
                    {m.count > 0 && <span className="text-[13px] font-bold text-text-2 tabular-nums">{m.count}</span>}
                    <div
                      className={`w-full max-w-[44px] rounded-t-xl rounded-b ${isLast ? "bg-brand-600" : "bg-[#DDD3FB]"}`}
                      style={{ height: h }}
                    />
                    {hover === i && (
                      <div className="absolute bottom-full mb-1 z-10 whitespace-nowrap bg-ink text-white rounded-xl px-3 py-1.5 text-[13px] font-bold">
                        {m.label}: {m.count} review{m.count === 1 ? "" : "s"}
                        {m.average != null ? `, ${m.average.toFixed(1)} stars` : ""}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="flex gap-3.5 mt-2">
              {months.map((m) => (
                <span key={m.key} className="flex-1 text-center text-[13px] font-semibold text-text-2">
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
    </Card>
  );
};

/* ---------- How people rate you ---------- */

export const RatingBreakdown = ({ distribution, total, lowRated, days }) => {
  if (!total) return null;
  const max = Math.max(1, ...distribution.map((d) => d.count));
  const barColor = (stars) => (stars >= 4 ? "bg-[#34D399]" : stars === 3 ? "bg-[#FBBF24]" : "bg-[#F87171]");
  return (
    <Card title="How people rate you" labelledBy="breakdown-heading">
      <ul className="space-y-3">
        {distribution.map((d) => {
          const pct = Math.round((d.count / total) * 100);
          return (
            <li key={d.stars} className="grid grid-cols-[44px_1fr_76px] items-center gap-3 text-[15px]">
              <span className="font-extrabold text-ink">
                {d.stars} <span className="text-[#F59E0B]" aria-hidden="true">★</span>
                <span className="sr-only"> stars</span>
              </span>
              <div className="h-3 rounded-full bg-[#F3F1F8] overflow-hidden" aria-hidden="true">
                <div className={`h-full rounded-full ${barColor(d.stars)}`} style={{ width: `${(d.count / max) * 100}%` }} />
              </div>
              <span className="text-right text-text-2 font-semibold tabular-nums">
                {d.count}
                <span className="sr-only"> reviews,</span> · {pct}%
              </span>
            </li>
          );
        })}
      </ul>
      {lowRated != null && (
        <div className="mt-5 pt-4 border-t border-rule flex flex-wrap items-center gap-2.5 text-[15px] text-ink">
          {lowRated === 0 ? (
            <>
              <CheckCircle2 size={20} className="text-good shrink-0" {...ICON} />
              <span className="flex-1">No reviews of 3 stars or less in the last {days} days</span>
            </>
          ) : (
            <>
              <AlertCircle size={20} className="text-[#DC2626] shrink-0" {...ICON} />
              <span className="flex-1">
                {lowRated} review{lowRated === 1 ? "" : "s"} of 3 stars or less in the last {days} days
              </span>
              <Link to="/reviews" className={LINK}>
                Take a look
              </Link>
            </>
          )}
        </div>
      )}
    </Card>
  );
};

/* ---------- Where reviews come from ---------- */

export const BySource = ({ rows, days }) => {
  if (!rows || rows.length === 0) return null;
  const th = "text-[13px] font-bold text-text-2 py-3";
  return (
    <Card title="Where reviews come from" labelledBy="sources-heading">
      <table className="w-full text-[15px]">
        <thead>
          <tr className="border-b border-rule">
            <th scope="col" className={`${th} text-left pr-2`}>Site</th>
            <th scope="col" className={`${th} text-right px-2`}>Reviews</th>
            <th scope="col" className={`${th} text-right px-2`}>Rating</th>
            <th scope="col" className={`${th} text-right pl-2`}>Last {days} days</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-rule">
          {rows.map((r) => (
            <tr key={r.source}>
              <th scope="row" className="text-left font-bold text-ink py-3.5 pr-2">{r.source}</th>
              <td className="text-right text-ink px-2 tabular-nums">{r.count}</td>
              <td className="text-right text-ink px-2 tabular-nums whitespace-nowrap">
                {r.average != null ? (
                  <>
                    {r.average.toFixed(1)} <span className="text-[#F59E0B]" aria-hidden="true">★</span>
                  </>
                ) : (
                  "–"
                )}
              </td>
              <td className={`text-right pl-2 tabular-nums font-bold ${r.inPeriod > 0 ? "text-good" : "text-text-2"}`}>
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
  const sent = funnel?.[0]?.value || 0;
  const reviewed = funnel?.[3]?.value || 0;
  const oneIn = reviewed > 0 ? Math.max(1, Math.round(sent / reviewed)) : null;
  return (
    <Card
      title="Review requests"
      labelledBy="requests-heading"
      action={
        <Link to="/review-requests" className={LINK}>
          See all
        </Link>
      }
    >
      {loading ? (
        <div className="space-y-4" aria-hidden="true" data-testid="funnel-skeleton">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-3 bg-canvas rounded-full" />
          ))}
        </div>
      ) : error ? (
        <p className="flex items-center gap-2.5 text-[15px] text-ink" role="alert">
          <AlertCircle size={20} className="text-[#DC2626] shrink-0" {...ICON} />
          {error}
        </p>
      ) : funnel ? (
        <>
          {multiLocation && <p className="text-sm text-text-2 -mt-3 mb-4">All your locations, all time</p>}
          <ul className="space-y-3.5">
            {funnel.map((step) => (
              <li key={step.label}>
                <div className="flex justify-between text-[15px] mb-1.5">
                  <span className="font-bold text-ink">{step.label}</span>
                  <span className="font-bold text-text-2 tabular-nums">
                    {step.value}
                    {step.label !== "Sent" && ` · ${step.percent}%`}
                  </span>
                </div>
                <div className="h-3 rounded-full bg-[#F3F1F8] overflow-hidden" aria-hidden="true">
                  <div className="h-full rounded-full bg-[#8B5CF6]" style={{ width: `${step.percent}%` }} />
                </div>
              </li>
            ))}
          </ul>
          {oneIn && (
            <p className="mt-4 text-[15px] text-text-2">
              1 in {oneIn} customers you ask leaves a review.
            </p>
          )}
        </>
      ) : (
        <div>
          <p className="text-base text-text-2">
            No requests sent yet. Customers who get a text or email are far more likely to leave a review.
          </p>
          {onAsk && (
            <button type="button" onClick={onAsk} className={`${BTN_OUTLINE} mt-4`}>
              Send your first request
            </button>
          )}
        </div>
      )}

      {reviewLink && (
        <div className="mt-5 pt-5 border-t border-rule">
          <label htmlFor="dashboard-review-link" className="text-[15px] font-bold text-ink">
            Your Google review link
          </label>
          <p className="text-sm text-text-2 mt-0.5">Text it, put it on invoices, or print it as a QR code.</p>
          <div className="mt-3 flex gap-2">
            <input
              id="dashboard-review-link"
              readOnly
              value={reviewLink}
              className={`flex-1 min-w-0 h-11 bg-white border-[1.5px] border-rule-strong rounded-full px-4 text-sm text-text-2 ${FOCUS}`}
            />
            <button type="button" onClick={copy} className={`${BTN_OUTLINE} px-4`}>
              {copied ? <Check size={18} {...ICON} /> : <Copy size={18} {...ICON} />}
              {copied ? "Copied" : "Copy"}
            </button>
            <a
              href={reviewLink}
              target="_blank"
              rel="noopener noreferrer"
              className={`h-11 w-11 shrink-0 rounded-full border-[1.5px] border-rule-strong inline-flex items-center justify-center text-text-2 hover:text-ink ${FOCUS}`}
              aria-label="Open review link in a new tab"
            >
              <ExternalLink size={18} {...ICON} />
            </a>
          </div>
        </div>
      )}
    </Card>
  );
};

/* ---------- Latest reviews (replied and waiting) ---------- */

export const RecentReviews = ({ reviews, onOpen, now }) => {
  if (!reviews || reviews.length === 0) return null;
  return (
    <Card
      padded={false}
      title="Latest reviews"
      labelledBy="recent-heading"
      action={
        <Link to="/reviews" className={LINK}>
          See all
        </Link>
      }
    >
      <ul>
        {reviews.map((r) => (
          <ReviewRow key={r.id} review={r} onReply={onOpen} now={now} showStatus />
        ))}
      </ul>
    </Card>
  );
};

export const PeriodPicker = ({ value, onChange }) => (
  <div role="group" aria-label="Time period" className="inline-flex bg-white rounded-full p-1 shadow-[0_1px_2px_rgba(31,27,46,0.06)]">
    {[7, 30, 90].map((d) => (
      <button
        key={d}
        type="button"
        aria-pressed={value === d}
        onClick={() => onChange(d)}
        className={`h-10 px-4 rounded-full text-sm font-bold transition-colors ${FOCUS} ${
          value === d ? "bg-ink text-white" : "text-text-2 hover:text-ink"
        }`}
      >
        {d} days
      </button>
    ))}
  </div>
);
