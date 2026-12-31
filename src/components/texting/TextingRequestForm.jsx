// ADDED (texting setup): the business details for a texting request. The server has the final say on every field and
// names each one to fix. The EIN is only ever in this form's memory: never stored in the browser or logged.
import React, { useId, useState } from "react";
import { AlertCircle } from "lucide-react";
import { BTN_OUTLINE, BTN_PRIMARY } from "../dashboard/DashboardSections";
import UpgradePrompt from "../plan/UpgradePrompt";
import { getPlanLimitError } from "../../api/planApi";
import { askErrorMessage } from "../../api/askApi";
import { fieldErrors, proofImageUrl, sendTextingRequest, uploadProof } from "../../api/textingApi";
import FilledInByReputul, { fillTemplate } from "./FilledInByReputul";
import { COMPANY_TYPES, OPT_IN_TYPES, STATES } from "./texting";

const INPUT =
  "w-full min-h-[44px] px-3 rounded-lg border bg-white text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent";
const MAX_BYTES = 5 * 1024 * 1024;

// In the order they appear, so the first problem gets the focus
const REQUIRED = {
  legalName: "Enter your legal business name.",
  companyType: "Choose your company type.",
  street: "Enter your street address.",
  city: "Enter your city.",
  state: "Choose your state.",
  postalCode: "Enter your ZIP code.",
  website: "Enter your website address.",
  privacyPolicyUrl: "Add the link to your privacy policy.",
  termsUrl: "Add the link to your terms.",
  optInType: "Choose how customers agree.",
  proofId: "Add a photo or screenshot of the wording you use.",
  contactFirstName: "Enter a first name.",
  contactLastName: "Enter a last name.",
  contactEmail: "Enter an email address.",
  contactPhone: "Enter a phone number.",
  certified: "Tick the box to confirm this is accurate.",
};
const ORDER = ["legalName", "customerFacingName", "companyType", "ein", ...Object.keys(REQUIRED).slice(2)];

const EIN = /^\d{2}-?\d{7}$/;
export const maskEin = (ein) => {
  const digits = ein.replace(/\D/g, "");
  return digits.length === 9 ? `••-•••${digits.slice(5)}` : ein;
};

const start = (request, business) => ({
  legalName: request?.legalName || "",
  customerFacingName: request?.customerFacingName || business?.name || "",
  companyType: request?.companyType || "",
  ein: "",
  street: request?.street || "",
  street2: request?.street2 || "",
  city: request?.city || "",
  state: request?.state || "",
  postalCode: request?.postalCode || "",
  website: request?.website || business?.website || "",
  privacyPolicyUrl: request?.privacyPolicyUrl || "",
  termsUrl: request?.termsUrl || "",
  optInType: request?.optInType || "",
  contactFirstName: request?.contactFirstName || "",
  contactLastName: request?.contactLastName || "",
  contactEmail: request?.contactEmail || "",
  contactPhone: request?.contactPhone || "",
  certified: false, // confirmed again each time it's sent
});

export const findProblems = (form, proofId, einSaved) => {
  const found = {};
  if (form.companyType && form.companyType !== "SOLE_PROPRIETOR") {
    if (!form.ein.trim() && !einSaved) found.ein = "Enter your EIN.";
    else if (form.ein.trim() && !EIN.test(form.ein.trim())) found.ein = "An EIN has 9 digits, like 12-3456789.";
  }
  Object.entries(REQUIRED).forEach(([key, message]) => {
    const value = key === "proofId" ? proofId : form[key];
    if (!value || (typeof value === "string" && !value.trim())) found[key] = message;
  });
  return found;
};

const Field = ({ id, label, help, error, children }) => (
  <div>
    <label htmlFor={id} className="block text-sm font-medium text-slate-700 mb-1">
      {label}
    </label>
    {children({
      id,
      "aria-invalid": !!error,
      "aria-describedby": [help && `${id}-help`, error && `${id}-error`].filter(Boolean).join(" ") || undefined,
      className: `${INPUT} ${error ? "border-red-500" : "border-slate-300"}`,
    })}
    {help && (
      <p id={`${id}-help`} className="mt-1 text-sm text-slate-500">
        {help}
      </p>
    )}
    {error && (
      <p id={`${id}-error`} className="mt-1 text-sm text-red-600">
        {error}
      </p>
    )}
  </div>
);

const Group = ({ title, children }) => (
  <fieldset className="space-y-4">
    <legend className="text-base font-bold text-slate-900 mb-3">{title}</legend>
    {children}
  </fieldset>
);

