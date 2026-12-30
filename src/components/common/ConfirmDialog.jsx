// ADDED (popups): the in-app replacement for a browser confirm.
// A centered dialog on larger screens and a bottom sheet on phones. Focus is trapped inside, Escape and
// Cancel close it, and focus goes back to whatever was focused when it opened. Red confirm button only
// for deletes (tone="danger").
//
// Two ways to use it:
//   1. <ConfirmDialog open title=... onConfirm=... onCancel=... />
//   2. const [askConfirm, confirmDialog] = useConfirm();
//      if (!(await askConfirm({ title, message, confirmLabel, tone }))) return;
//      ...and render {confirmDialog} somewhere in the component.
import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { AlertTriangle } from "lucide-react";
import ModalPortal from "./ModalPortal";

const FOCUS =
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2";
const BTN_BASE = `min-h-[44px] w-full sm:w-auto px-4 py-2 rounded-lg text-sm inline-flex items-center justify-center gap-2 transition-colors ${FOCUS}`;
const BTN_CANCEL = `${BTN_BASE} bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium focus-visible:ring-purple-500`;
const BTN_CONFIRM = {
  primary: `${BTN_BASE} bg-[#7d2ae8] hover:bg-purple-700 text-white font-bold shadow-lg shadow-purple-200 focus-visible:ring-purple-500`,
  danger: `${BTN_BASE} bg-red-600 hover:bg-red-700 text-white font-bold focus-visible:ring-red-500`,
};

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default function ConfirmDialog({ open, ...props }) {
  if (!open) return null;
  // The panel mounts inside the portal, so its effects run once the buttons exist.
  return (
    <ModalPortal>
      <ConfirmPanel {...props} />
    </ModalPortal>
  );
}

function ConfirmPanel({
  title,
  message,
  confirmLabel = "Continue",
  cancelLabel = "Cancel",
  tone = "primary", // "primary" | "danger"
  busy = false,
  onConfirm,
  onCancel,
}) {
  const ids = useId();
  const titleId = `${ids}-title`;
  const messageId = `${ids}-message`;
  const panelRef = useRef(null);
  const cancelRef = useRef(null);
  const confirmRef = useRef(null);
  const returnFocusRef = useRef(null);
  const onCancelRef = useRef(onCancel);
  onCancelRef.current = onCancel;

  // Remember who opened us, focus the safe choice, and hand focus back on close.
  useEffect(() => {
    returnFocusRef.current = document.activeElement;
    const first = tone === "danger" ? cancelRef.current : confirmRef.current;
    first?.focus();
    return () => {
      const el = returnFocusRef.current;
      if (el && typeof el.focus === "function" && document.contains(el))
        el.focus();
    };
  }, [tone]);

  // Escape closes; Tab stays inside. Capture phase so a modal underneath doesn't also close on Escape.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        e.preventDefault();
        if (!busy) onCancelRef.current?.();
        return;
      }
      if (e.key !== "Tab" || !panelRef.current) return;
      const items = Array.from(panelRef.current.querySelectorAll(FOCUSABLE));
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (!panelRef.current.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [busy]);

  const danger = tone === "danger";

  return (
    <div className="fixed inset-0 z-[100000] flex items-end sm:items-center justify-center sm:p-4">
      <div
        className="absolute inset-0 bg-slate-900/50"
        aria-hidden="true"
        data-testid="confirm-backdrop"
        onClick={() => !busy && onCancel?.()}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={message ? messageId : undefined}
        className="relative w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-xl border border-slate-200 shadow-xl p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
      >
        <div className="flex items-start gap-3">
          {danger && (
            <div className="w-10 h-10 rounded-lg bg-red-50 flex items-center justify-center shrink-0">
              <AlertTriangle
                size={20}
                className="text-red-600"
                aria-hidden="true"
              />
            </div>
          )}
          <div className="min-w-0">
            <h2 id={titleId} className="text-lg font-bold text-slate-900">
              {title}
            </h2>
            {message && (
              <p
                id={messageId}
                className="mt-1 text-sm text-slate-700 whitespace-pre-line"
              >
                {message}
              </p>
            )}
          </div>
        </div>
        <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
          <button
            ref={cancelRef}
            type="button"
            className={BTN_CANCEL}
            onClick={onCancel}
            disabled={busy}
          >
            {cancelLabel}
          </button>
          <button
            ref={confirmRef}
            type="button"
            className={BTN_CONFIRM[danger ? "danger" : "primary"]}
            onClick={onConfirm}
            disabled={busy}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Promise-based confirm: `const ok = await askConfirm({ title, message, confirmLabel, tone })`.
 * Returns [confirm, element]; render the element in the component.
 */
export function useConfirm() {
  const [state, setState] = useState(null);
  const resolveRef = useRef(null);

  const confirm = useCallback(
    (options) =>
      new Promise((resolve) => {
        resolveRef.current?.(false);
        resolveRef.current = resolve;
        setState(options);
      }),
    [],
  );

  const finish = useCallback((result) => {
    resolveRef.current?.(result);
    resolveRef.current = null;
    setState(null);
  }, []);

  // Don't leave a caller hanging if the component goes away with the dialog open.
  useEffect(() => () => resolveRef.current?.(false), []);

  const element = (
    <ConfirmDialog
      open={!!state}
      {...(state || {})}
      onConfirm={() => finish(true)}
      onCancel={() => finish(false)}
    />
  );

  return [confirm, element];
}
