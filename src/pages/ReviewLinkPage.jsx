// ADDED (review-request tracking): the page a customer opens from a review request, /r/:token.
// - /r/:token?to=google|facebook|yelp records the tap and opens that review site (the URL comes from the server).
// - /r/:token: rate the business (optional) and pick a review site, or write to the business privately.
// - /r/:token/feedback (mode="feedback"): private feedback form, once per link.
// Every customer sees every review option whatever their rating (Google's policy on review gating).
// Styled per DESIGN.md ("warm and rounded").
import React, { useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { AlertCircle, CheckCircle2, ExternalLink, MessageSquare, Star } from "lucide-react";
import { CARD, BTN_OUTLINE, BTN_PRIMARY } from "../components/dashboard/DashboardSections";
import { getReviewLink, recordClick, submitFeedback, submitRating } from "../api/reviewLinkApi";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2";
const ICON = { strokeWidth: 2, "aria-hidden": true };
const PLATFORMS = [
  { key: "google", label: "Google", flag: "googleAvailable" },
  { key: "facebook", label: "Facebook", flag: "facebookAvailable" },
  { key: "yelp", label: "Yelp", flag: "yelpAvailable" },
];
const STAR_ON = "#F59E0B";
const STAR_OFF = "#DCD8E6";

// Leaving the page goes through here so tests can watch it (jsdom can't navigate)
export const browser = {
  go: (url) => window.location.assign(url),
  replace: (url) => window.location.replace(url),
};

// CHANGED (fonts): app-wide Inter/Poppins instead of Nunito
const Shell = ({ children }) => (
  <main className="min-h-screen bg-canvas text-ink px-4 py-10 lg:py-16">
    <div className="max-w-[560px] mx-auto space-y-4">{children}</div>
  </main>
);

const AlertLine = ({ children }) => (
  <p role="alert" className="flex items-start gap-3 text-[15px] text-ink">
    <AlertCircle size={20} className="text-[#DC2626] shrink-0 mt-0.5" {...ICON} />
    <span>{children}</span>
  </p>
);

const Skeleton = ({ label }) => (
  <section className={`${CARD} p-6`} aria-busy="true">
    <p role="status" className="sr-only">{label}</p>
    <div className="motion-safe:animate-pulse space-y-4" aria-hidden="true">
      <div className="h-7 w-3/4 rounded-full bg-[#F3F1F8]" />
      <div className="h-5 w-1/2 rounded-full bg-[#F3F1F8]" />
      <div className="h-12 w-full rounded-full bg-[#F3F1F8]" />
    </div>
  </section>
);

const StarIcon = ({ on, size = 32 }) => (
  <Star size={size} {...ICON} color={on ? STAR_ON : STAR_OFF} fill={on ? STAR_ON : "none"} />
);

/** Quick rating on the main page: each star is a button that saves the rating straight away. */
const QuickRating = ({ businessName, value, onRate, busy }) => (
  <div role="group" aria-label={`Rate ${businessName}`} className="flex gap-1">
    {[1, 2, 3, 4, 5].map((n) => (
      <button
        key={n}
        type="button"
        onClick={() => onRate(n)}
        disabled={busy}
        aria-pressed={value === n}
        aria-label={`${n} out of 5 stars`}
        className={`h-12 w-12 rounded-full inline-flex items-center justify-center transition-colors ${FOCUS}`}
      >
        <StarIcon on={value >= n} />
      </button>
    ))}
  </div>
);

/** Rating field in the feedback form: native radios (arrow keys work), drawn as stars. */
const RatingField = ({ value, onChange, errorId }) => (
  <fieldset aria-describedby={errorId}>
    <legend className="text-[15px] font-bold text-ink mb-2">Your rating (required)</legend>
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <label key={n} className="relative h-12 w-12 inline-flex items-center justify-center cursor-pointer">
          <input
            type="radio"
            name="rating"
            value={n}
            checked={value === n}
            onChange={() => onChange(n)}
            className="peer sr-only"
            aria-label={`${n} out of 5 stars`}
          />
          <span className="absolute inset-0 rounded-full peer-focus-visible:ring-2 peer-focus-visible:ring-brand-600 peer-focus-visible:ring-offset-2" />
          <StarIcon on={value >= n} />
        </label>
      ))}
    </div>
  </fieldset>
);

