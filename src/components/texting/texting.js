// ADDED (texting setup): sample wording, statuses and choices for texting. The sample wording is Rj's: don't reword it.
export const samples = (business, job) => ({
  paperwork: `By giving us your mobile number, you agree to get text messages from ${business} about your ${job}, including a request to review us afterward. Message frequency varies. Message and data rates may apply. Reply STOP to opt out or HELP for help. Agreeing is not required to buy.`,
  website: `[ ] Text me about my ${job}, including a request to review ${business} afterward. Message and data rates may apply. Reply STOP to opt out.`,
  inPerson: `Is it OK if we text you at this number about your ${job}? We'll also send you a quick link to leave a review afterward. You can reply STOP anytime.`,
  privacy: `Text messages: If you agree to receive texts from ${business}, we may text you about your ${job} and ask for a review afterward. Message frequency varies. Message and data rates may apply. Reply STOP to opt out or HELP for help. We do not share or sell your mobile number or text message consent to third parties for marketing.`,
  terms: `Text messages: ${business} sends texts about your ${job} and a request to review us afterward to customers who agree. Message frequency varies. Message and data rates may apply. Reply STOP to opt out, HELP for help. Carriers are not liable for delayed or undelivered messages.`,
});

export const STATUS = {
  NOT_STARTED: { label: "Not started", dot: "bg-slate-400" },
  RECEIVED: { label: "Request received", dot: "bg-orange-500" },
  IN_REVIEW: { label: "In review", dot: "bg-orange-500" },
  NEEDS_FIX: { label: "Needs a fix", dot: "bg-red-500" },
  APPROVED: { label: "Approved", dot: "bg-green-500" },
};

export const COMPANY_TYPES = [
  { value: "PRIVATE_PROFIT", label: "For-profit company (LLC, Inc., partnership)" },
  { value: "SOLE_PROPRIETOR", label: "Sole proprietor" },
  { value: "NON_PROFIT", label: "Nonprofit" },
  { value: "PUBLIC_PROFIT", label: "Publicly traded company" },
  { value: "GOVERNMENT", label: "Government" },
];

// phrase matches the backend's OptInType, for the preview of what Reputul fills in
export const OPT_IN_TYPES = [
  { value: "PAPER_FORM", label: "Paper form: estimate, invoice or contract", phrase: "in writing, on an estimate, invoice or contract" },
  { value: "WEB_FORM", label: "Booking or website form", phrase: "by ticking a box on a booking or website form" },
  { value: "VERBAL", label: "In person or by phone", phrase: "in person or by phone" },
  { value: "VIA_TEXT", label: "They text you first", phrase: "by texting the business" },
];

export const labelFor = (list, value) => list.find((i) => i.value === value)?.label || value || "";

export const USE_CASES = { MARKETING: "Marketing", CUSTOMER_CARE: "Customer Care" };

export const STATES =
  "AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA PR RI SC SD TN TX UT VT VA WA WV WI WY".split(" ");

export const shortDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "";
