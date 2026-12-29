// src/pages/GoogleListingPage.jsx
// ADDED (Google listing choice): the step after "Sign in with Google" - pick which listing this business is.
// Its own page (not a step inside the callback) so a reload, or coming back later from Settings, still works.

import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AlertCircle, MapPin } from "lucide-react";
import { useBusiness } from "../context/BusinessContext";
import {
  chooseGoogleListing,
  consumeOAuthReturnPath,
  fetchGoogleListings,
  googleApiErrorMessage,
} from "../api/googleApi";
import GoogleConnectionModal from "../components/settings/GoogleConnectionModal";
import { BTN_OUTLINE, BTN_PRIMARY, CARD } from "../components/dashboard/DashboardSections";

const SEARCH_FROM = 6; // a filter box only helps when the list is long

const GoogleListingPage = () => {
  const { businesses, refreshBusinesses } = useBusiness();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const businessId = Number(params.get("businessId"));
  const business = businesses.find((b) => b.id === businessId);

  const [listings, setListings] = useState(null); // null = loading
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState("");
  const [selected, setSelected] = useState(null);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState(null);
  const [showSignIn, setShowSignIn] = useState(false);

  const load = useCallback(async () => {
    if (!businessId) return;
    setError(null);
    setListings(null);
    try {
      const found = await fetchGoogleListings(businessId);
      setListings(found);
      // Pre-select only a clear match; otherwise the owner decides
      const suggested = found.filter((l) => l.suggested);
      setSelected(suggested.length === 1 ? suggested[0].locationName : null);
    } catch (err) {
      setListings([]);
      setError(googleApiErrorMessage(err, "We couldn't load your Google listings. Try again."));
    }
    // No session token here: a mid-choice token refresh would reload the list and drop the selection
  }, [businessId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleConnect = async () => {
    setSaving(true);
    setError(null);
    try {
      setResult(await chooseGoogleListing(businessId, selected));
      refreshBusinesses();
    } catch (err) {
      setError(googleApiErrorMessage(err, "We couldn't connect that listing. Try again."));
    } finally {
      setSaving(false);
    }
  };

  const name = business?.name || "this business";
  const query = filter.trim().toLowerCase();
  const visible = (listings || []).filter((l) =>
    `${l.title || ""} ${l.address || ""}`.toLowerCase().includes(query)
  );

  if (!businessId) {
    return (
      <div className="max-w-xl mx-auto px-4 py-8">
        <p className="text-slate-700 mb-4">Pick a business first, then connect Google.</p>
        <button type="button" className={BTN_PRIMARY} onClick={() => navigate("/dashboard")}>
          Go to dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-xl mx-auto px-4 py-8">
        <section className={`${CARD} p-6`} aria-labelledby="listing-heading">
          {result ? (
            <div role="status">
              <h1 id="listing-heading" className="text-2xl font-bold text-slate-900 mb-2">
                Google is connected
              </h1>
              <p className="text-slate-700 mb-6">
                {result.syncSucceeded
                  ? `Your ${result.listingName} listing is linked. We brought in ${result.reviewsImported} ${
                      result.reviewsImported === 1 ? "review" : "reviews"
                    }.`
                  : `Your ${result.listingName} listing is linked. We couldn't bring in your reviews yet, so we'll keep trying every 15 minutes.`}
              </p>
              <div className="flex flex-wrap gap-3">
                <button type="button" className={BTN_PRIMARY} onClick={() => navigate("/reviews")}>
                  See my reviews
                </button>
                <button type="button" className={BTN_OUTLINE} onClick={() => navigate(consumeOAuthReturnPath("/dashboard"))}>
                  Done
                </button>
              </div>
            </div>
          ) : (
            <>
              <h1 id="listing-heading" className="text-2xl font-bold text-slate-900 mb-2">
                Which listing is {name}?
              </h1>
              <p className="text-sm text-slate-500 mb-6">
                These are the listings your Google account manages. We'll bring in reviews from the one you pick.
              </p>

              {error && (
                <div role="alert" className="mb-4 flex items-start gap-3 text-sm text-slate-900">
                  <AlertCircle size={20} className="text-red-500 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              {listings === null && (
                <div className="space-y-2" aria-busy="true" data-testid="listings-skeleton">
                  <span className="sr-only">Loading your listings</span>
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="h-16 rounded-lg bg-slate-100 animate-pulse" />
                  ))}
                </div>
              )}

              {listings?.length === 0 && !error && (
                <p className="text-sm text-slate-700 mb-4">
                  This Google account doesn't manage any listings. Sign in with the account you use for your Google
                  Business Profile.
                </p>
              )}

              {listings?.length >= SEARCH_FROM && (
                <div className="mb-4">
                  <label htmlFor="listing-filter" className="block text-sm font-medium text-gray-700 mb-1">
                    Find a listing
                  </label>
                  <input
                    id="listing-filter"
                    type="search"
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    className="w-full min-h-[44px] px-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              )}

              {listings?.length > 0 && (
                <fieldset disabled={saving} className="space-y-2 max-h-[50vh] overflow-y-auto p-1">
                  <legend className="sr-only">Your Google listings</legend>
                  {visible.map((l) => (
                    <label
                      key={l.locationName}
                      className={`flex items-start gap-3 p-4 rounded-lg border cursor-pointer focus-within:ring-2 focus-within:ring-purple-500 ${
                        selected === l.locationName ? "border-[#7d2ae8] bg-purple-50" : "border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      <input
                        type="radio"
                        name="google-listing"
                        value={l.locationName}
                        checked={selected === l.locationName}
                        onChange={() => setSelected(l.locationName)}
                        className="mt-1 accent-[#7d2ae8]"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block font-bold text-slate-900">{l.title || "Unnamed listing"}</span>
                        <span className="flex items-center gap-1 text-sm text-slate-500">
                          <MapPin size={16} className="shrink-0" aria-hidden="true" />
                          {l.address || "No public address"}
                        </span>
                      </span>
                      {l.suggested && <span className="text-sm font-medium text-[#7d2ae8]">Best match</span>}
                    </label>
                  ))}
                  {visible.length === 0 && <p className="text-sm text-slate-500">No listings match "{filter}".</p>}
                </fieldset>
              )}

              <div className="mt-6 flex flex-wrap gap-3">
                {listings?.length > 0 && (
                  <button type="button" className={BTN_PRIMARY} disabled={!selected || saving} onClick={handleConnect}>
                    {saving ? "Bringing in your reviews..." : "Connect this listing"}
                  </button>
                )}
                {error && listings?.length === 0 && (
                  <button type="button" className={BTN_PRIMARY} onClick={load}>
                    Try again
                  </button>
                )}
                {listings !== null && (
                  <button type="button" className={BTN_OUTLINE} disabled={saving} onClick={() => setShowSignIn(true)}>
                    Use another Google account
                  </button>
                )}
              </div>
            </>
          )}
        </section>
      </div>

      {showSignIn && (
        <GoogleConnectionModal
          isOpen
          business={business || { id: businessId }}
          onClose={() => setShowSignIn(false)}
          onSuccess={() => navigate("/dashboard")}
        />
      )}
    </div>
  );
};

export default GoogleListingPage;