const ReviewSites = ({ link, token, opening, onOpen }) => {
  const available = PLATFORMS.filter((p) => link[p.flag]);
  return (
    <section className={`${CARD} p-6 space-y-4`} aria-labelledby="share-heading">
      <h2 id="share-heading" className="text-[19px] lg:text-[21px] font-extrabold">
        Share your experience
      </h2>
      {available.length > 0 ? (
        <>
          <p className="text-[15px] text-text-2">
            A review helps neighbors find {link.businessName}. It takes about a minute.
          </p>
          <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3">
            {available.map((p, i) => (
              <button
                key={p.key}
                type="button"
                onClick={() => onOpen(p)}
                disabled={Boolean(opening)}
                className={`${i === 0 ? BTN_PRIMARY : BTN_OUTLINE} w-full sm:w-auto`}
              >
                <ExternalLink size={18} {...ICON} />
                {opening === p.key ? `Opening ${p.label}…` : `Review on ${p.label}`}
              </button>
            ))}
          </div>
        </>
      ) : (
        <p className="text-[15px] text-text-2">
          {link.businessName} hasn't set up a review site yet. You can still tell them how it went below.
        </p>
      )}
      <div className="border-t border-rule pt-4">
        <Link to={`/r/${encodeURIComponent(token)}/feedback`} className={`${BTN_OUTLINE} w-full sm:w-auto`}>
          <MessageSquare size={18} {...ICON} />
          Tell {link.businessName} privately
        </Link>
      </div>
    </section>
  );
};

function MainView({ token, link, initialError }) {
  const [rating, setRating] = useState(null);
  const [ratingBusy, setRatingBusy] = useState(false);
  const [error, setError] = useState(initialError || "");
  const [opening, setOpening] = useState(null);

  const rate = async (n) => {
    setRatingBusy(true);
    setError("");
    try {
      await submitRating(token, n);
      setRating(n);
    } catch (e) {
      setError(e.message);
    } finally {
      setRatingBusy(false);
    }
  };

  const open = async (platform) => {
    setOpening(platform.key);
    setError("");
    try {
      const url = await recordClick(token, platform.key);
      if (url) {
        browser.go(url);
        return;
      }
      setError(`We couldn't open ${platform.label}. Please try again.`);
    } catch (e) {
      setError(e.message);
    }
    setOpening(null);
  };

  const greeting = link.customerFirstName
    ? `Hi ${link.customerFirstName}, how did ${link.businessName} do?`
    : `How did ${link.businessName} do?`;

  return (
    <>
      <section className={`${CARD} p-6 space-y-4`} aria-labelledby="rate-heading">
        <h1 id="rate-heading" className="text-[24px] lg:text-[30px] font-extrabold tracking-[-0.01em] leading-tight">
          {greeting}
        </h1>
        <QuickRating businessName={link.businessName} value={rating} onRate={rate} busy={ratingBusy} />
        <p className="text-[14px] text-text-2" aria-live="polite">
          {rating
            ? `Thanks for the ${rating}-star rating. It went to ${link.businessName} only.`
            : `Tap a star. Your rating goes to ${link.businessName} only.`}
        </p>
        {error && <AlertLine>{error}</AlertLine>}
      </section>
      <ReviewSites link={link} token={token} opening={opening} onOpen={open} />
    </>
  );
}

