// ADDED (texting setup): Step 2's request: where it stands, and the form. In Stage 1 our team sets the number up by
// hand and this says so. Stage 2 (self-serve) changes the words here and what the server does, not the form.
import React, { useEffect, useRef, useState } from "react";
import { AlertCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { BTN_OUTLINE, BTN_PRIMARY } from "../dashboard/DashboardSections";
import StatusChip from "./StatusChip";
import TextingRequestForm from "./TextingRequestForm";
import { shortDate } from "./texting";

const MESSAGE = {
  NOT_STARTED: "Send us your business details and our team sets up texting for you. Nothing changes until you're approved.",
  RECEIVED: "We have your request. Our team will check it and submit it for approval.",
  IN_REVIEW: "We submitted your request. Approval usually takes a few business days, and we'll email you when there's an answer.",
  NEEDS_FIX: "Something needs to change before you can be approved:",
  APPROVED: "Your business is approved for texting. Our team is connecting your number. Until that's done, review requests go by email.",
};

const RequestTexting = ({ token, business, texting, loading, failed, onReload, onProof }) => {
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);
  const moveFocus = useRef(false);

  // After the form closes, keyboard and screen reader users land on the new status
  useEffect(() => {
    if (!open && moveFocus.current && !loading) {
      moveFocus.current = false;
      boxRef.current?.focus();
    }
  }, [open, loading]);

  const close = () => {
    moveFocus.current = true;
    setOpen(false);
  };

  if (loading && !texting) {
    return <div role="status" aria-label="Checking your texting request" className="h-32 rounded-lg bg-slate-100 animate-pulse" />;
  }
  if (failed || !texting) {
    return (
      <div role="alert" className="rounded-lg border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center gap-3">
        <AlertCircle size={20} className="text-red-500 shrink-0" aria-hidden="true" />
        <p className="text-sm text-slate-900 flex-1">We couldn't check your texting request. Check your connection and try again.</p>
        <button type="button" onClick={onReload} className={BTN_OUTLINE}>
          Try again
        </button>
      </div>
    );
  }

  const { status, canRequest, paidPlan, available } = texting;
  const editable = status === "RECEIVED" || status === "NEEDS_FIX";
  const wantsForm = status === "NOT_STARTED" || editable;

  if (open) {
    return (
      <TextingRequestForm
        token={token}
        business={business}
        texting={texting}
        onProof={onProof}
        onCancel={close}
        onSent={() => {
          close();
          onReload();
        }}
      />
    );
  }

  return (
    <div ref={boxRef} tabIndex={-1} className="rounded-lg bg-purple-50 border border-purple-100 p-4 focus:outline-none">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <StatusChip status={status} />
        {texting.statusChangedAt && <span className="text-sm text-slate-500">{shortDate(texting.statusChangedAt)}</span>}
      </div>
      <p className="mt-2 text-sm text-slate-700">{MESSAGE[status]}</p>
      {status === "NEEDS_FIX" && <p className="mt-2 text-sm font-medium text-slate-900 whitespace-pre-wrap">{texting.fixReason}</p>}
      {wantsForm && !canRequest && (
        <p className="mt-3 text-sm font-medium text-slate-900">Ask an owner or admin of your account to {editable ? "change" : "send"} this request.</p>
      )}
      {wantsForm && canRequest && !paidPlan && (
        <div className="mt-3">
          <p className="text-sm font-medium text-slate-900">Texting needs an active paid plan. You can do Steps 1 and 3 now.</p>
          <Link to="/account/billing" className={`${BTN_PRIMARY} mt-3`}>
            See your plan
          </Link>
        </div>
      )}
      {wantsForm && canRequest && paidPlan && !available && (
        <p className="mt-3 text-sm font-medium text-slate-900">Requests aren't open yet. Please check back soon.</p>
      )}
      {wantsForm && canRequest && paidPlan && available && (
        <button type="button" onClick={() => setOpen(true)} className={`${status === "RECEIVED" ? BTN_OUTLINE : BTN_PRIMARY} mt-4`}>
          {status === "NOT_STARTED" ? "Request texting" : status === "NEEDS_FIX" ? "Edit and send again" : "Change details"}
        </button>
      )}
    </div>
  );
};

export default RequestTexting;
