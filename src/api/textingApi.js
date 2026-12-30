// ADDED (texting setup): the organization's texting request, its proof picture, and Reputul's own admin view of them.
import axios from "axios";
import { buildUrl, API_ENDPOINTS } from "../config/api";

const auth = (token) => ({ headers: { Authorization: `Bearer ${token}` } });
const T = API_ENDPOINTS.TEXTING;

const body = async (call) => (await call).data;

export const getTexting = (token) => body(axios.get(buildUrl(T.CURRENT), auth(token)));

/** Sends the first request, or changes the one with this id and sends it again. */
export const sendTextingRequest = (token, form, id) =>
  body(id ? axios.put(buildUrl(T.BY_ID(id)), form, auth(token)) : axios.post(buildUrl(T.REQUESTS), form, auth(token)));

/** Answers { id, url, contentType }. url is the public address the approval team opens. */
export const uploadProof = (token, file) => {
  const form = new FormData();
  form.append("file", file);
  return body(axios.post(buildUrl(T.PROOFS), form, auth(token)));
};

/** The same picture straight from the API, so it also shows where /optin isn't set up (previews, local). */
export const proofImageUrl = (url) => (url ? buildUrl(T.PROOF_IMAGE(url.split("/").pop())) : null);

/** Field name to message, when the server says the form needs changes. */
export const fieldErrors = (err) => err?.response?.data?.fields || {};

// ---- Platform admins only ----
export const listTextingRequests = (token, page = 0) =>
  body(axios.get(buildUrl(T.ADMIN), { ...auth(token), params: { page } }));
export const getTextingRequest = (token, id) => body(axios.get(buildUrl(T.ADMIN_BY_ID(id)), auth(token)));
export const reviewTextingRequest = (token, id, change) =>
  body(axios.patch(buildUrl(T.ADMIN_BY_ID(id)), change, auth(token)));
/** The full EIN. Every call is recorded with who looked. */
export const showEin = async (token, id) => (await body(axios.post(buildUrl(T.ADMIN_EIN(id)), {}, auth(token)))).ein;
