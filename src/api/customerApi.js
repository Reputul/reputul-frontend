// ADDED (text consent): marking customers as agreeing to texts, and the customer CSV import.
import axios from "axios";
import { buildUrl, API_ENDPOINTS } from "../config/api";

const auth = (token) => ({ headers: { Authorization: `Bearer ${token}` } });
const C = API_ENDPOINTS.CUSTOMERS;

/** Answers { marked, alreadyAgreed, stopped, noPhone }. Call only after the owner has confirmed. */
export async function markAgreed(token, customerIds, smsConsentMethod) {
  const total = { marked: 0, alreadyAgreed: 0, stopped: 0, noPhone: 0 };
  // The server takes up to 500 at a time. Repeating a batch is safe: those count as already agreed.
  for (let i = 0; i < customerIds.length; i += 500) {
    const body = { customerIds: customerIds.slice(i, i + 500), smsConsentMethod, confirmed: true };
    const { data } = await axios.post(buildUrl(C.SMS_CONSENTS), body, auth(token));
    Object.keys(total).forEach((key) => (total[key] += data[key] || 0));
  }
  return total;
}

/** Answers { added, alreadyCustomers, skipped, agreed, problemCount, problems }. See needsConfirmation for the 409. */
export async function importCustomers(token, businessId, file, confirmed = false) {
  const form = new FormData();
  form.append("file", file);
  form.append("businessId", String(businessId));
  form.append("confirmed", String(confirmed));
  const { data } = await axios.post(buildUrl(C.IMPORTS), form, auth(token));
  return data;
}

/** How many rows say the customer agreed to texts, when the server wants that confirmed first; else null. */
export const needsConfirmation = (err) =>
  err?.response?.data?.code === "CONSENT_CONFIRMATION_NEEDED" ? err.response.data.agreed : null;