const TextingRequestForm = ({ token, business, texting, onSent, onCancel, onProof }) => {
  const ids = useId();
  const request = texting.request;
  const [form, setForm] = useState(() => start(request, business));
  const [einFocused, setEinFocused] = useState(false);
  const [proof, setProof] = useState(texting.proof || null);
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [planError, setPlanError] = useState(null);
  const [sending, setSending] = useState(false);

  const id = (key) => `${ids}-${key}`;
  const change = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };
  const einSaved = !!request?.einSaved;
  const needsEin = form.companyType !== "SOLE_PROPRIETOR";

  const text = (key, label, props = {}, help) => (
    <Field id={id(key)} label={label} help={help} error={errors[key]}>
      {(field) => (
        <input type="text" maxLength={200} {...props} {...field} value={form[key]} onChange={(e) => change(key, e.target.value)} />
      )}
    </Field>
  );
  const choice = (key, label, options, help) => (
    <Field id={id(key)} label={label} help={help} error={errors[key]}>
      {(field) => (
        <select {...field} value={form[key]} onChange={(e) => change(key, e.target.value)}>
          <option value="">Choose one</option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  );

  const showProblems = (found) => {
    setErrors(found);
    const first = ORDER.find((key) => found[key]);
    if (first) setTimeout(() => document.getElementById(id(first))?.focus(), 0);
  };

  const addPicture = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // so the same file can be picked again
    if (!file) return;
    const say = (message) => setErrors((prev) => ({ ...prev, proofId: message }));
    if (!["image/png", "image/jpeg"].includes(file.type)) return say("Use a PNG or JPG picture.");
    if (file.size > MAX_BYTES) return say("That picture is too big. Use one that's 5 MB or smaller.");
    say(undefined);
    setUploading(true);
    try {
      const saved = await uploadProof(token, file);
      setProof(saved);
      onProof?.(saved);
    } catch (err) {
      const blocked = getPlanLimitError(err);
      if (blocked) setPlanError(blocked);
      else say(askErrorMessage(err, "Couldn't add that picture. Try again."));
    } finally {
      setUploading(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setPlanError(null);
    const found = findProblems(form, proof?.id, einSaved);
    if (Object.keys(found).length > 0) {
      setError("Check the fields marked in red.");
      showProblems(found);
      return;
    }
    setSending(true);
    try {
      const ein = needsEin && form.ein.trim() ? form.ein.trim() : null;
      await sendTextingRequest(token, { ...form, ein, proofId: proof.id }, request?.id);
      onSent();
    } catch (err) {
      const blocked = getPlanLimitError(err);
      if (blocked) setPlanError(blocked);
      else {
        const fields = fieldErrors(err);
        const some = Object.keys(fields).length > 0;
        setError(some ? "Check the fields marked in red." : askErrorMessage(err, "Couldn't send that. Try again in a minute."));
        if (some) showProblems(fields);
      }
      setSending(false);
    }
  };

  const legalName = form.legalName.trim() || "[your legal business name]";
  const filledIn = fillTemplate(texting.template, {
    legalName,
    businessName: form.customerFacingName.trim() || form.legalName.trim() || "[your business name]",
    howTheyAgree: OPT_IN_TYPES.find((o) => o.value === form.optInType)?.phrase || "[how they agree]",
    contactEmail: form.contactEmail.trim() || "[contact email]",
    contactPhone: form.contactPhone.trim() || "[contact phone]",
  });

  return (
    <form onSubmit={submit} noValidate aria-label="Request texting" className="space-y-8">
      <Group title="Your business">
        {text("legalName", "Legal business name", { autoComplete: "organization" }, 'Exactly as on your IRS letter, including "LLC" or "Inc."')}
        {text("customerFacingName", "Name customers know you by", {}, "Leave it the same if customers know you by your legal name.")}
        {choice("companyType", "Company type", COMPANY_TYPES)}
        {needsEin ? (
          <Field
            id={id("ein")}
            label="EIN (tax ID number)"
            help={
              einSaved
                ? `We have your EIN ending in ${request.einLast4}. Leave this blank to keep it.`
                : "9 digits, like 12-3456789. We keep it encrypted and delete it once you're approved. Never enter a Social Security number."
            }
            error={errors.ein}
          >
            {(field) => (
              <input
                {...field}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                maxLength={11}
                value={einFocused ? form.ein : maskEin(form.ein)}
                onFocus={() => setEinFocused(true)}
                onBlur={() => setEinFocused(false)}
                onChange={(e) => change("ein", e.target.value)}
              />
            )}
          </Field>
        ) : (
          <p className="text-sm text-slate-500">Sole proprietors don't need an EIN. Never send us a Social Security number.</p>
        )}
        {text("street", "Street address", { autoComplete: "address-line1" })}
        {text("street2", "Suite or unit (optional)", { autoComplete: "address-line2" })}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {text("city", "City", { autoComplete: "address-level2", maxLength: 100 })}
          {choice("state", "State", STATES.map((s) => ({ value: s, label: s })))}
          {text("postalCode", "ZIP code", { autoComplete: "postal-code", inputMode: "numeric", maxLength: 10 })}
        </div>
      </Group>

      <Group title="Your website">
        {text("website", "Website address", { type: "url", inputMode: "url", placeholder: "https://example.com", maxLength: 500 })}
        {text("privacyPolicyUrl", "Privacy policy link", { type: "url", inputMode: "url", placeholder: "https://example.com/privacy", maxLength: 500 }, "It needs a section about texting. You can copy ours above.")}
        {text("termsUrl", "Terms link", { type: "url", inputMode: "url", placeholder: "https://example.com/terms", maxLength: 500 }, "It needs a section about texting. You can copy ours above.")}
      </Group>

      <Group title="How customers agree">
        {choice("optInType", "How do customers agree to texts?", OPT_IN_TYPES)}
        <Field
          id={id("proofId")}
          label="Photo or screenshot of the wording you use"
          help="PNG or JPG, up to 5 MB. The approval team opens it with a public link, so use a blank copy with no customer details."
          error={errors.proofId}
        >
          {(field) => (
            <input
              {...field}
              type="file"
              accept="image/png,image/jpeg"
              onChange={addPicture}
              disabled={uploading}
              className={`${field.className} py-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-purple-50 file:px-3 file:py-1 file:font-medium file:text-[#7d2ae8]`}
            />
          )}
        </Field>
        <div role="status">
          {uploading && <p className="text-sm text-slate-500">Adding your picture…</p>}
          {!uploading && proof && (
            <div className="flex items-start gap-3">
              <img
                src={proofImageUrl(proof.url)}
                alt="The wording you added"
                className="h-24 w-24 rounded-lg border border-slate-200 object-cover bg-slate-100"
              />
              <p className="text-sm text-slate-700">Picture added. Choose another file to replace it.</p>
            </div>
          )}
        </div>
      </Group>

      <Group title="Contact person">
        <p className="text-sm text-slate-500">
          In case the approval team has a question. This email and phone number are also in the replies your customers get.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {text("contactFirstName", "First name", { autoComplete: "given-name", maxLength: 100 })}
          {text("contactLastName", "Last name", { autoComplete: "family-name", maxLength: 100 })}
          {text("contactEmail", "Email", { type: "email", inputMode: "email", autoComplete: "email", maxLength: 254 })}
          {text("contactPhone", "Phone number", { type: "tel", inputMode: "tel", autoComplete: "tel", placeholder: "(303) 555-0100", maxLength: 30 })}
        </div>
      </Group>

      <FilledInByReputul text={filledIn} legalName={legalName} />

      <div>
        <div className="flex items-start gap-3 min-h-[44px]">
          <input
            id={id("certified")}
            type="checkbox"
            checked={form.certified}
            onChange={(e) => change("certified", e.target.checked)}
            aria-invalid={!!errors.certified}
            aria-describedby={errors.certified ? `${id("certified")}-error` : undefined}
            className="mt-0.5 h-5 w-5 rounded border-slate-300 text-[#7d2ae8] focus:ring-purple-500"
          />
          <label htmlFor={id("certified")} className="text-sm font-medium text-slate-700">
            {texting.certification}
          </label>
        </div>
        {errors.certified && (
          <p id={`${id("certified")}-error`} className="text-sm text-red-600">
            {errors.certified}
          </p>
        )}
      </div>

      <UpgradePrompt error={planError} onDismiss={() => setPlanError(null)} />
      {error && (
        <p role="alert" className="flex items-start gap-2 text-sm text-slate-900">
          <AlertCircle size={18} className="text-red-500 shrink-0 mt-0.5" aria-hidden="true" />
          {error}
        </p>
      )}
      <div className="flex flex-col-reverse sm:flex-row gap-3 sm:justify-end">
        <button type="button" onClick={onCancel} className={BTN_OUTLINE}>
          Cancel
        </button>
        <button type="submit" disabled={sending || uploading} className={`${BTN_PRIMARY} disabled:opacity-60`}>
          {sending ? "Sending…" : request ? "Send again" : "Send request"}
        </button>
      </div>
    </form>
  );
};

export default TextingRequestForm;
