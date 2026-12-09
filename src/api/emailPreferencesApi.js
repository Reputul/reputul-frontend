// ADDED (email unsubscribe): the public API behind a customer's unsubscribe page (/unsubscribe/:token).
// No login: the random token in the link is the only key. Errors come back as problem+json with `error`.
import axios from "axios";
import { buildUrl } from "../config/api";

const BASE = "/api/v1/public/email-preferences";
const tokenUrl = (token) => buildUrl(`${BASE}/${encodeURIComponent(token)}`);

const friendlyError = (error, fallback) => {
  const err = new Error(error?.response?.data?.error || fallback);
  err.status = error?.response?.status;
  return err;
};

/** { businessName, unsubscribed } */
export async function getEmailPreferences(token) {
  try {
    const { data } = await axios.get(tokenUrl(token));
    return data;
  } catch (error) {
    throw friendlyError(error, "We couldn't open this page. Please try again in a minute.");
  }
}

export async function unsubscribe(token) {
  try {
    const { data } = await axios.post(`${tokenUrl(token)}/unsubscribe`);
    return data;
  } catch (error) {
    throw friendlyError(error, "We couldn't unsubscribe you. Please try again.");
  }
}

export async function resubscribe(token) {
  try {
    const { data } = await axios.post(`${tokenUrl(token)}/resubscribe`);
    return data;
  } catch (error) {
    throw friendlyError(error, "We couldn't resubscribe you. Please try again.");
  }
}

/** Emails sent before private links: the address must match. Same answer whether or not it does. */
export async function unsubscribeLegacy({ customerId, organizationId, email }) {
  try {
    const { data } = await axios.post(buildUrl(`${BASE}/legacy/unsubscribe`), { customerId, organizationId, email });
    return data;
  } catch (error) {
    throw friendlyError(error, "We couldn't unsubscribe you. Please try again.");
  }
}
