// src/components/settings/GoogleConnectionModal.jsx
// Modal for connecting a Google Business Profile listing.
//
// CHANGED (Google sync, Places phase):
// - Primary flow is now "Is this your business?": we search Google by the business's name + address and
//   the owner picks their listing. That stores the real Place ID (POST /google/connect), so review links
//   always open Google's "write a review" box and the dashboard can show the live Google rating.
// - Pasting a Maps or g.page link is kept as a fallback. It no longer sends facebookPageUrl/yelpPageUrl as
//   null (that used to wipe the business's Facebook and Yelp links).
// - "Sign in with Google" stays disabled until Google approves Business Profile API access.
// CHANGED (Google OAuth): Business Profile API access is approved. "Sign in with Google" now starts the real
//   OAuth flow (full review sync + replies) when isGoogleOAuthEnabled() - off for everyone until Google
//   verifies the app, because only Google "test users" can sign in before that.
// CHANGED (Google link or sign in): both ways to link are offered side by side - sign in, or paste the listing's
//   Google Maps link. Searching by name is the way out for people who don't have the link.

import React, { useCallback, useEffect, useRef, useState } from "react";
import { X, ArrowLeft, AlertCircle, CheckCircle, Search, MapPin, CornerDownLeft } from "lucide-react";
import axios from "axios";
import { buildUrl } from "../../config/api";
import {
  searchGooglePlaces,
  connectGooglePlace,
  googleApiErrorMessage,
  // ADDED (Google OAuth)
  isGoogleOAuthEnabled,
  startGoogleOAuth,
  OAUTH_RETURN_KEY,
} from "../../api/googleApi";

// ADDED (Google link or sign in): Google's own colours, for the two main options
const GoogleColorLogo = ({ className = "w-6 h-6" }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
  </svg>
);

const LINK_EXAMPLES = [
  "https://maps.app.goo.gl/AbCd1234",
  "https://www.google.com/maps/place/Your+Business",
  "https://g.page/r/AbCd1234/review",
];

// Same check as before: accept Google Maps links and g.page review links for the fallback
const isGoogleLink = (url) =>
  url.includes("google.com/maps") ||
  url.includes("goo.gl/maps") ||
  url.includes("maps.app.goo.gl") ||
  url.includes("g.page/");

