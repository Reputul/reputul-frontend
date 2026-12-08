// ADDED (ai-summary): the dashboard's reputation check-up. A short summary of how the business's reviews look and
// the one thing to do next, from GET /api/v1/insights/business/{id}/summary. Rules on the server pick the priority;
// Claude (or a template) writes the words. DESIGN.md "warm and rounded": white card, ink text, one primary button.
import React from "react";
import { AlertCircle, MessageSquareReply, Send, Link2 } from "lucide-react";
import { CARD, BTN_OUTLINE } from "./DashboardSections";

const ACTIONS = {
  reply: { label: "Reply now", Icon: MessageSquareReply },
  ask: { label: "Ask for reviews", Icon: Send },
  connect_google: { label: "Connect Google", Icon: Link2 },
};

export const ReputationSummarySkeleton = () => (
  <div className={`${CARD} p-5 sm:p-6`} aria-hidden="true" data-testid="summary-skeleton">
    <div className="h-5 w-48 bg-canvas rounded-full" />
    <div className="h-3 w-full bg-canvas rounded-full mt-5" />
    <div className="h-3 w-11/12 bg-canvas rounded-full mt-2.5" />
    <div className="h-3 w-2/3 bg-canvas rounded-full mt-2.5" />
    <div className="h-24 w-full bg-canvas rounded-2xl mt-5" />
  </div>
);

const ReputationSummaryCard = ({ summary, loading, error, onRetry, onAction }) => {
  if (loading) return <ReputationSummarySkeleton />;

  if (error) {
    return (
      <section aria-labelledby="summary-heading" className={`${CARD} px-5 py-4 flex flex-wrap items-center gap-3`}>
        <h2 id="summary-heading" className="sr-only">Your reputation check-up</h2>
        <AlertCircle size={20} strokeWidth={2} className="text-[#DC2626] shrink-0" aria-hidden="true" />
        <p role="alert" className="flex-1 text-[15px] text-ink">{error}</p>
        <button type="button" onClick={onRetry} className={BTN_OUTLINE}>
          Try again
        </button>
      </section>
    );
  }

  if (!summary?.summary || !summary?.priority) return null;

  const { priority } = summary;
  const action = ACTIONS[priority.action] || ACTIONS.ask;
  const { Icon } = action;

  return (
    <section aria-labelledby="summary-heading" className={`${CARD} p-5 sm:p-6`}>
      <h2 id="summary-heading" className="text-[19px] sm:text-[21px] font-extrabold text-ink">
        Your reputation check-up
      </h2>
      <p className="mt-3 text-[16px] leading-relaxed text-ink max-w-[70ch]">{summary.summary}</p>

      {/* The one thing to do next: hairline box, ink text, no tinted fill (DESIGN.md) */}
      <div className="mt-5 rounded-2xl border-[1.5px] border-rule-strong p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex-1 min-w-0">
          <p className="text-[13px] font-extrabold uppercase tracking-[0.06em] text-text-3">Top priority</p>
          <h3 className="mt-1 text-[18px] font-extrabold text-ink">{priority.title}</h3>
          {priority.detail && <p className="mt-1 text-[15px] leading-relaxed text-text-2">{priority.detail}</p>}
        </div>
        <button
          type="button"
          onClick={() => onAction?.(priority.action)}
          // Outlined: the header's "Ask for a review" stays the page's one primary button (DESIGN.md)
          className={`${BTN_OUTLINE} h-12 w-full sm:w-auto shrink-0`}
        >
          <Icon size={18} strokeWidth={2.2} aria-hidden="true" />
          {action.label}
        </button>
      </div>

      <p className="mt-3 text-[13px] text-text-3">
        {summary.source === "ai"
          ? "Written by AI from your review numbers. Updated daily."
          : "Based on your review numbers. Updated daily."}
      </p>
    </section>
  );
};

export default ReputationSummaryCard;
