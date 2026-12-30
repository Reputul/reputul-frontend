// ADDED (text consent): words and rules for "Agreed to texts", shared by the customer pages and the Ask form.
export const CONSENT_METHODS = [
  { value: "WRITTEN", label: "Written: estimate, invoice or contract" },
  { value: "ONLINE_FORM", label: "Booking or website form" },
  { value: "IN_PERSON_OR_PHONE", label: "In person or by phone" },
];

// Set only by the customer's own reply, so it's shown but can't be picked
export const CUSTOMER_TEXTED = { value: "CUSTOMER_TEXTED", label: "They texted YES or START" };

export const methodLabel = (value) =>
  [...CONSENT_METHODS, CUSTOMER_TEXTED].find((m) => m.value === value)?.label || "";

export const CHOOSE_METHOD = "Choose how they agreed to texts.";
export const CONFIRM_AGREED = "Only mark customers who agreed to get texts from you.";
export const TEXTING_OFF = "Texting isn't on for your business yet, so review requests go by email.";

const digits = (phone) => (phone || "").replace(/\D/g, "").slice(-10);
export const sameNumber = (a, b) => digits(a) === digits(b);

/** The status chip on the customer list, the details and the consent dialog. */
export const consentStatus = (customer) => {
  if (!customer.phone) return { status: "no-phone", label: "No phone", color: "bg-gray-100 text-gray-800" };
  if (customer.smsOptOut) return { status: "opted-out", label: "Opted out of texts", color: "bg-red-100 text-red-800" };
  if (customer.smsOptIn) return { status: "agreed", label: "Agreed to texts", color: "bg-green-100 text-green-800" };
  return { status: "not-agreed", label: "Not agreed to texts", color: "bg-yellow-100 text-yellow-800" };
};

/**
 * Applies a change to the edit form. They agreed to texts from this business at the saved number, so a different
 * number or business unticks the box, and putting the saved ones back restores it.
 */
export const applyEdit = (form, saved, name, value) => {
  const next = { ...form, [name]: value };
  if (name !== "phone" && name !== "businessId") return next;
  const applies = (f) => sameNumber(f.phone, saved.phone) && String(f.businessId) === String(saved.business?.id);
  const before = applies(form);
  const after = applies(next);
  if (before && !after) return { ...next, smsOptIn: false, smsConsentMethod: "" };
  if (!before && after) return { ...next, smsOptIn: !!saved.smsOptIn, smsConsentMethod: saved.smsConsentMethod || "" };
  return next;
};