const GoogleConnectionModal = ({ isOpen, onClose, business, onSuccess }) => {
  const defaultQuery = [business?.name, business?.address].filter(Boolean).join(" ");

  const [query, setQuery] = useState(defaultQuery);
  const [searching, setSearching] = useState(false);
  const [candidates, setCandidates] = useState(null); // null = not searched yet
  const [connectingId, setConnectingId] = useState(null);
  const [showExamples, setShowExamples] = useState(false); // ADDED (Google link or sign in)
  const [googleMapsUrl, setGoogleMapsUrl] = useState("");
  const [savingLink, setSavingLink] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [startingOAuth, setStartingOAuth] = useState(false); // ADDED (Google OAuth)
  const oauthEnabled = isGoogleOAuthEnabled(); // ADDED (Google OAuth)
  const searchInputRef = useRef(null);
  // ADDED (Google listing choice): with Google sign-in on, finding the listing by name is only a fallback
  const [showNameSearch, setShowNameSearch] = useState(false);
  const searchVisible = showNameSearch; // CHANGED (Google link or sign in)

  // ADDED (Google OAuth): leave for Google's sign-in page; OAuthCallbackPage finishes the connection
  const handleGoogleSignIn = async () => {
    if (!business?.id) return;
    setError(null);
    setStartingOAuth(true);
    try {
      const authUrl = await startGoogleOAuth(business.id);
      try {
        sessionStorage.setItem(OAUTH_RETURN_KEY, window.location.pathname);
      } catch {
        // ignore: the callback page has a default
      }
      window.location.assign(authUrl);
    } catch (err) {
      setStartingOAuth(false);
      setError(googleApiErrorMessage(err, "We couldn't start Google sign-in. Please try again."));
    }
  };

  const runSearch = useCallback(
    async (q) => {
      if (!business?.id) return;
      setError(null);
      setSearching(true);
      try {
        const results = await searchGooglePlaces(business.id, q);
        setCandidates(results);
      } catch (err) {
        setCandidates([]);
        setError(googleApiErrorMessage(err, "We couldn't search Google right now. Try again, or paste your link above."));
      } finally {
        setSearching(false);
      }
    },
    [business?.id]
  );

  // Search automatically when the modal opens, using the business's name + address
  useEffect(() => {
    // CHANGED (Google listing choice): only when the search is showing
    if (isOpen && business?.id && searchVisible) {
      setQuery(defaultQuery);
      runSearch(defaultQuery);
      setTimeout(() => searchInputRef.current?.focus(), 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, business?.id, searchVisible]);

  const finish = () => {
    setSuccess(true);
    setTimeout(() => onSuccess?.(), 1500);
  };

  const handlePick = async (placeId) => {
    setError(null);
    setConnectingId(placeId);
    try {
      await connectGooglePlace(business.id, placeId);
      finish();
    } catch (err) {
      setError(googleApiErrorMessage(err, "Failed to connect that listing. Please try again."));
    } finally {
      setConnectingId(null);
    }
  };

  // Paste a Google Maps / g.page link
  const handleSaveLink = async (e) => {
    e?.preventDefault();
    setError(null);
    if (!googleMapsUrl.trim()) {
      setError("Please paste your Google Maps or g.page link.");
      return;
    }
    if (!isGoogleLink(googleMapsUrl)) {
      setError("That doesn't look like a Google Maps link. Please check and try again.");
      return;
    }
    setSavingLink(true);
    try {
      const res = await axios.put(
        buildUrl(`/api/v1/businesses/${business.id}/review-platforms`),
        {
          // CHANGED: only send the Google field. Omitting facebookPageUrl / yelpPageUrl leaves them unchanged.
          googlePlaceId: null, // backend extracts or looks it up when it can
          googleReviewShortUrl: googleMapsUrl.trim(),
        },
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );

      // CHANGED (SAB fix): saving the link only connects Google if the backend matched it to a real listing
      // (Place ID). Then we finish the connection like the search flow does. If it couldn't, say so honestly -
      // this used to show "connected" while nothing was connected.
      const placeId = res?.data?.googlePlaceId;
      if (placeId && !placeId.startsWith("gpage_")) {
        await connectGooglePlace(business.id, placeId);
        finish();
      } else {
        setError(
          "We saved your link, so review requests will point customers to it. But we couldn't match it to a " +
            "Google listing, so your reviews won't show yet. Pick your business below instead."
        );
        setShowNameSearch(true); // ADDED (Google link or sign in)
      }
    } catch (err) {
      setError(googleApiErrorMessage(err, "Failed to save your Google link. Please try again."));
    } finally {
      setSavingLink(false);
    }
  };

  if (!isOpen) return null;

  const busy = searching || connectingId !== null || savingLink || success;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60">
      <div
        className="bg-white rounded-xl shadow-2xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="google-connect-title"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <button
            onClick={onClose}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            <span className="font-medium">Back</span>
          </button>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5 text-gray-500" aria-hidden="true" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {/* CHANGED (Google link or sign in): two clear options, sign in or paste the link */}
          <h2 id="google-connect-title" className="text-2xl font-bold text-center mb-6">
            How would you like to link your Google listing?
          </h2>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={!oauthEnabled || startingOAuth || busy}
            aria-describedby="google-sign-in-help"
            className="relative w-full min-h-[52px] bg-black text-white font-medium rounded-full py-3 px-14 hover:bg-gray-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <GoogleColorLogo className="w-7 h-7 absolute left-4 top-1/2 -translate-y-1/2" />
            {startingOAuth ? "Opening Google..." : "Sign in with Google"}
          </button>
          <p id="google-sign-in-help" className="text-sm text-gray-600 text-center mt-3">
            {oauthEnabled
              ? "See all your Google reviews and reply to them from Reputul."
              : "Coming soon: see all your Google reviews and reply to them from Reputul."}
          </p>

          <div className="flex items-center gap-4 my-6" role="separator">
            <span className="flex-1 border-t border-gray-300" />
            <span className="text-gray-900">OR</span>
            <span className="flex-1 border-t border-gray-300" />
          </div>

          <form onSubmit={handleSaveLink} className="text-center" noValidate>
            <label htmlFor="google-link" className="sr-only">
              Google Business Profile link
            </label>
            <div className="relative">
              <GoogleColorLogo className="w-7 h-7 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                id="google-link"
                type="url"
                placeholder="Paste your Google Maps link"
                value={googleMapsUrl}
                onChange={(e) => setGoogleMapsUrl(e.target.value)}
                className="w-full min-h-[52px] pl-14 pr-5 py-3 border border-gray-500 rounded-full focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                disabled={savingLink || success}
              />
            </div>
            {/* A real button, so it also works on phones */}
            <button
              type="submit"
              disabled={savingLink || success || !googleMapsUrl.trim()}
              className="mt-2 min-h-[44px] px-4 inline-flex items-center gap-2 text-sm font-semibold text-purple-700 rounded-lg hover:bg-purple-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 disabled:text-gray-500 disabled:hover:bg-transparent"
            >
              {savingLink ? "Linking..." : "Link listing"}
              <CornerDownLeft className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
          <p className="text-sm text-gray-600 text-center mt-2">
            We'll show your rating and up to 5 reviews, the most Google shares from a link. You'll reply to them on Google.
          </p>

          <div className="flex flex-wrap justify-center gap-x-6 mt-3">
            <button
              type="button"
              onClick={() => setShowExamples((v) => !v)}
              aria-expanded={showExamples}
              className="text-sm text-gray-900 underline min-h-[44px]"
            >
              See link examples
            </button>
            <button
              type="button"
              onClick={() => setShowNameSearch((v) => !v)}
              aria-expanded={showNameSearch}
              className="text-sm text-gray-900 underline min-h-[44px]"
            >
              Search by name instead
            </button>
          </div>

          {showExamples && (
            <div className="mt-2 mb-4 bg-gray-50 rounded-lg p-4 text-sm text-gray-700">
              <p className="mb-2">On Google Maps, open your business, tap Share, then copy the link. It looks like one of these:</p>
              <ul className="space-y-1 break-all">
                {LINK_EXAMPLES.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
            </div>
          )}

          {searchVisible && (
          <>
          {/* Search */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runSearch(query);
            }}
            className="flex gap-2 mb-4"
            role="search"
          >
            <label htmlFor="google-search" className="sr-only">
              Business name and city
            </label>
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" aria-hidden="true" />
              <input
                id="google-search"
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Business name and city"
                className="w-full pl-9 pr-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                disabled={busy}
              />
            </div>
            <button
              type="submit"
              disabled={busy || !query.trim()}
              className="px-4 py-2.5 rounded-lg bg-gray-900 text-white font-medium disabled:opacity-50"
            >
              Search
            </button>
          </form>

          {/* Results */}
          <div aria-live="polite" aria-busy={searching}>
            {searching && (
              <ul className="space-y-2" aria-hidden="true" data-testid="google-search-skeleton">
                {[0, 1, 2].map((i) => (
                  <li key={i} className="h-16 rounded-lg bg-gray-100 animate-pulse" />
                ))}
              </ul>
            )}

            {!searching && candidates && candidates.length === 0 && !error && (
              <p className="text-sm text-gray-600 bg-gray-50 rounded-lg p-3">
                No Google listings matched. Try your business name plus your city, or paste your link above.
              </p>
            )}

            {!searching && candidates && candidates.length > 0 && (
              <ul className="space-y-2">
                {candidates.map((c) => (
                  <li key={c.placeId} className="border border-gray-200 rounded-lg p-3 flex items-start gap-3">
                    <MapPin className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" aria-hidden="true" />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 truncate">{c.name}</p>
                      <p className="text-sm text-gray-600 truncate">{c.formattedAddress}</p>
                      {c.googleMapsUri && (
                        <a
                          href={c.googleMapsUri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-blue-600 hover:underline"
                        >
                          View on Google Maps
                        </a>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handlePick(c.placeId)}
                      disabled={busy}
                      className="px-3 py-1.5 rounded-lg bg-[#7d2ae8] text-white text-sm font-medium hover:bg-[#6b21d1] disabled:opacity-50 whitespace-nowrap"
                      aria-label={`This is my business: ${c.name}`}
                    >
                      {connectingId === c.placeId ? "Connecting..." : "This is me"}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          </>
          )}

          {/* Error / success */}
          {error && (
            <div role="alert" className="mt-4 bg-red-50 border border-red-200 rounded-lg p-3 flex items-start gap-2">
              <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" aria-hidden="true" />
              <p className="text-sm text-red-800">{error}</p>
            </div>
          )}
          {success && (
            <div role="status" className="mt-4 bg-green-50 border border-green-200 rounded-lg p-3 flex items-start gap-2">
              <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" aria-hidden="true" />
              <p className="text-sm text-green-800">Google listing connected!</p>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default GoogleConnectionModal;
