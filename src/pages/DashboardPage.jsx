import React, { useEffect, useState, useCallback, useMemo } from "react"; // CHANGED (dashboard redesign): useMemo
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import { useBusiness } from "../context/BusinessContext";
import { useNavigate } from "react-router-dom";
// ADDED (plan limits)
import { getPlanLimitError, notifyPlanChanged } from "../api/planApi";
import { buildUrl, API_ENDPOINTS } from "../config/api";
// CHANGED (dashboard redesign): only the icons the new layout uses
import { Plus, Send } from "lucide-react";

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
} from "../components/dashboard/DashboardSections";
import { computeDashboardStats, requestFunnel, sourceLabel } from "../components/dashboard/dashboardStats";
import GoogleRatingCard from "../components/google/GoogleRatingCard"; // ADDED (Google sync)

// Modals
import AddBusinessModal from "../components/dashboard/modals/AddBusinessModal";
import EditBusinessModal from "../components/dashboard/modals/EditBusinessModal";
import RequestReviewsModal from "../components/dashboard/modals/RequestReviewsModal";

// Helper function
const getBestGoogleReviewUrl = (business) => {
  if (business?.googleReviewUrl) return business.googleReviewUrl;
  if (business?.googleReviewShortUrl) return business.googleReviewShortUrl;
  if (business?.googleSearchUrl) return business.googleSearchUrl;
  return null;
};

