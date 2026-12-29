// src/api/googleApi.js
// ADDED (Google sync, Places phase): client for /api/v1/businesses/{id}/google/*
// Responses are validated with zod so a backend change fails loudly here instead of deep in a component.

import axios from "axios";
import { z } from "zod";
import { buildUrl } from "../config/api";

const authHeaders = (token) => ({
  headers: { Authorization: `Bearer ${token || localStorage.getItem("token")}` },
});

export const PlaceCandidateSchema = z.object({
  placeId: z.string(),
  name: z.string().nullable().optional(),
  formattedAddress: z.string().nullable().optional(),
  googleMapsUri: z.string().nullable().optional(),
});

export const PlaceReviewSchema = z.object({
  rating: z.number().nullable().optional(),
  text: z.string().nullable().optional(),
  languageCode: z.string().nullable().optional(),
  relativePublishTimeDescription: z.string().nullable().optional(),
  publishTime: z.string().nullable().optional(),
  authorName: z.string().nullable().optional(),
  authorUri: z.string().nullable().optional(),
  authorPhotoUri: z.string().nullable().optional(),
  googleMapsUri: z.string().nullable().optional(),
});

export const PlaceReviewSummarySchema = z.object({
  placeId: z.string(),
  name: z.string().nullable().optional(),
  rating: z.number().nullable().optional(),
  userRatingCount: z.number().nullable().optional(),
  googleMapsUri: z.string().nullable().optional(),
  writeReviewUrl: z.string().nullable().optional(),
  reviews: z.array(PlaceReviewSchema).nullable().optional(),
  attribution: z.string().nullable().optional(),
  reviewsOrderNotice: z.string().nullable().optional(),
  fetchedAt: z.string().nullable().optional(),
});

export const GoogleSummaryResponseSchema = z.object({
  connected: z.boolean(),
  connectionMethod: z.string().nullable().optional(),
  fullSyncAvailable: z.boolean().optional(),
  summary: PlaceReviewSummarySchema.nullable().optional(),
  message: z.string().nullable().optional(),
});

export const ConnectPlaceResponseSchema = z.object({
  businessId: z.number(),
  placeId: z.string(),
  writeReviewUrl: z.string().nullable().optional(),
  credentialId: z.number().nullable().optional(),
  connectionMethod: z.string().nullable().optional(),
});

/** Pull a readable message out of an RFC 7807 problem+json (or older) error response. */
export const googleApiErrorMessage = (err, fallback = "Something went wrong. Please try again.") =>
  err?.response?.data?.detail ||
  err?.response?.data?.message ||
  err?.response?.data?.error ||
  fallback;

/** "Is this your business?" candidates. Omit query to search by the business's name + address. */
export async function searchGooglePlaces(businessId, query, token) {
  const params = query && query.trim() ? `?query=${encodeURIComponent(query.trim())}` : "";
  const res = await axios.get(
    buildUrl(`/api/v1/businesses/${businessId}/google/search${params}`),
    authHeaders(token)
  );
  return z.array(PlaceCandidateSchema).parse(res.data);
}

/** Connect the business to a Google listing by Place ID. */
export async function connectGooglePlace(businessId, placeId, token) {
  const res = await axios.post(
    buildUrl(`/api/v1/businesses/${businessId}/google/connect`),
    { placeId },
    authHeaders(token)
  );
  return ConnectPlaceResponseSchema.parse(res.data);
}

/**
 * Live Google rating + up to 5 reviews. Google bills per call and its terms forbid storing the result,
 * so call this once per business view, not on every render.
 */
export async function fetchGoogleSummary(businessId, token) {
  const res = await axios.get(
    buildUrl(`/api/v1/businesses/${businessId}/google/summary`),
    authHeaders(token)
  );
  return GoogleSummaryResponseSchema.parse(res.data);
}

// ADDED (Google OAuth) -----------------------------------------------------------------------------

/** Where to send the user back to after Google sign-in (read by OAuthCallbackPage). */
export const OAUTH_RETURN_KEY = "reputul:oauth-return-to";

/** Tester override, so the button can be tried before VITE_GOOGLE_OAUTH_ENABLED is turned on for everyone. */
export const GOOGLE_OAUTH_TESTER_KEY = "reputul:google-oauth";

/**
 * "Sign in with Google" is only usable by Google test users until Google verifies the app, so it's off by
 * default. Turn it on for everyone with VITE_GOOGLE_OAUTH_ENABLED=true; testers can run
 * localStorage.setItem("reputul:google-oauth", "on") in the browser console.
 */
export function isGoogleOAuthEnabled() {
  if (import.meta.env.VITE_GOOGLE_OAUTH_ENABLED === "true") return true;
  try {
    return localStorage.getItem(GOOGLE_OAUTH_TESTER_KEY) === "on";
  } catch {
    return false;
  }
}

const StartOAuthResponseSchema = z.object({ authUrl: z.string().url() }).passthrough();

/** Ask the backend for Google's sign-in URL for this business. */
export async function startGoogleOAuth(businessId, token) {
  const res = await axios.get(
    buildUrl(`/api/v1/platforms/connect/google_my_business?businessId=${encodeURIComponent(businessId)}`),
    authHeaders(token)
  );
  const { authUrl } = StartOAuthResponseSchema.parse(res.data);
  const url = new URL(authUrl);
  if (url.hostname !== "accounts.google.com") {
    throw new Error("Unexpected sign-in address");
  }
  return authUrl;
}

// ADDED (Google listing choice) ----------------------------------------------------------------------

const GoogleListingSchema = z.object({
  locationName: z.string(),
  title: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  suggested: z.boolean().optional(),
});

const ChooseListingResponseSchema = z.object({
  businessId: z.number(),
  listingName: z.string().nullable().optional(),
  syncSucceeded: z.boolean(),
  reviewsImported: z.number(),
});

/** Listings the signed-in Google account manages, best match first. */
export async function fetchGoogleListings(businessId, token) {
  const res = await axios.get(buildUrl(`/api/v1/businesses/${businessId}/google/listings`), authHeaders(token));
  return z.array(GoogleListingSchema).parse(res.data);
}

/** Connect the business to the listing the owner picked and import its reviews. */
export async function chooseGoogleListing(businessId, locationName, token) {
  const res = await axios.put(
    buildUrl(`/api/v1/businesses/${businessId}/google/listing`),
    { locationName },
    authHeaders(token)
  );
  return ChooseListingResponseSchema.parse(res.data);
}

/** The page the user started connecting from (used once). Only same-app paths, never a full URL. */
export function consumeOAuthReturnPath(fallback) {
  try {
    const path = sessionStorage.getItem(OAUTH_RETURN_KEY);
    sessionStorage.removeItem(OAUTH_RETURN_KEY);
    if (path && path.startsWith("/") && !path.startsWith("//") && !path.startsWith("/connect/")) return path;
  } catch {
    // ignore
  }
  return fallback;
}