function FeedbackView({ token, link }) {
  const [rating, setRating] = useState(null);
  const [comment, setComment] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(Boolean(link.feedbackSubmitted));

  if (done) {
    return (
      <section className={`${CARD} p-6 space-y-3`} aria-labelledby="done-heading">
        <CheckCircle2 size={28} className="text-good" {...ICON} />
        <h1 id="done-heading" className="text-[24px] lg:text-[30px] font-extrabold tracking-[-0.01em]">
          Thanks{link.customerFirstName ? `, ${link.customerFirstName}` : ""}
        </h1>
        <p className="text-[15px] text-text-2">
          Your feedback went to {link.businessName}. They read every message.
        </p>
      </section>
    );
  }

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (!rating) {
      setFieldError("rating");
      return;
    }
    if (!comment.trim()) {
      setFieldError("comment");
      return;
    }
    setFieldError("");
    setBusy(true);
    try {
      await submitFeedback(token, rating, comment.trim());
      setDone(true);
    } catch (err) {
      if (err.status === 409) {
        setDone(true);
      } else {
        setError(err.message);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={`${CARD} p-6`} aria-labelledby="feedback-heading">
      <form onSubmit={submit} noValidate className="space-y-5">
        <div className="space-y-1">
          <h1 id="feedback-heading" className="text-[24px] lg:text-[30px] font-extrabold tracking-[-0.01em] leading-tight">
            Tell {link.businessName} how it went
          </h1>
          <p className="text-[15px] text-text-2">This goes to {link.businessName} only. It isn't posted anywhere.</p>
        </div>

        <div>
          <RatingField
            value={rating}
            onChange={(n) => {
              setRating(n);
              if (fieldError === "rating") setFieldError("");
            }}
            errorId={fieldError === "rating" ? "rating-error" : undefined}
          />
          {fieldError === "rating" && (
            <p id="rating-error" role="alert" className="mt-2 flex items-center gap-2 text-[14px] text-ink">
              <AlertCircle size={18} className="text-[#DC2626]" {...ICON} />
              Pick a star rating.
            </p>
          )}
        </div>

        <div>
          <label htmlFor="feedback-comment" className="block text-[15px] font-bold text-ink mb-2">
            What should they know? (required)
          </label>
          <textarea
            id="feedback-comment"
            value={comment}
            onChange={(e) => {
              setComment(e.target.value);
              if (fieldError === "comment") setFieldError("");
            }}
            rows={5}
            maxLength={5000}
            aria-invalid={fieldError === "comment"}
            aria-describedby={fieldError === "comment" ? "comment-error" : "comment-help"}
            className={`w-full rounded-[12px] border-[1.5px] border-rule-strong bg-white px-4 py-3 text-[16px] text-ink ${FOCUS}`}
          />
          {fieldError === "comment" ? (
            <p id="comment-error" role="alert" className="mt-2 flex items-center gap-2 text-[14px] text-ink">
              <AlertCircle size={18} className="text-[#DC2626]" {...ICON} />
              Write a few words about your experience.
            </p>
          ) : (
            <p id="comment-help" className="mt-2 text-[14px] text-text-2">
              What went well, or what they could do better.
            </p>
          )}
        </div>

        {error && <AlertLine>{error}</AlertLine>}

        <div className="flex flex-col sm:flex-row gap-3">
          <button type="submit" disabled={busy} className={`${BTN_PRIMARY} w-full sm:w-auto`}>
            {busy ? "Sending…" : "Send feedback"}
          </button>
          <Link to={`/r/${encodeURIComponent(token)}`} className={`${BTN_OUTLINE} w-full sm:w-auto`}>
            Back
          </Link>
        </div>
      </form>
    </section>
  );
}

export default function ReviewLinkPage({ mode }) {
  const { token } = useParams();
  const [searchParams] = useSearchParams();
  const to = mode === "feedback" ? null : searchParams.get("to");
  const [link, setLink] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [redirectError, setRedirectError] = useState("");
  const [redirecting, setRedirecting] = useState(Boolean(to));
  const clickRecorded = useRef(false);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const data = await getReviewLink(token);
        if (!cancelled) setLink(data);
      } catch (e) {
        if (!cancelled) setLoadError(e.message);
      }
    };

    const run = async () => {
      if (to) {
        // Straight to a review site: record the tap, then leave
        try {
          const url = await recordClick(token, to);
          if (url) {
            if (!cancelled) browser.replace(url);
            return;
          }
        } catch (e) {
          // Shown on the page below; if the link itself is bad, loading shows that instead
          if (!cancelled) setRedirectError(e.message);
        }
        if (!cancelled) setRedirecting(false);
        await load();
        return;
      }
      await load();
      // Opening the page counts as a tap on the link (stops follow-up messages)
      if (mode !== "feedback" && !clickRecorded.current) {
        clickRecorded.current = true;
        recordClick(token).catch(() => {});
      }
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [token, to, mode]);

  if (redirecting) {
    const site = (PLATFORMS.find((p) => p.key === to) || {}).label || "the review site";
    return (
      <Shell>
        <Skeleton label={`Opening ${site}…`} />
      </Shell>
    );
  }

  if (loadError) {
    return (
      <Shell>
        <section className={`${CARD} p-6 space-y-3`} aria-labelledby="error-heading">
          <h1 id="error-heading" className="text-[24px] font-extrabold">
            This link isn't working
          </h1>
          <AlertLine>{loadError}</AlertLine>
        </section>
      </Shell>
    );
  }

  if (!link) {
    return (
      <Shell>
        <Skeleton label="Loading…" />
      </Shell>
    );
  }

  return (
    <Shell>
      {mode === "feedback" ? (
        <FeedbackView token={token} link={link} />
      ) : (
        <MainView token={token} link={link} initialError={redirectError} />
      )}
      <p className="text-center text-[13px] text-text-3">Sent for {link.businessName} by Reputul</p>
    </Shell>
  );
}
