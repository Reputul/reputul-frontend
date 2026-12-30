// ADDED (popups): an in-page error next to the form or row where something went wrong, replacing a browser alert.
// Same look as the errors in AskForReviewForm: red AlertCircle, plain sentence, role="alert".
import React from "react";
import { AlertCircle, X } from "lucide-react";

export default function InlineError({ message, onDismiss, id, className = "" }) {
  if (!message) return null;
  return (
    <div
      id={id}
      role="alert"
      className={`flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-slate-900 ${className}`}
    >
      <AlertCircle size={18} className="text-red-500 shrink-0 mt-0.5" aria-hidden="true" />
      <p className="flex-1 min-w-0">{message}</p>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss"
          className="-my-1 -mr-1 p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-red-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
        >
          <X size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
