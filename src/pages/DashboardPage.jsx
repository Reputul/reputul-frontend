import React, { useEffect, useState, useCallback, useMemo } from "react"; // CHANGED (dashboard redesign): useMemo
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import { useBusiness } from "../context/BusinessContext";
import { useNavigate } from "react-router-dom";
// ADDED (plan limits)
import { getPlanLimitError, notifyPlanChanged } from "../api/planApi";
import { buildUrl, API_ENDPOINTS } from "../config/api";
// CHANGED (dashboard redesign): only the icons the new layout uses
import { AlertCircle, Plus, Send } from "lucide-react"; // CHANGED (dashboard friendly style): AlertCircle

// Components
// CHANGED (dashboard redesign): BusinessHeader, KeyMetricsGrid and LatestReviewsList are replaced on this page by
// DashboardSections (DESIGN.md "Inbox" recipe). The component files are left in place.
import ReviewManageModal from "../components/ReviewManageModal";
import {
  StatTiles,
  StatTilesSkeleton,
  SetupChecklist,
  WaitingOnYou,
  ReviewRowsSkeleton,
  Card,
  ReviewsOverTime,
  RatingBreakdown,
  BySource,
  RequestsCard,
  RecentReviews,
  PeriodPicker,
  CARD,
  BTN_PRIMARY,
  BTN_OUTLINE,
} from "../components/dashboard/DashboardSections";
import { computeDashboardStats, friendlyAge, requestFunnel, sourceLabel } from "../components/dashboard/dashboardStats";
import GoogleRatingCard from "../components/google/GoogleRatingCard"; // ADDED (Google sync)
import GoogleConnectionModal from "../components/settings/GoogleConnectionModal"; // ADDED (Google listing choice)
import ReputationSummaryCard from "../components/dashboard/ReputationSummaryCard"; // ADDED (ai-summary)

// Modals
import { friendlyError } from "../utils/friendlyError"; // ADDED (popups)
import AddBusinessModal from "../components/dashboard/modals/AddBusinessModal";
import EditBusinessModal from "../components/dashboard/modals/EditBusinessModal";
// CHANGED (ask for review): the email-only RequestReviewsModal is replaced by the shared Ask form (text, email or both,
// now or later). The old modal's file is left in place.
import AskForReviewModal from "../components/ask/AskForReviewModal";

// Helper function
const getBestGoogleReviewUrl = (business) => {
  if (business?.googleReviewUrl) return business.googleReviewUrl;
  if (business?.googleReviewShortUrl) return business.googleReviewShortUrl;
  if (business?.googleSearchUrl) return business.googleSearchUrl;
  return null;
};

