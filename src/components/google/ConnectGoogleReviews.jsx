// ADDED (Google listing choice): what All Reviews shows when a business has no reviews, based on where its
// Google connection stands. It used to say "Start collecting reviews" even when Google simply wasn't connected.

import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { buildUrl } from "../../config/api";
import { isGoogleOAuthEnabled } from "../../api/googleApi";
import GoogleRatingCard from "./GoogleRatingCard";
import GoogleConnectionModal from "../settings/GoogleConnectionModal";
import { BTN_PRIMARY, CARD } from "../dashboard/DashboardSections";

// CHANGED (Google link or sign in): a listing linked without signing in now shows its live Google reviews here,
// read-only. hasReviews: the page already lists other reviews, so only those Google reviews are added.
const ConnectGoogleReviews = ({ business, token, hasReviews = false }) => {
  const navigate = useNavigate();
  const [state, setState] = useState({ loading: true, failed: false, google: null });
  const [showConnect, setShowConnect] = useState(false);

  const load = useCallback(async () => {
    setState({ loading: true, failed: false, google: null });
    try {
      const res = await axios.get(buildUrl(`/api/v1/platforms/business/${business.id}`), {
        headers: { Authorization: `Bearer ${token}` },
      });
      const rows = Array.isArray(res.data) ? res.data : [];
      setState({ loading: false, failed: false, google: rows.find((p) => p.platform === "GOOGLE_MY_BUSINESS") || null });
    } catch {
      setState({ loading: false, failed: true, google: null });
    }
  }, [business.id, token]);

  useEffect(() => {
    load();
  }, [load]);

  if (hasReviews && (state.loading || state.failed)) return null;
  if (state.loading) {
    return <div className="h-48 rounded-xl bg-slate-100 animate-pulse" aria-busy="true" data-testid="connect-google-skeleton" />;
  }

  const { google } = state;
  const synced = google?.connectionMethod === "OAUTH" && google.status === "ACTIVE";
  const connect = { label: "Connect Google", onClick: () => setShowConnect(true) };

  const modal = showConnect && (
    <GoogleConnectionModal
      isOpen
      business={business}
      onClose={() => setShowConnect(false)}
      onSuccess={() => {
        setShowConnect(false);
        load();
      }}
    />
  );

  if (google?.connectionMethod === "PLACES" && google.status === "ACTIVE" && !google.awaitingListing) {
    return (
      <div className="mb-6">
        <GoogleRatingCard businessId={business.id} token={token} onConnect={connect.onClick} showReplyLinks />
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-700">
          <p>
            Google shares up to 5 reviews from a linked listing.{" "}
            {isGoogleOAuthEnabled()
              ? "Sign in with Google to see them all and reply here."
              : "Seeing them all and replying here is coming soon."}
          </p>
          {isGoogleOAuthEnabled() && (
            <button type="button" className={BTN_PRIMARY} onClick={connect.onClick}>
              Sign in with Google
            </button>
          )}
        </div>
        {modal}
      </div>
    );
  }
  if (hasReviews) return null;

  let view;
  if (state.failed) {
    view = {
      title: "No reviews here yet",
      text: "We couldn't check your Google connection.",
      action: { label: "Try again", onClick: load },
    };
  } else if (google?.awaitingListing) {
    view = {
      title: "One step left",
      text: `You're signed in to Google. Choose which listing is ${business.name} to bring in its reviews.`,
      action: { label: "Choose listing", onClick: () => navigate(`/connect/google?businessId=${business.id}`) },
    };
  } else if (synced && google.lastSyncStatus === "FAILED") {
    view = {
      title: "We couldn't get your Google reviews",
      text: "Sign in to Google again and check that the right listing is chosen.",
      action: connect,
    };
  } else if (synced) {
    view = {
      title: "No reviews yet",
      text: "Google is connected. New reviews show up here within 15 minutes.",
      action: { label: "Ask for a review", onClick: () => navigate("/review-requests") },
    };
  } else {
    view = {
      title: "Connect Google to see your reviews",
      text: isGoogleOAuthEnabled()
        ? `Sign in with the Google account that manages ${business.name}, or paste its Google Maps link.`
        : `Paste the Google Maps link for ${business.name}.`,
      action: connect,
    };
  }

  return (
    <section className={`${CARD} p-12 text-center`} aria-labelledby="no-reviews-heading">
      <h2 id="no-reviews-heading" className="text-lg font-bold text-slate-900 mb-2">
        {view.title}
      </h2>
      <p className="text-slate-700 mb-6 max-w-md mx-auto">{view.text}</p>
      <button type="button" className={BTN_PRIMARY} onClick={view.action.onClick}>
        {view.action.label}
      </button>
      {/* ADDED (Google link or sign in): Facebook reviews come in through its own sign-in, in Settings */}
      <p className="mt-6 text-sm text-slate-700">
        On Facebook too?{" "}
        <button type="button" className="underline text-[#7d2ae8] min-h-[44px]" onClick={() => navigate("/settings")}>
          Connect your Page in Settings
        </button>
      </p>
      {modal}
    </section>
  );
};

export default ConnectGoogleReviews;
