// SmsSignupPage.jsx - Customer-facing SMS opt-in page: /sms-signup/{businessId} (or ?business={id})
// CHANGED (texting policy): always names a real business, and shows no form without one. It used to fall back to a made-up
// "ABC Roofing", and sent to an address that needs a login.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { buildUrl } from "../config/api";

const CARD = "bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-8";
const INPUT =
  "w-full min-h-[44px] px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#7d2ae8]";
const BUTTON =
  "w-full min-h-[44px] bg-[#7d2ae8] text-white px-6 py-3 rounded-lg font-semibold hover:bg-[#6b1fd1] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#7d2ae8] disabled:bg-slate-400 disabled:cursor-not-allowed";
const LINK = "text-[#7d2ae8] font-medium underline";

/** "(303) 555-0100" and "+1 303-555-0100" become "+13035550100"; null when it isn't a 10-digit US number. */
const usNumber = (typed) => {
  const digits = typed.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
  return digits.length === 10 ? `+1${digits}` : null;
};

const Shell = ({ children }) => (
  <main className="min-h-screen bg-slate-50 px-4 py-10">
    <div className="max-w-xl mx-auto">{children}</div>
  </main>
);

const SmsSignupPage = () => {
  const params = useParams();
  const [searchParams] = useSearchParams();
  const linked = params.businessId || searchParams.get("business") || "";
  const businessId = /^[1-9]\d{0,17}$/.test(linked) ? linked : null;

  const [business, setBusiness] = useState(null);
  const [state, setState] = useState(businessId ? "loading" : "missing"); // loading | ready | missing | failed | sent
  const [form, setForm] = useState({ name: "", phone: "", email: "", agreedToTerms: false, agreedToSms: false });
  const [sending, setSending] = useState(false);
  const [error, setErrorState] = useState({ field: null, text: "" }); // field: the input it's about, if any
  const [reply, setReply] = useState("");
  const sentHeading = useRef(null);

  const load = useCallback(async () => {
    setBusiness(null);
    if (!businessId) return setState("missing");
    setState("loading");
    try {
      const response = await fetch(buildUrl(`/api/v1/public/sms/business/${businessId}`));
      if (response.status === 404) return setState("missing");
      const data = response.ok ? await response.json() : null;
      if (!data?.id || !data?.name?.trim()) return setState("failed");
      setBusiness(data);
      setState("ready");
    } catch {
      setState("failed");
    }
  }, [businessId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (state === "sent") sentHeading.current?.focus();
  }, [state]);

  const setError = (text, field = null) => {
    setErrorState({ field, text });
    if (field) document.getElementById(field)?.focus();
  };
  const errorFor = (field) =>
    error.field === field ? { "aria-invalid": true, "aria-describedby": "signup-error" } : {};

  const change = ({ target: { name, value, type, checked } }) =>
    setForm((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));

  const submit = async (e) => {
    e.preventDefault();
    if (!business || sending) return;
    const phone = usNumber(form.phone);
    if (!form.name.trim()) return setError("Enter your name.", "name");
    if (!phone) return setError("Enter a 10-digit US phone number.", "phone");
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      return setError("Enter a valid email, or leave it blank.", "email");
    }
    if (!form.agreedToSms || !form.agreedToTerms) return setError("Check both boxes to sign up.");

    setSending(true);
    setError("");
    try {
      const response = await fetch(buildUrl("/api/v1/public/sms/opt-in"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessId: business.id,
          name: form.name.trim(),
          phone,
          email: form.email.trim() || null,
          agreedToTerms: form.agreedToTerms,
          agreedToSms: form.agreedToSms,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok && data.success) {
        setReply(data.message || "Check your phone, and reply YES to confirm.");
        setState("sent");
      } else {
        // An all-caps code (e.g. INTERNAL_ERROR) isn't meant for people
        const reason = /^[A-Z0-9_]+$/.test(data.error || "") ? null : data.error;
        setError(reason || "We couldn't sign you up. Please try again.");
      }
    } catch {
      setError("We couldn't reach the server. Check your connection and try again.");
    } finally {
      setSending(false);
    }
  };

  if (state === "loading") {
    return (
      <Shell>
        <p role="status" className="text-center text-slate-600">Loading…</p>
      </Shell>
    );
  }

  if (state === "missing" || state === "failed") {
    return (
      <Shell>
        <div className={CARD}>
          <h1 className="text-2xl font-bold text-slate-900 mb-3">
            {state === "missing" ? "This link doesn't name a business" : "We couldn't load this page"}
          </h1>
          <p className="text-slate-700">
            {state === "missing"
              ? "To sign up for texts, use the link the business gave you, or ask them for a new one."
              : "Check your connection and try again."}
          </p>
          {state === "failed" && (
            <button type="button" onClick={load} className={`${BUTTON} mt-6`}>Try again</button>
          )}
        </div>
      </Shell>
    );
  }

  if (state === "sent") {
    return (
      <Shell>
        <div className={CARD}>
          <h1 ref={sentHeading} tabIndex={-1} className="text-2xl font-bold text-slate-900 mb-3 focus:outline-none">
            One more step
          </h1>
          <p className="text-slate-700">{reply}</p>
          <p className="text-slate-700 mt-4">
            If you're new, {business.name} won't send anything else until you reply YES.
            {business.phone ? ` Questions? Call them at ${business.phone}.` : ""}
          </p>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <div className={CARD}>
        <h1 className="text-2xl font-bold text-slate-900 mb-3">Get texts from {business.name}</h1>
        <p className="text-slate-700 mb-6">
          {business.name} will text you review requests and follow-ups about the work they do for you.
        </p>

        <form onSubmit={submit} noValidate className="space-y-5">
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-slate-900 mb-1">Your name</label>
            <input id="name" name="name" type="text" autoComplete="name" required value={form.name} onChange={change} className={INPUT} {...errorFor("name")} />
          </div>
          <div>
            <label htmlFor="phone" className="block text-sm font-medium text-slate-900 mb-1">Mobile number</label>
            <input id="phone" name="phone" type="tel" autoComplete="tel" required value={form.phone} onChange={change} className={INPUT} {...errorFor("phone")} />
          </div>
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-slate-900 mb-1">Email (optional)</label>
            <input id="email" name="email" type="email" autoComplete="email" value={form.email} onChange={change} className={INPUT} {...errorFor("email")} />
          </div>

          <div className="flex items-start gap-3">
            <input id="agreedToSms" name="agreedToSms" type="checkbox" required checked={form.agreedToSms} onChange={change} className="mt-1 h-5 w-5 shrink-0" />
            <label htmlFor="agreedToSms" className="text-sm text-slate-700">
              I agree to get texts from {business.name} at this number, including review requests and follow-ups. Message
              frequency varies. Message and data rates may apply. Reply STOP to opt out, HELP for help. Agreeing isn't a
              condition of any purchase.
            </label>
          </div>
          <div className="flex items-start gap-3">
            <input id="agreedToTerms" name="agreedToTerms" type="checkbox" required checked={form.agreedToTerms} onChange={change} className="mt-1 h-5 w-5 shrink-0" />
            <label htmlFor="agreedToTerms" className="text-sm text-slate-700">
              I agree to Reputul's{" "}
              <a href="/terms" target="_blank" rel="noopener noreferrer" className={LINK}>Terms of Service</a> and{" "}
              <a href="/privacy" target="_blank" rel="noopener noreferrer" className={LINK}>Privacy Policy</a>.
            </label>
          </div>

          {error.text && <p id="signup-error" role="alert" className="text-sm text-red-700">{error.text}</p>}

          <button type="submit" disabled={sending || !form.agreedToSms || !form.agreedToTerms} className={BUTTON}>
            {sending ? "Signing up…" : "Sign up for texts"}
          </button>
        </form>

        <p className="mt-6 text-sm text-slate-500">
          {business.name} uses Reputul to send its texts. Read our{" "}
          <a href="/opt-in-policy" target="_blank" rel="noopener noreferrer" className={LINK}>communication policy</a>.
        </p>
      </div>
    </Shell>
  );
};

export default SmsSignupPage;
