// ADDED (email unsubscribe): where a customer stops a business's emails.
// - /unsubscribe/:token: the private link in every email since V040. One button, and a way back.
// - /unsubscribe/:customerId and /unsubscribe?org=:id: links in emails sent before that. The customer confirms
//   with the address the email went to, so an id alone can't unsubscribe someone else.
// Nothing changes on page load (mail scanners open links); the customer presses the button.
// Styled per DESIGN.md ("warm and rounded").
import React, { useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { CARD, BTN_OUTLINE, BTN_PRIMARY } from "../components/dashboard/DashboardSections";
import { getEmailPreferences, resubscribe, unsubscribe, unsubscribeLegacy } from "../api/emailPreferencesApi";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2";
const ICON = { strokeWidth: 2, "aria-hidden": true };
const TOKEN = /^[A-Za-z0-9_-]{32,64}$/;
const DIGITS = /^\d+$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// CHANGED (fonts): app-wide Inter/Poppins instead of Nunito
const Shell = ({ children }) => (
  <main className="min-h-screen bg-canvas text-ink px-4 py-10 lg:py-16">
    <div className="max-w-[560px] mx-auto">{children}</div>
  </main>
);

const Heading = ({ id, children }) => (
  <h1 id={id} className="text-[24px] lg:text-[30px] font-extrabold tracking-[-0.01em] leading-tight">
    {children}
  </h1>
);

const AlertLine = ({ children, id }) => (
  <p id={id} role="alert" className="flex items-start gap-3 text-[15px] text-ink">
    <AlertCircle size={20} className="text-[#DC2626] shrink-0 mt-0.5" {...ICON} />
    <span>{children}</span>
  </p>
);

const Skeleton = () => (
  <section className={`${CARD} p-6`} aria-busy="true">
    <p role="status" className="sr-only">Loading…</p>
    <div className="motion-safe:animate-pulse space-y-4" aria-hidden="true">
      <div className="h-7 w-3/4 rounded-full bg-[#F3F1F8]" />
      <div className="h-12 w-40 rounded-full bg-[#F3F1F8]" />
    </div>
  </section>
);

function TokenView({ token }) {
  const [prefs, setPrefs] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getEmailPreferences(token)
      .then((data) => !cancelled && setPrefs(data))
      .catch((e) => !cancelled && setLoadError(e.message));
    return () => {
      cancelled = true;
    };
  }, [token]);

  const change = async (action) => {
    setBusy(true);
    setError("");
    try {
      setPrefs(await action(token));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  if (loadError) {
    return (
      <section className={`${CARD} p-6 space-y-3`} aria-labelledby="unsub-error">
        <Heading id="unsub-error">This link isn't working</Heading>
        <AlertLine>{loadError}</AlertLine>
      </section>
    );
  }
  if (!prefs) return <Skeleton />;

  const business = prefs.businessName || "this business";

  if (prefs.unsubscribed) {
    return (
      <section className={`${CARD} p-6 space-y-4`} aria-labelledby="unsub-done">
        <CheckCircle2 size={28} className="text-good" {...ICON} />
        <Heading id="unsub-done">You're unsubscribed</Heading>
        <p className="text-[15px] text-text-2">{business} won't email you anymore.</p>
        {error && <AlertLine>{error}</AlertLine>}
        <div className="border-t border-rule pt-4 space-y-3">
          <p className="text-[14px] text-text-2">Changed your mind?</p>
          <button type="button" onClick={() => change(resubscribe)} disabled={busy} className={`${BTN_OUTLINE} w-full sm:w-auto`}>
            {busy ? "Saving…" : "Resubscribe"}
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className={`${CARD} p-6 space-y-4`} aria-labelledby="unsub-ask">
      <Heading id="unsub-ask">Stop emails from {business}?</Heading>
      <p className="text-[15px] text-text-2">
        You'll stop getting review requests and follow-ups from {business} by email. Texts have their own opt-out:
        reply STOP to any text.
      </p>
      {error && <AlertLine>{error}</AlertLine>}
      <button type="button" onClick={() => change(unsubscribe)} disabled={busy} className={`${BTN_PRIMARY} w-full sm:w-auto`}>
        {busy ? "Unsubscribing…" : "Unsubscribe"}
      </button>
    </section>
  );
}

function LegacyView({ customerId, organizationId }) {
  const [email, setEmail] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [doneMessage, setDoneMessage] = useState("");

  if (doneMessage) {
    return (
      <section className={`${CARD} p-6 space-y-3`} aria-labelledby="legacy-done">
        <CheckCircle2 size={28} className="text-good" {...ICON} />
        <Heading id="legacy-done">Done</Heading>
        <p className="text-[15px] text-text-2">{doneMessage}</p>
      </section>
    );
  }

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (!EMAIL.test(email.trim())) {
      setFieldError("Enter the email address the message was sent to, like name@example.com.");
      return;
    }
    setFieldError("");
    setBusy(true);
    try {
      const data = await unsubscribeLegacy({ customerId, organizationId, email: email.trim() });
      setDoneMessage(data?.message || "If that address gets emails from this business, it won't anymore.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={`${CARD} p-6`} aria-labelledby="legacy-ask">
      <form onSubmit={submit} noValidate className="space-y-5">
        <div className="space-y-1">
          <Heading id="legacy-ask">Unsubscribe from these emails</Heading>
          <p className="text-[15px] text-text-2">Confirm the address the email was sent to.</p>
        </div>
        <div>
          <label htmlFor="unsub-email" className="block text-[15px] font-bold text-ink mb-2">
            Email address (required)
          </label>
          <input
            id="unsub-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (fieldError) setFieldError("");
            }}
            aria-invalid={Boolean(fieldError)}
            aria-describedby={fieldError ? "unsub-email-error" : undefined}
            className={`w-full h-11 rounded-full border-[1.5px] border-rule-strong bg-white px-4 text-[16px] text-ink ${FOCUS}`}
          />
          {fieldError && (
            <p id="unsub-email-error" role="alert" className="mt-2 flex items-center gap-2 text-[14px] text-ink">
              <AlertCircle size={18} className="text-[#DC2626]" {...ICON} />
              {fieldError}
            </p>
          )}
        </div>
        {error && <AlertLine>{error}</AlertLine>}
        <button type="submit" disabled={busy} className={`${BTN_PRIMARY} w-full sm:w-auto`}>
          {busy ? "Unsubscribing…" : "Unsubscribe"}
        </button>
      </form>
    </section>
  );
}

export default function UnsubscribePage() {
  const { token } = useParams();
  const [searchParams] = useSearchParams();
  const org = searchParams.get("org");

  let content;
  if (token && TOKEN.test(token)) {
    content = <TokenView token={token} />;
  } else if (token && DIGITS.test(token)) {
    content = <LegacyView customerId={Number(token)} />;
  } else if (!token && org && DIGITS.test(org)) {
    content = <LegacyView organizationId={Number(org)} />;
  } else {
    content = (
      <section className={`${CARD} p-6 space-y-3`} aria-labelledby="unsub-unknown">
        <Heading id="unsub-unknown">This link isn't working</Heading>
        <p className="text-[15px] text-text-2">
          To stop these emails, reply to the email and ask the business to stop emailing you.
        </p>
      </section>
    );
  }
  return <Shell>{content}</Shell>;
}