const DashboardPage = () => {
  const { token } = useAuth(); // CHANGED (dashboard original style): no greeting, so no user
  const { selectedBusiness, businesses, refreshBusinesses, selectBusiness } = useBusiness(); // CHANGED: selectBusiness
  const navigate = useNavigate();

  // State
  // CHANGED (dashboard redesign): the tiles are computed from the review list (per business) instead of the
  // org-wide /dashboard/metrics + review-summary calls; request stats feed the funnel and setup checklist.
  const [requestStats, setRequestStats] = useState(null);
  const [requestStatsLoading, setRequestStatsLoading] = useState(true);
  const [requestStatsError, setRequestStatsError] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewsError, setReviewsError] = useState(null);
  const [days, setDays] = useState(30); // ADDED (dashboard redesign): period picker, 7 / 30 / 90 days
  const [openReview, setOpenReview] = useState(null); // ADDED (dashboard redesign): reply modal
  // ADDED (ai-summary): reputation check-up
  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState(null);

  // Modals
  const [showAddBusiness, setShowAddBusiness] = useState(false);
  const [showRequestReviews, setShowRequestReviews] = useState(false);
  const [showConnectGoogle, setShowConnectGoogle] = useState(false); // ADDED (Google listing choice)
  const [editingBusiness, setEditingBusiness] = useState(null);

  // Form States
  const [newBusiness, setNewBusiness] = useState({
    name: "",
    industry: "",
    phone: "",
    website: "",
    address: "",
  });
  const [editBusinessData, setEditBusinessData] = useState({
    name: "",
    industry: "",
    phone: "",
    website: "",
    address: "",
  });

  // --- DATA FETCHING ---
  // CHANGED (dashboard redesign): was fetchDashboardData (metrics + review summary)
  const fetchDashboardData = useCallback(async () => {
    if (!token || !selectedBusiness) {
      setRequestStatsLoading(false);
      return;
    }
    try {
      setRequestStatsLoading(true);
      setRequestStatsError(null);
      const res = await axios.get(buildUrl(API_ENDPOINTS.REVIEW_REQUESTS.STATS), {
        headers: { Authorization: `Bearer ${token}` },
      });
      setRequestStats(res.data || null);
    } catch (err) {
      // No request bodies or tokens in logs (CLAUDE.md): log the error class only
      console.error("Request stats fetch failed", err?.name);
      setRequestStats(null);
      setRequestStatsError(err?.response?.data?.error || "Couldn't load request stats. Refresh to try again.");
    } finally {
      setRequestStatsLoading(false);
    }
  }, [token, selectedBusiness]);

  const fetchReviews = useCallback(async () => {
    if (!token || !selectedBusiness) return;
    try {
      setReviewsLoading(true);
      setReviewsError(null); // ADDED (dashboard redesign)
      const response = await axios.get(
        buildUrl(API_ENDPOINTS.REVIEWS.BY_BUSINESS(selectedBusiness.id)),
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setReviews(Array.isArray(response.data) ? response.data : []); // CHANGED (dashboard redesign): guard non-arrays
    } catch (err) {
      setReviews([]);
      // ADDED (dashboard redesign): show the failure instead of an empty dashboard
      setReviewsError(err?.response?.data?.error || "Couldn't load your reviews. Refresh to try again.");
    } finally {
      setReviewsLoading(false);
    }
  }, [token, selectedBusiness]);

  // ADDED (ai-summary): summary + top priority. The server caches it, so refetching after a reply is cheap.
  const fetchSummary = useCallback(async () => {
    if (!token || !selectedBusiness) return;
    try {
      setSummaryLoading(true);
      setSummaryError(null);
      const res = await axios.get(buildUrl(API_ENDPOINTS.INSIGHTS.SUMMARY(selectedBusiness.id)), {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSummary(res.data || null);
    } catch (err) {
      console.error("Reputation summary fetch failed", err?.name);
      setSummary(null);
      setSummaryError(err?.response?.data?.error || "Couldn't load your reputation check-up.");
    } finally {
      setSummaryLoading(false);
    }
  }, [token, selectedBusiness]);

  useEffect(() => {
    if (selectedBusiness) {
      fetchDashboardData();
      fetchReviews();
      fetchSummary(); // ADDED (ai-summary)
    }
  }, [selectedBusiness, fetchDashboardData, fetchReviews, fetchSummary]);

  // ADDED (dashboard redesign): everything the tiles, lists and charts show
  const stats = useMemo(() => computeDashboardStats(reviews, days), [reviews, days]);

  // --- HANDLERS (Business CRUD & Requests) ---
  // (Keeping logic identical to your original code, just shortened for brevity in this display)
  const handleBusinessChange = (e) =>
    setNewBusiness((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  // ADDED (popups): business form errors and plan limits show inside the modals instead of browser popups
  const [businessError, setBusinessError] = useState("");
  const [businessBlocked, setBusinessBlocked] = useState(null);
  const [editBusinessError, setEditBusinessError] = useState("");
  useEffect(() => {
    if (showAddBusiness) {
      setBusinessError("");
      setBusinessBlocked(null);
    }
  }, [showAddBusiness]);

  const handleCreateBusiness = async (e) => {
    e.preventDefault();
    setBusinessError(""); // ADDED (popups)
    setBusinessBlocked(null);
    try {
      const created = await axios.post(buildUrl(API_ENDPOINTS.BUSINESS.LIST), newBusiness, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setNewBusiness({
        name: "",
        industry: "",
        phone: "",
        website: "",
        address: "",
      });
      setShowAddBusiness(false);
      // ADDED: switch to the new business. The dashboard used to stay on the old one, so the next step
      // (Connect Google) was easy to do on the wrong business.
      if (created?.data?.id) {
        selectBusiness(created.data);
        setShowConnectGoogle(true); // ADDED (Google link or sign in): go straight to linking its listing
      }
      refreshBusinesses();
      notifyPlanChanged(); // ADDED (plan limits)
    } catch (err) {
      // ADDED (plan limits): location limit or ended trial -> offer the pricing page
      // CHANGED (popups): UpgradePrompt and an inline error in the modal instead of browser popups
      const blocked = getPlanLimitError(err);
      if (blocked) {
        setBusinessBlocked(blocked);
        return;
      }
      setBusinessError(friendlyError(err, "Couldn't add your business. Check the details and try again."));
    }
  };

  const handleEditBusiness = (business) => {
    setEditingBusiness(business.id);
    setEditBusinessData({ ...business });
    setEditBusinessError(""); // ADDED (popups)
  };

  const handleUpdateBusiness = async (e) => {
    e.preventDefault();
    try {
      await axios.put(
        buildUrl(API_ENDPOINTS.BUSINESS.BY_ID(editingBusiness)),
        editBusinessData,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setEditingBusiness(null);
      refreshBusinesses();
      fetchDashboardData();
    } catch (err) {
      // CHANGED (popups): inline in the edit modal instead of a browser alert
      setEditBusinessError(friendlyError(err, "Couldn't save your business details. Try again."));
    }
  };


  // --- RENDER ---

  // 1. Loading State
  // CHANGED (dashboard redesign): skeleton tiles instead of a full-page spinner (DESIGN.md, Loading)
  if (!selectedBusiness && businesses.length > 0) {
    return (
      <div className="min-h-screen bg-slate-50" aria-busy="true">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
          <div className="h-8 w-64 bg-slate-200 rounded-lg animate-pulse" />
          <StatTilesSkeleton />
        </div>
      </div>
    );
  }

  // 2. Empty State
  // CHANGED (dashboard original style): the pre-redesign empty state look
  if (!selectedBusiness && businesses.length === 0) {
    return (
      <>
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-2xl shadow-xl border border-slate-100 p-10 text-center">
            <div className="w-16 h-16 bg-purple-100 rounded-2xl flex items-center justify-center mx-auto mb-6 text-[#7d2ae8]">
              <Plus size={32} aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900 mb-2">Welcome to Reputul</h1>
            <p className="text-slate-500 mb-8">
              Add your business to start asking for reviews. It takes about 10 minutes to get set up.
            </p>
            <button
              type="button"
              onClick={() => setShowAddBusiness(true)}
              className={`${BTN_PRIMARY} w-full py-3`}
            >
              Add your business
            </button>
          </div>
        </div>
        <AddBusinessModal
          showAddBusiness={showAddBusiness}
          setShowAddBusiness={setShowAddBusiness}
          newBusiness={newBusiness}
          handleBusinessChange={handleBusinessChange}
          handleCreateBusiness={handleCreateBusiness}
          error={businessError}
          blocked={businessBlocked}
        />
      </>
    );
  }

  // 3. Main Dashboard
  // CHANGED (dashboard redesign): DESIGN.md "Inbox" recipe plus what competitor dashboards show (NiceJob, Podium,
  // Birdeye, GatherUp, BrightLocal): rating, new reviews vs the previous period, reply rate and time, reviews
  // waiting on a reply, reviews by month, star breakdown, per-site breakdown, request funnel, latest reviews.
  const googleLink = getBestGoogleReviewUrl(selectedBusiness);
  const openAsk = () => {
    setShowRequestReviews(true); // CHANGED (ask for review)
  };

  const funnel = requestFunnel(requestStats);
  const googleConnected = Boolean(selectedBusiness?.googlePlaceId || googleLink);
  const sentFirst = Boolean(funnel) || stats.totalReviews > 0;
  const setupSteps = [
    { key: "business", label: "Add your business", done: true },
    {
      key: "google",
      label: "Connect Google",
      help: "So we can pull in your reviews and build your review link.",
      done: googleConnected,
      action: (
        <button
          type="button"
          onClick={() => setShowConnectGoogle(true)} // CHANGED: was the Zapier / API keys page
          className={`${BTN_PRIMARY} h-11 w-full sm:w-auto`}
        >
          Connect Google
        </button>
      ),
    },
    {
      key: "request",
      label: "Send your first request",
      help: "Text or email a recent customer and ask how you did.",
      done: sentFirst,
      action: (
        <button
          type="button"
          onClick={openAsk}
          className={`${BTN_PRIMARY} h-11 w-full sm:w-auto`}
        >
          Send a request
        </button>
      ),
    },
  ];
  const setupDone = setupSteps.every((step) => step.done);

  // ADDED (ai-summary): the check-up's button goes straight to the fix
  const handleSummaryAction = (action) => {
    if (action === "connect_google") {
      setShowConnectGoogle(true); // CHANGED: was the Zapier / API keys page
    } else if (action === "reply") {
      // Unhappy reviews first, then the oldest waiting
      const waiting = stats.waiting || [];
      const first = waiting.find((r) => Number(r.rating) <= 3) || waiting[0];
      if (first) setOpenReview(first);
      else document.getElementById("waiting-heading")?.scrollIntoView({ behavior: "smooth" });
    } else {
      openAsk();
    }
  };
  const loadingAny = reviewsLoading || requestStatsLoading;
  const sources = [...new Set(reviews.map((r) => sourceLabel(r.source)))].filter((s) => s !== "Added by you");

  // CHANGED (dashboard original style): business name as the title again, sync line under it (no greeting or logo)
  const subline = [
    `Last ${days} days`,
    stats.lastSynced
      ? `synced ${friendlyAge(stats.lastSynced)}`
      : sources.length > 0
        ? `reviews from ${sources.join(", ")}`
        : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Header: business name, period and the one primary action */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold text-slate-900">{selectedBusiness.name}</h1>
            <p className="text-slate-500 text-sm flex items-center gap-2 mt-1">
              <span
                className={`w-2 h-2 rounded-full ${googleConnected ? "bg-green-500" : "bg-orange-500"}`}
                aria-hidden="true"
              />
              {subline}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <PeriodPicker value={days} onChange={setDays} />
            <button type="button" onClick={() => setShowAddBusiness(true)} className={BTN_OUTLINE}>
              Add business
            </button>
            <button type="button" onClick={openAsk} className={BTN_PRIMARY}>
              <Send size={16} aria-hidden="true" />
              Ask for a review
            </button>
          </div>
        </header>

        {reviewsError && (
          <div role="alert" className={`${CARD} px-5 py-4 flex flex-wrap items-center gap-3 text-sm text-slate-900`}>
            <AlertCircle size={20} strokeWidth={2} className="text-red-500 shrink-0" aria-hidden="true" />
            <span className="flex-1">{reviewsError}</span>
            <button type="button" onClick={fetchReviews} className={BTN_OUTLINE}>
              Try again
            </button>
          </div>
        )}

        {/* ADDED (ai-summary): reputation check-up. New accounts see the setup checklist instead. */}
        {(loadingAny || setupDone) && (
          <ReputationSummaryCard
            summary={summary}
            loading={summaryLoading || loadingAny}
            error={summaryError}
            onRetry={fetchSummary}
            onAction={handleSummaryAction}
          />
        )}

        {/* New accounts: the checklist replaces the tiles until setup is done */}
        {loadingAny ? (
          <StatTilesSkeleton />
        ) : !setupDone ? (
          <SetupChecklist steps={setupSteps} />
        ) : (
          <StatTiles stats={stats} days={days} />
        )}

        {/* The first job: reviews waiting on a reply */}
        {reviewsLoading ? (
          <Card padded={false} title="Waiting on you" labelledBy="waiting-skeleton-heading">
            <ReviewRowsSkeleton />
          </Card>
        ) : (
          !reviewsError &&
          stats.totalReviews > 0 && (
            <WaitingOnYou
              waiting={stats.waiting}
              lastReplied={stats.lastReplied}
              onReply={setOpenReview}
              onAsk={openAsk}
            />
          )
        )}

        {/* Trends and breakdowns */}
        {!reviewsLoading && stats.totalReviews > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ReviewsOverTime months={stats.months} />
            <RatingBreakdown
              distribution={stats.distribution}
              total={stats.totalReviews}
              lowRated={stats.lowRatedInPeriod}
              days={days}
            />
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <RequestsCard
            funnel={funnel}
            loading={requestStatsLoading}
            error={requestStatsError}
            reviewLink={googleLink}
            multiLocation={businesses.length > 1}
            onAsk={openAsk}
          />
          {!reviewsLoading && <BySource rows={stats.bySource} days={days} />}
        </div>

        {!reviewsLoading && <RecentReviews reviews={stats.recent} onOpen={setOpenReview} />}

        {/* ADDED (Google sync): live Google rating + latest reviews (Places API, never stored) */}
        <GoogleRatingCard key={selectedBusiness?.id} businessId={selectedBusiness?.id} token={token} onConnect={() => setShowConnectGoogle(true)} />
      </div>

      {/* ADDED (dashboard redesign): reply from the dashboard */}
      <ReviewManageModal
        review={openReview}
        isOpen={Boolean(openReview)}
        onClose={() => setOpenReview(null)}
        businessName={selectedBusiness?.name}
        business={selectedBusiness}
        // CHANGED (ai-summary): also refresh the check-up, whose priority may change after a reply
        onReplyPosted={(reviewId, text) => {
          setReviews((prev) =>
            prev.map((r) =>
              r.id === reviewId ? { ...r, platformResponse: text, platformResponseAt: new Date().toISOString() } : r
            )
          );
          fetchSummary();
        }}
      />

      {/* ADDED (Google listing choice): connect without leaving the dashboard */}
      {showConnectGoogle && (
        <GoogleConnectionModal
          isOpen
          business={selectedBusiness}
          onClose={() => setShowConnectGoogle(false)}
          onSuccess={() => {
            setShowConnectGoogle(false);
            refreshBusinesses();
          }}
        />
      )}

      {/* Modals */}
      <AddBusinessModal
        showAddBusiness={showAddBusiness}
        setShowAddBusiness={setShowAddBusiness}
        newBusiness={newBusiness}
        handleBusinessChange={handleBusinessChange}
        handleCreateBusiness={handleCreateBusiness}
        businesses={businesses}
        fetchBusinesses={refreshBusinesses}
        error={businessError} // ADDED (popups)
        blocked={businessBlocked}
      />
      <EditBusinessModal
        editingBusiness={editingBusiness}
        setEditingBusiness={setEditingBusiness}
        editBusinessData={editBusinessData}
        handleEditBusinessChange={(e) =>
          setEditBusinessData((prev) => ({
            ...prev,
            [e.target.name]: e.target.value,
          }))
        }
        handleUpdateBusiness={handleUpdateBusiness}
        error={editBusinessError} // ADDED (popups)
      />
      {/* CHANGED (ask for review): the shared Ask form; refresh the request numbers after a send */}
      <AskForReviewModal
        isOpen={showRequestReviews}
        onClose={() => setShowRequestReviews(false)}
        token={token}
        business={selectedBusiness}
        onSent={() => fetchDashboardData()}
      />
    </div>
  );
};

export default DashboardPage;
