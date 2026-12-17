// ADDED (ask for review): client for the "Ask for a review" endpoints.
// Errors come back as problem+json with a plain-language `error`; plan limits as 402 (see planApi).
import axios from "axios";
import { buildUrl, API_ENDPOINTS } from "../config/api";

const auth = (token) => ({ headers: { Authorization: `Bearer ${token}` } });
const R = API_ENDPOINTS.REVIEW_REQUESTS;

/** body: { businessId, customerName, customerPhone, customerEmail, deliveryMethod, smsConsent, sendAt } */
export async function askForReview(token, body) {
  const { data } = await axios.post(buildUrl(R.ASK), body, auth(token));
  return data;
}

export async function previewAsk(token, businessId) {
  const { data } = await axios.post(buildUrl(R.ASK_PREVIEW), { businessId }, auth(token));
  return data;
}

export async function listScheduled(token, businessId) {
  const { data } = await axios.get(`${buildUrl(R.SCHEDULED)}?businessId=${encodeURIComponent(businessId)}`, auth(token));
  return Array.isArray(data) ? data : [];
}

export async function cancelScheduled(token, businessId, id) {
  await axios.delete(`${buildUrl(R.SCHEDULED_BY_ID(id))}?businessId=${encodeURIComponent(businessId)}`, auth(token));
}

/** The message to show for a failed call: the server's plain-language `error`, else a fallback. */
export function askErrorMessage(err, fallback = "That didn't go through. Try again.") {
  const data = err?.response?.data;
  const text = data?.error || data?.detail;
  // A bare code like "INTERNAL_ERROR" means nothing to an owner
  return text && !/^[A-Z0-9_]+$/.test(text) ? text : fallback;
}
