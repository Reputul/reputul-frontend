// ADDED (ask for review): the Ask form in a dialog (a bottom sheet on phones). Escape or the X closes it and focus
// goes back to the button that opened it; Tab stays inside while it's open.
import React, { useEffect, useRef } from "react";
import { X } from "lucide-react";
import AskForReviewForm from "./AskForReviewForm";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

const AskForReviewModal = ({ isOpen, onClose, token, business, onSent }) => {
  const panelRef = useRef(null);
  const openerRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    openerRef.current = document.activeElement;
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== "Tab" || !panelRef.current) return;
      const items = [...panelRef.current.querySelectorAll(FOCUSABLE)];
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      if (openerRef.current && typeof openerRef.current.focus === "function") openerRef.current.focus();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-slate-900/40" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ask-for-review-title"
        className="relative w-full sm:max-w-lg max-h-[92vh] overflow-y-auto bg-white rounded-t-2xl sm:rounded-xl shadow-xl border border-slate-200 p-5 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
      >
        <div className="sm:hidden mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200" aria-hidden="true" />
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h2 id="ask-for-review-title" className="text-lg font-bold text-slate-900">
              Ask for a review
            </h2>
            {business?.name && <p className="text-sm text-slate-500">{business.name}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-11 w-11 -mr-2 -mt-2 rounded-lg inline-flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
            aria-label="Close"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <AskForReviewForm token={token} business={business} onDone={onClose} onSent={onSent} />
      </div>
    </div>
  );
};

export default AskForReviewModal;
