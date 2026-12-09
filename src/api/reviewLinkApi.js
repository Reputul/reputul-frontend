// ADDED (review-request tracking): the public API behind a customer's review link (/r/:token).
// No login: the random token in the link is the only key. Errors come back as problem+json with `error`.
import axios from "axios";
import { buildUrl } from "../config/api";

const base = (token) => buildUrl(`/api/v1/public/review-requests/${encodeURIComponent(token)}`);

const friendlyError = (error, fallback) => {
  const err = new Error(error?.response?.data?.error || fallback);
  err.status = error?.response?.status;
  return err;
};

/** Business name, the customer's first name and which review sites are set up. */
export async function getReviewLink(token) {
  try {
    const { data } = await axios.get(base(token));
    return data;
  } catch (error) {
    throw friendlyError(error, "We couldn't open this page. Please try again in a minute.");
  }
}

/**
 * Records that the customer opened the link. With a platform ("google", "facebook", "yelp"), returns the
 * review site's URL to send them to. The URL comes from the server, never from the link.
 */
export async function recordClick(token, platform) {
  try {
    const { data } = await axios.post(`${base(token)}/click`, platform ? { platform } : {});
    return data?.redirectUrl || null;
  } catch (error) {
    throw friendlyError(error, "We couldn't open that review site. Please try again.");
  }
}

export async function submitRating(token, rating) {
  try {
    const { data } = await axios.post(`${base(token)}/rating`, { rating });
    return data;
  } catch (error) {
    throw friendlyError(error, "We couldn't save your rating. Please try again.");
  }
}

export async function submitFeedback(token, rating, comment) {
  try {
    const { data } = await axios.post(`${base(token)}/feedback`, { rating, comment });
    return data;
  } catch (error) {
    throw friendlyError(error, "We couldn't send your feedback. Please try again.");
  }
}
