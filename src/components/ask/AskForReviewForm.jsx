// ADDED (ask for review): the one "Ask for a review" form, used on the dashboard, the Ask tab and Review Requests.
// Name + mobile (text), email, or both; now or later; a preview of the text the customer gets; a plain
// confirmation after sending. Styled per DESIGN.md (white card look, #7d2ae8 primary, 44px+ targets).
import React, { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, CheckCircle2, Clock, Mail, MessageSquare } from "lucide-react";
import { BTN_PRIMARY, BTN_OUTLINE } from "../dashboard/DashboardSections";
import UpgradePrompt from "../plan/UpgradePrompt";
import { getPlanLimitError, notifyPlanChanged } from "../../api/planApi";
import { askForReview, previewAsk, askErrorMessage } from "../../api/askApi";
import { WHEN_OPTIONS, sendAtFor, formatSendTime, localInputValue, channelWords } from "./sendTimes";
import TextConsentFields from "../customers/TextConsentFields"; // ADDED (text consent)
import TextingOffNote from "../texting/TextingOffNote"; // CHANGED (texting setup): was the words alone, now with a link
import { browserTimeZone } from "../../utils/timeZones"; // ADDED (sms quiet hours)

const METHODS = [
  { value: "SMS", label: "Text", Icon: MessageSquare },
  { value: "EMAIL", label: "Email", Icon: Mail },
  { value: "BOTH", label: "Both", Icon: null },
];

const FOCUS = "focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:ring-offset-2";
const INPUT = `w-full min-h-[44px] px-3 rounded-lg border border-slate-300 bg-white text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent`;
const LABEL = "block text-sm font-medium text-slate-700 mb-1";

const EMPTY = { name: "", phone: "", email: "", consent: false, consentMethod: "" };

const firstName = (name) => (name || "").trim().split(/\s+/)[0] || "your customer";

/** The confirmation line after a send or schedule. Exported for tests. */
export function resultSentence(result, method) {
  const who = firstName(result?.customerName);
  // ADDED (text consent): a scheduled text we can't send goes by email; the server's note says why
  if (result?.status === "SCHEDULED" && /go by email/.test(result.note || "")) method = "EMAIL";
  if (result?.status === "SCHEDULED") {
    return `Scheduled. ${who} gets it by ${channelWords(method)} ${formatSendTime(result.sendAt)}.`;
  }
  const sent = (result?.channels || []).filter((c) => c.status === "SENT").map((c) => c.channel);
  const words = sent.length === 2 ? "text and email" : sent[0] === "EMAIL" ? "email" : "text";
  return `Sent to ${who} by ${words}.`;
}

