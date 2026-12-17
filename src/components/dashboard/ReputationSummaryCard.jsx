// ADDED (ai-summary): the dashboard's reputation check-up. A short summary of how the business's reviews look and
// the one thing to do next, from GET /api/v1/insights/business/{id}/summary. Rules on the server pick the priority;
// Claude (or a template) writes the words.
// CHANGED (dashboard original style): styled like the other pages (white rounded-xl card, slate text, purple accent).
import React from "react";
import { AlertCircle, MessageSquareReply, Send, Link2, Sparkles } from "lucide-react";
import { CARD, BTN_OUTLINE } from "./DashboardSections";

const ACTIONS = {
  reply: { label: "Reply now", Icon: MessageSquareReply },
  ask: { label: "Ask for reviews", Icon: Send },
  connect_google: { label: "Connect Google", Icon: Link2 },
};

export const ReputationSummarySkeleton = () => (
  <div className={`${CARD} p-5 sm:p-6`} aria-hidden="true" data-testid="summary-skeleton">
    <div className="h-5 w-48 bg-slate-100 rounded-full" />
    <div className="h-3 w-full bg-slate-100 rounded-full mt-5" />
    <div className="h-3 w-11/12 bg-slate-100 rounded-full mt-2.5" />
    <div className="h-3 w-2/3 bg-slate-100 rounded-full mt-2.5" />
    <div className="h-24 w-full bg-slate-100 rounded-xl mt-5" />
  </div>
);

const ReputationSummaryCard = ({ summary, loading, error, onRetry, onAction }) => {
  if (loading) return <ReputationSummarySkeleton />;

  if (error) {
    return (
      <section aria-labelledby="summary-heading" className={`${CARD} px-5 py-4 flex flex-wrap items-center gap-3`}>
        <h2 id="summary-heading" className="sr-only">Your reputation check-up</h2>
        <AlertCircle size={20} strokeWidth={2} className="text-red-500 shrink-0" aria-hidden="true" />
        <p role="alert" className="flex-1 text-sm text-slate-900">{error}</p>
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
      <h2 id="summary-heading" className="text-lg font-bold text-slate-900 flex items-center gap-2">
        <Sparkles size={18} className="text-[#7d2ae8]" aria-hidden="true" />
        Your reputation check-up
      </h2>
      <p className="mt-3 text-base leading-relaxed text-slate-900 max-w-[70ch]">{summary.summary}</p>

      {/* The one thing to do next */}
      <div className="mt-5 rounded-lg bg-purple-50 border border-purple-100 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#7d2ae8]">Top priority</p>
          <h3 className="mt-1 text-base font-bold text-slate-900">{priority.title}</h3>
          {priority.detail && <p className="mt-1 text-sm leading-relaxed text-slate-500">{priority.detail}</p>}
        </div>
        <button
          type="button"
          onClick={() => onAction?.(priority.action)}
          className={`${BTN_OUTLINE} w-full sm:w-auto shrink-0`}
        >
          <Icon size={18} strokeWidth={2.2} aria-hidden="true" />
          {action.label}
        </button>
      </div>

      <p className="mt-3 text-xs text-slate-400">
        {summary.source === "ai"
          ? "Written by AI from your review numbers. Updated daily."
          : "Based on your review numbers. Updated daily."}
      </p>
    </section>
  );
};

export default ReputationSummaryCard;
