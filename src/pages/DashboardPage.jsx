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
import ReputationSummaryCard from "../components/dashboard/ReputationSummaryCard"; // ADDED (ai-summary)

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
  const { token, user } = useAuth(); // CHANGED (dashboard friendly style): user for the greeting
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
  // ADDED (ai-summary): reputation check-up
  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState(null);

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
      <div className="min-h-screen bg-canvas font-nunito" aria-busy="true">
        <div className="max-w-[1200px] mx-auto px-4 lg:px-8 py-6 lg:py-10 space-y-6">
          <div className="h-14 w-72 bg-white rounded-[18px]" />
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
        <div className="min-h-screen bg-canvas font-nunito flex items-center justify-center p-4">
          <div className={`max-w-md w-full ${CARD} p-8 text-center`}>
            <div className="w-14 h-14 rounded-[18px] border-[1.5px] border-rule-strong flex items-center justify-center mx-auto mb-4 text-ink">
              <Plus size={26} strokeWidth={2} aria-hidden="true" />
            </div>
            <h1 className="text-[26px] font-extrabold text-ink mb-2">Let's add your business</h1>
            <p className="text-base text-text-2 mb-6">
              Add your business to start asking for reviews. It takes about 10 minutes to get set up.
            </p>
            <button
              type="button"
              onClick={() => setShowAddBusiness(true)}
              className={`${BTN_PRIMARY} w-full`}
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
      navigate("/settings/integrations");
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

  // ADDED (dashboard friendly style): greeting, logo and sync line from option A + B's heading
  const firstName = (user?.name || "").trim().split(/\s+/)[0];
  const logoUrl = typeof selectedBusiness?.logoUrl === "string" && selectedBusiness.logoUrl.startsWith("https://")
    ? selectedBusiness.logoUrl
    : null;
  const businessInitials = (selectedBusiness.name || "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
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
    <div className="min-h-screen bg-canvas font-nunito text-ink">
      <div className="max-w-[1200px] mx-auto px-4 lg:px-8 py-6 lg:py-10 space-y-6">
        {/* Header: logo, greeting, period and the one primary action */}
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-[60px] h-[60px] rounded-[18px] bg-white border-[1.5px] border-rule-strong overflow-hidden flex items-center justify-center shrink-0">
              {logoUrl ? (
                <img src={logoUrl} alt={`${selectedBusiness.name} logo`} className="w-full h-full object-contain" />
              ) : (
                <span className="font-extrabold text-lg text-ink" aria-hidden="true">{businessInitials}</span>
              )}
            </div>
            <div className="min-w-0">
              <h1 className="text-[24px] lg:text-[30px] leading-tight font-extrabold tracking-[-0.01em] text-ink">
                {firstName ? `Hi ${firstName}, here's` : "Here's"} how {selectedBusiness.name} is doing
              </h1>
              <p className="text-base text-text-2 mt-1">{subline}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <PeriodPicker value={days} onChange={setDays} />
            <button type="button" onClick={() => setShowAddBusiness(true)} className={BTN_OUTLINE}>
              Add business
            </button>
            <button type="button" onClick={openAsk} className={BTN_PRIMARY}>
              <Send size={18} strokeWidth={2.2} aria-hidden="true" />
              Ask for a review
            </button>
          </div>
        </header>

        {reviewsError && (
          <div role="alert" className={`${CARD} px-5 py-4 flex flex-wrap items-center gap-3 text-[15px] text-ink`}>
            <AlertCircle size={20} strokeWidth={2} className="text-[#DC2626] shrink-0" aria-hidden="true" />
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
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <ReviewsOverTime months={stats.months} />
            <RatingBreakdown
              distribution={stats.distribution}
              total={stats.totalReviews}
              lowRated={stats.lowRatedInPeriod}
              days={days}
            />
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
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