const AskForReviewForm = ({ token, business, onDone, onSent, autoFocus = true }) => {
  const ids = useId();
  const nameRef = useRef(null);
  const [form, setForm] = useState(EMPTY);
  const [picked, setPicked] = useState("SMS"); // CHANGED (text consent)
  const [when, setWhen] = useState("now");
  const [customTime, setCustomTime] = useState("");
  const [preview, setPreview] = useState(null);
  const [previewError, setPreviewError] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [planError, setPlanError] = useState(null);
  const [result, setResult] = useState(null);

  // ADDED (text consent): text is offered only when this business can text. null while checking.
  const textingOn = previewError ? false : preview ? preview.textingOn === true : null;
  const method = textingOn ? picked : "EMAIL";
  const texting = method !== "EMAIL";
  const emailing = method !== "SMS";
  const businessName = business?.name || "your business";

  useEffect(() => {
    if (autoFocus) nameRef.current?.focus();
  }, [autoFocus]);

  // The text preview: rendered by the server from the real template, once per business
  useEffect(() => {
    if (!token || !business?.id) return undefined;
    let cancelled = false;
    setPreviewError(false);
    setPreview(null); // ADDED (text consent): don't keep another business's answer
    previewAsk(token, business.id)
      .then((data) => !cancelled && setPreview(data))
      .catch(() => !cancelled && setPreviewError(true));
    return () => {
      cancelled = true;
    };
  }, [token, business?.id]);

  const set = (key) => (e) => {
    const value = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  // ADDED (sms quiet hours): texts only go out 8 AM-8 PM the customer's time; "now" becomes "at 8 AM"
  const textsPaused = texting && preview?.textsAllowedNow === false && preview?.textsResumeAt;
  const resumeAt = textsPaused ? new Date(preview.textsResumeAt) : null;
  const sendTime = () => (when === "now" && resumeAt ? resumeAt : sendAtFor(when, customTime));

  const validate = () => {
    if (!form.name.trim()) return "Add the customer's name.";
    if (texting && !form.phone.trim()) return "Add a mobile number to send a text.";
    if (texting && form.phone.replace(/\D/g, "").length < 10) return "Enter the mobile number with area code.";
    if (emailing && !form.email.trim()) return "Add an email address to send an email.";
    if (emailing && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return "Check the email address.";
    // CHANGED (text consent): without the box ticked, the server texts only customers already marked as agreed
    if (texting && form.consent && !form.consentMethod) return `Choose how ${firstName(form.name)} agreed to texts.`;
    const at = sendTime(); // CHANGED (sms quiet hours)
    if (at === undefined) return "Pick a date and time to send it.";
    if (at && at.getTime() < Date.now() + 60 * 1000) return "Pick a time in the future, or send it now.";
    return "";
  };

  const submit = async (e) => {
    e.preventDefault();
    const problem = validate();
    setPlanError(null);
    if (problem) {
      setError(problem);
      return;
    }
    setError("");
    setSubmitting(true);
    const at = sendTime(); // CHANGED (sms quiet hours)
    try {
      const data = await askForReview(token, {
        businessId: business.id,
        customerName: form.name.trim(),
        customerPhone: texting ? form.phone.trim() : null,
        customerEmail: emailing ? form.email.trim() : null,
        deliveryMethod: method,
        smsConsent: texting && form.consent,
        smsConsentMethod: texting && form.consent ? form.consentMethod : null, // ADDED (text consent)
        sendAt: at ? at.toISOString() : null,
        timeZone: browserTimeZone(), // ADDED (sms quiet hours): saved on the business if it has none
      });
      setResult(data);
      if (data?.status !== "SCHEDULED") notifyPlanChanged();
      onSent?.(data);
    } catch (err) {
      const blocked = getPlanLimitError(err);
      if (blocked) setPlanError(blocked);
      else setError(askErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => {
    setForm(EMPTY);
    setResult(null);
    setError("");
    setWhen("now");
    setCustomTime("");
    setTimeout(() => nameRef.current?.focus(), 0);
  };

  // ---------------------------------------------------------------- after sending

  if (result) {
    const failed = (result.channels || []).filter((c) => c.status === "FAILED");
    return (
      <div className="text-slate-900" data-testid="ask-result">
        <div role="status" className="flex items-start gap-3">
          {result.status === "SCHEDULED" ? (
            <Clock size={28} className="text-[#7d2ae8] shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 size={28} className="text-green-600 shrink-0" aria-hidden="true" />
          )}
          <div>
            <p className="text-lg font-bold">{resultSentence(result, method)}</p>
            {result.status !== "SCHEDULED" && (
              <p className="text-sm text-slate-500 mt-1">
                If they don't leave a review, we'll follow up for you.
              </p>
            )}
            {result.note && <p className="text-sm text-slate-700 mt-1">{result.note}</p>}
            {result.status === "SCHEDULED" && (
              <p className="text-sm text-slate-500 mt-1">You can cancel it on the Review Requests page.</p>
            )}
          </div>
        </div>
        {failed.map((c) => (
          <p key={c.channel} role="alert" className="mt-4 flex items-start gap-2 text-sm text-slate-900">
            <AlertCircle size={18} className="text-red-500 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              The {c.channel === "SMS" ? "text" : "email"} didn't go through. {c.error}
            </span>
          </p>
        ))}
        <div className="mt-6 flex flex-col-reverse sm:flex-row gap-3 sm:justify-end">
          <button type="button" onClick={reset} className={BTN_OUTLINE}>
            Ask another customer
          </button>
          {onDone && (
            <button type="button" onClick={onDone} className={BTN_PRIMARY}>
              Done
            </button>
          )}
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------- the form

  const at = sendAtFor(when, customTime);
  const now = new Date();
  return (
    <form onSubmit={submit} noValidate className="space-y-5 text-slate-900" aria-label="Ask for a review">
      <div>
        <label htmlFor={`${ids}-name`} className={LABEL}>
          Customer's name
        </label>
        <input
          id={`${ids}-name`}
          ref={nameRef}
          type="text"
          autoComplete="name"
          value={form.name}
          onChange={set("name")}
          className={INPUT}
          placeholder="Mike Smith"
          maxLength={100}
          required
        />
      </div>

      <fieldset>
        <legend className={LABEL}>Send by</legend>
        {/* CHANGED (text consent): Email only, with the reason, until the business can text */}
        {textingOn === null && (
          <div className="h-11 rounded-lg bg-slate-100 animate-pulse" role="status" aria-label="Checking how you can send" />
        )}
        {textingOn === false && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 flex items-start gap-2">
            <Mail size={18} className="text-[#7d2ae8] shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-sm text-slate-700">
              <span className="font-medium text-slate-900">Email.</span>{" "}
              {previewError ? "We couldn't check whether you can text right now, so this goes by email." : <TextingOffNote onLeave={onDone} />}
            </p>
          </div>
        )}
        <div className={textingOn ? "grid grid-cols-3 gap-2" : "hidden"}>
          {textingOn && METHODS.map(({ value, label, Icon }) => (
            <label
              key={value}
              className={`min-h-[44px] rounded-lg border flex items-center justify-center gap-2 text-sm font-medium cursor-pointer has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-purple-500 ${
                method === value
                  ? "border-[#7d2ae8] bg-purple-50 text-[#7d2ae8]"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <input
                type="radio"
                name={`${ids}-method`}
                value={value}
                checked={method === value}
                onChange={() => setPicked(value)}
                className="sr-only"
              />
              {Icon && <Icon size={16} aria-hidden="true" />}
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      {texting && (
        <div>
          <label htmlFor={`${ids}-phone`} className={LABEL}>
            Mobile number
          </label>
          <input
            id={`${ids}-phone`}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={form.phone}
            onChange={set("phone")}
            className={INPUT}
            placeholder="(303) 555-0100"
            maxLength={30}
          />
        </div>
      )}

      {emailing && textingOn !== null && (
        <div>
          <label htmlFor={`${ids}-email`} className={LABEL}>
            Email address
          </label>
          <input
            id={`${ids}-email`}
            type="email"
            inputMode="email"
            autoComplete="email"
            value={form.email}
            onChange={set("email")}
            className={INPUT}
            placeholder="mike@example.com"
            maxLength={254}
          />
        </div>
      )}

      {texting && (
        // CHANGED (text consent): asks how they agreed too
        <TextConsentFields
          label={`${form.name.trim() ? firstName(form.name) : "This customer"} agreed to get a text from ${businessName}.`}
          help="Leave this unticked if you've already marked them as agreed. We only text customers who agreed."
          agreed={form.consent}
          method={form.consentMethod}
          onChange={({ agreed, method: how }) => setForm((prev) => ({ ...prev, consent: agreed, consentMethod: how }))}
        />
      )}

      <fieldset>
        <legend className={LABEL}>When</legend>
        <div className="grid grid-cols-2 gap-2">
          {WHEN_OPTIONS.map((o) => (
            <label
              key={o.value}
              className={`min-h-[44px] px-2 rounded-lg border flex items-center justify-center text-sm font-medium text-center cursor-pointer has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-purple-500 ${
                when === o.value
                  ? "border-[#7d2ae8] bg-purple-50 text-[#7d2ae8]"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <input
                type="radio"
                name={`${ids}-when`}
                value={o.value}
                checked={when === o.value}
                onChange={() => setWhen(o.value)}
                className="sr-only"
              />
              {o.label}
            </label>
          ))}
        </div>
        {when === "custom" && (
          <div className="mt-3">
            <label htmlFor={`${ids}-time`} className={LABEL}>
              Date and time
            </label>
            <input
              id={`${ids}-time`}
              type="datetime-local"
              value={customTime}
              min={localInputValue(now)}
              onChange={(e) => setCustomTime(e.target.value)}
              className={INPUT}
            />
          </div>
        )}
        {at && (
          <p className="mt-2 text-sm text-slate-500" aria-live="polite">
            Sends {formatSendTime(at)}.
          </p>
        )}
        {/* ADDED (sms quiet hours) */}
        {textsPaused && when === "now" && (
          <div role="note" className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3">
            <Clock size={18} className="text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-sm text-slate-900">
              Texts only go out {preview.allowedHours || "8 AM–8 PM"} your customer's time, so this one will go{" "}
              {formatSendTime(resumeAt)}.{method === "BOTH" ? " The email will go with it." : ""}
            </p>
          </div>
        )}
      </fieldset>

      {/* What the customer gets */}
      <div className="rounded-lg bg-slate-50 border border-slate-200 p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">What they get</p>
        {texting && (
          <div className="mb-2">
            {preview?.smsText ? (
              <>
                <p className="text-sm text-slate-900 whitespace-pre-wrap break-words" data-testid="sms-preview">
                  {preview.smsText}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  {preview.smsSegments > 1 ? `${preview.smsSegments} text messages` : "1 text message"} · the link is
                  made just for {form.name.trim() ? firstName(form.name) : "them"}
                </p>
              </>
            ) : (
              <p className="text-sm text-slate-500">A text from {businessName} with your review link.</p>
            )}
          </div>
        )}
        {textingOn === null && ( // CHANGED (text consent): this used to wait inside the text preview
          <div className="space-y-2" aria-hidden="true" data-testid="preview-skeleton">
            <div className="h-3 bg-slate-200 rounded-full w-full animate-pulse" />
            <div className="h-3 bg-slate-200 rounded-full w-2/3 animate-pulse" />
          </div>
        )}
        {emailing && textingOn !== null && (
          <p className="text-sm text-slate-700">
            {texting ? "And your" : "Your"} review request email.{" "}
            <Link to="/email-templates" className="font-bold text-[#7d2ae8] hover:text-purple-700">
              Edit the email
            </Link>
          </p>
        )}
      </div>

      <UpgradePrompt error={planError} onDismiss={() => setPlanError(null)} />

      <div aria-live="assertive">
        {error && (
          <p role="alert" className="flex items-start gap-2 text-sm text-slate-900">
            <AlertCircle size={18} className="text-red-500 shrink-0 mt-0.5" aria-hidden="true" />
            {error}
          </p>
        )}
      </div>

      <div className="flex flex-col-reverse sm:flex-row gap-3 sm:justify-end">
        {onDone && (
          <button type="button" onClick={onDone} className={BTN_OUTLINE}>
            Cancel
          </button>
        )}
        <button type="submit" disabled={submitting || textingOn === null} className={`${BTN_PRIMARY} disabled:opacity-60 ${FOCUS}`}>
          {/* CHANGED (sms quiet hours): after hours, "Send now" becomes "Schedule for 8:00 AM" */}
          {submitting
            ? when === "now" && !resumeAt ? "Sending…" : "Scheduling…"
            : when === "now"
              ? resumeAt
                ? `Schedule for ${formatSendTime(resumeAt)}`
                : "Send now"
              : "Schedule"}
        </button>
      </div>
    </form>
  );
};

export default AskForReviewForm;