const DashboardPage = () => {
  const { token } = useAuth();
  const { selectedBusiness, businesses, refreshBusinesses } = useBusiness();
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

  // Modals
  const [showAddBusiness, setShowAddBusiness] = useState(false);
  const [showRequestReviews, setShowRequestReviews] = useState(false);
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
  const [requestReviewsData, setRequestReviewsData] = useState({
    selectedBusiness: "",
    customerEmail: "",
    customerName: "",
    message: "",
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

  useEffect(() => {
    if (selectedBusiness) {
      fetchDashboardData();
      fetchReviews();
    }
  }, [selectedBusiness, fetchDashboardData, fetchReviews]);

  // ADDED (dashboard redesign): everything the tiles, lists and charts show
  const stats = useMemo(() => computeDashboardStats(reviews, days), [reviews, days]);

  // --- HANDLERS (Business CRUD & Requests) ---
  // (Keeping logic identical to your original code, just shortened for brevity in this display)
  const handleBusinessChange = (e) =>
    setNewBusiness((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleCreateBusiness = async (e) => {
    e.preventDefault();
    try {
      await axios.post(buildUrl(API_ENDPOINTS.BUSINESS.LIST), newBusiness, {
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
      refreshBusinesses();
      notifyPlanChanged(); // ADDED (plan limits)
    } catch (err) {
      // ADDED (plan limits): location limit or ended trial -> offer the pricing page
      const blocked = getPlanLimitError(err);
      if (blocked) {
        if (window.confirm(`${blocked.message}\n\nSee plans now?`)) {
          navigate(blocked.upgradeUrl);
        }
        return;
      }
      alert("Failed to create business");
    }
  };

  const handleEditBusiness = (business) => {
    setEditingBusiness(business.id);
    setEditBusinessData({ ...business });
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
      alert("Failed to update");
    }
  };

  const handleRequestReviews = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post(
        buildUrl("/api/v1/review-requests/send-direct"),
        requestReviewsData,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      // ADDED (plan limits): this endpoint answers 200 + status FAILED when it couldn't send
      if (response.data?.status === "FAILED") {
        const blocked = getPlanLimitError(response.data);
        if (blocked) {
          if (window.confirm(`${blocked.message}\n\nSee plans now?`)) {
            navigate(blocked.upgradeUrl);
          }
        } else {
          alert(response.data.errorMessage || response.data.message || "Failed to send");
        }
        return;
      }
      notifyPlanChanged();
      setRequestReviewsData({
        selectedBusiness: "",
        customerEmail: "",
        customerName: "",
        message: "",
      });
      setShowRequestReviews(false);
      alert("Request sent!");
      fetchDashboardData();
    } catch (err) {
      alert("Failed to send");
    }
  };

  // --- RENDER ---

  // 1. Loading State
  // CHANGED (dashboard redesign): skeleton tiles instead of a full-page spinner (DESIGN.md, Loading)
  if (!selectedBusiness && businesses.length > 0) {
    return (
      <div className="min-h-screen bg-canvas font-plex" aria-busy="true">
        <div className="max-w-[1120px] px-4 lg:px-8 py-6 lg:py-8 space-y-6">
          <div className="h-8 w-40 bg-white border border-rule rounded-lg" />
          <StatTilesSkeleton />
        </div>
      </div>
    );
  }

  // 2. Empty State
  // CHANGED (dashboard redesign): flat empty state, one primary action (DESIGN.md, Empty state)
  if (!selectedBusiness && businesses.length === 0) {
    return (
      <>
        <div className="min-h-screen bg-canvas font-plex flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-lg border border-rule p-8 text-center">
            <Plus size={24} strokeWidth={1.75} className="text-text-3 mx-auto mb-4" aria-hidden="true" />
            <h1 className="text-[22px] font-semibold text-ink mb-2">No business yet</h1>
            <p className="text-text-2 mb-6">
              Add your business to start asking for reviews. It takes about 10 minutes to get set up.
            </p>
            <button
              type="button"
              onClick={() => setShowAddBusiness(true)}
              className="w-full h-12 bg-brand-600 hover:bg-brand-700 text-white rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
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
    setRequestReviewsData((prev) => ({
      ...prev,
      selectedBusiness: selectedBusiness?.id?.toString() || "",
    }));
    setShowRequestReviews(true);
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
          onClick={() => navigate("/settings/integrations")}
          className="h-11 px-4 rounded-lg text-sm font-medium bg-brand-600 hover:bg-brand-700 text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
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
          className="h-11 px-4 rounded-lg text-sm font-medium bg-brand-600 hover:bg-brand-700 text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
        >
          Send a request
        </button>
      ),
    },
  ];
  const setupDone = setupSteps.every((step) => step.done);
  const loadingAny = reviewsLoading || requestStatsLoading;
  const sources = [...new Set(reviews.map((r) => sourceLabel(r.source)))].filter((s) => s !== "Added by you");

  return (
    <div className="min-h-screen bg-canvas font-plex text-ink">
      <div className="max-w-[1120px] px-4 lg:px-8 py-6 lg:py-8 space-y-6">
        {/* Header: title, one line of description, one primary action */}
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-[22px] lg:text-[28px] leading-tight font-semibold text-ink">Dashboard</h1>
            <p className="text-sm text-text-2 mt-1 truncate">
              {selectedBusiness.name}
              {sources.length > 0 && ` · reviews from ${sources.join(", ")}`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <PeriodPicker value={days} onChange={setDays} />
            <button
              type="button"
              onClick={() => setShowAddBusiness(true)}
              className="h-11 px-4 rounded-lg text-sm font-medium bg-white border border-rule-strong text-ink hover:bg-canvas transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
            >
              Add business
            </button>
            <button
              type="button"
              onClick={openAsk}
              className="h-11 px-4 rounded-lg text-sm font-medium bg-brand-600 hover:bg-brand-700 text-white inline-flex items-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
            >
              <Send size={18} strokeWidth={1.75} aria-hidden="true" />
              Ask for a review
            </button>
          </div>
        </header>

        {reviewsError && (
          <div role="alert" className="bg-bad-bg text-bad border border-rule rounded-lg px-4 py-3 text-sm flex items-center justify-between gap-4">
            <span>{reviewsError}</span>
            <button
              type="button"
              onClick={fetchReviews}
              className="h-11 px-4 rounded-lg text-sm font-medium bg-white border border-rule-strong text-ink hover:bg-canvas"
            >
              Try again
            </button>
          </div>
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
          <Card title="Waiting on you" labelledBy="waiting-skeleton-heading">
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
        <GoogleRatingCard key={selectedBusiness?.id} businessId={selectedBusiness?.id} token={token} />
      </div>

      {/* ADDED (dashboard redesign): reply from the dashboard */}
      <ReviewManageModal
        review={openReview}
        isOpen={Boolean(openReview)}
        onClose={() => setOpenReview(null)}
        businessName={selectedBusiness?.name}
        business={selectedBusiness}
        onReplyPosted={(reviewId, text) =>
          setReviews((prev) =>
            prev.map((r) =>
              r.id === reviewId ? { ...r, platformResponse: text, platformResponseAt: new Date().toISOString() } : r
            )
          )
        }
      />

      {/* Modals */}
      <AddBusinessModal
        showAddBusiness={showAddBusiness}
        setShowAddBusiness={setShowAddBusiness}
        newBusiness={newBusiness}
        handleBusinessChange={handleBusinessChange}
        handleCreateBusiness={handleCreateBusiness}
        businesses={businesses}
        fetchBusinesses={refreshBusinesses}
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
      />
      <RequestReviewsModal
        showRequestReviews={showRequestReviews}
        setShowRequestReviews={setShowRequestReviews}
        requestReviewsData={requestReviewsData}
        handleRequestReviewsChange={(e) =>
          setRequestReviewsData((prev) => ({
            ...prev,
            [e.target.name]: e.target.value,
          }))
        }
        handleRequestReviews={handleRequestReviews}
        businesses={businesses}
      />
    </div>
  );
};

export default DashboardPage;
