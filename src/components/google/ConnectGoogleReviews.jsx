// ADDED (Google listing choice): what All Reviews shows when a business has no reviews, based on where its
// Google connection stands. It used to say "Start collecting reviews" even when Google simply wasn't connected.

import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { buildUrl } from "../../config/api";
import { isGoogleOAuthEnabled } from "../../api/googleApi";
import GoogleConnectionModal from "../settings/GoogleConnectionModal";
import { BTN_PRIMARY, CARD } from "../dashboard/DashboardSections";

const ConnectGoogleReviews = ({ business, token }) => {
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

  if (state.loading) {
    return <div className="h-48 rounded-xl bg-slate-100 animate-pulse" aria-busy="true" data-testid="connect-google-skeleton" />;
  }

  const { google } = state;
  const synced = google?.connectionMethod === "OAUTH" && google.status === "ACTIVE";
  const connect = { label: "Connect Google", onClick: () => setShowConnect(true) };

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
  } else if (google?.connectionMethod === "PLACES" && !isGoogleOAuthEnabled()) {
    view = {
      title: "Google reviews can't be shown here yet",
      text: "Your listing is linked, so your rating is on the dashboard. Bringing in reviews and replying needs Google sign-in, which isn't available yet.",
      action: { label: "Go to dashboard", onClick: () => navigate("/dashboard") },
    };
  } else {
    view = {
      title: "Connect Google to see your reviews",
      text: isGoogleOAuthEnabled()
        ? `Sign in with the Google account that manages ${business.name}, then choose its listing. You can reply from here.`
        : `Link the Google listing for ${business.name}.`,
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
      {showConnect && (
        <GoogleConnectionModal
          isOpen
          business={business}
          onClose={() => setShowConnect(false)}
          onSuccess={() => {
            setShowConnect(false);
            load();
          }}
        />
      )}
    </section>
  );
};

export default ConnectGoogleReviews;
