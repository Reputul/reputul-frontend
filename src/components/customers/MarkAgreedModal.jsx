// ADDED (text consent): mark several customers as agreeing to texts, with how they agreed and a confirmation.
import React, { useId, useState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import Dialog from "../common/Dialog";
import { BTN_PRIMARY, BTN_OUTLINE } from "../dashboard/DashboardSections";
import { ConsentMethodSelect } from "./TextConsentFields";
import { CHOOSE_METHOD, CONFIRM_AGREED } from "./textConsent";
import { markAgreed } from "../../api/customerApi";
import { askErrorMessage } from "../../api/askApi";

const people = (n) => `${n} customer${n === 1 ? "" : "s"}`;

const MarkAgreedModal = ({ token, customerIds, onClose, onDone }) => {
  const id = useId();
  const [method, setMethod] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const save = async () => {
    if (!method) {
      setError(CHOOSE_METHOD);
      return;
    }
    setError("");
    setSaving(true);
    try {
      setResult(await markAgreed(token, customerIds, method));
      onDone?.();
    } catch (err) {
      setError(askErrorMessage(err, "Couldn't save that. Try again."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog title="Mark as agreed to texts" onClose={onClose}>
      {result ? (
        <div>
          <div role="status" className="flex items-start gap-3">
            <CheckCircle2 size={24} className="text-green-600 shrink-0" aria-hidden="true" />
            <div className="text-sm text-slate-700 space-y-1">
              <p className="text-base font-bold text-slate-900">Marked {people(result.marked)}.</p>
              {result.alreadyAgreed > 0 && <p>{people(result.alreadyAgreed)} had already agreed.</p>}
              {result.stopped > 0 && (
                <p>Skipped {people(result.stopped)} who opted out of texts.</p>
              )}
              {result.noPhone > 0 && <p>Skipped {people(result.noPhone)} without a phone number.</p>}
            </div>
          </div>
          <div className="mt-6 flex justify-end">
            <button type="button" onClick={onClose} className={BTN_PRIMARY}>
              Done
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <p id={`${id}-warn`} className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-slate-900">
            {CONFIRM_AGREED}
          </p>
          <ConsentMethodSelect id={`${id}-method`} value={method} onChange={setMethod} describedBy={`${id}-warn`} />
          {error && (
            <p role="alert" className="flex items-start gap-2 text-sm text-slate-900">
              <AlertCircle size={18} className="text-red-500 shrink-0 mt-0.5" aria-hidden="true" />
              {error}
            </p>
          )}
          <div className="flex flex-col-reverse sm:flex-row gap-3 sm:justify-end">
            <button type="button" onClick={onClose} className={BTN_OUTLINE}>
              Cancel
            </button>
            <button type="button" onClick={save} disabled={saving} className={`${BTN_PRIMARY} disabled:opacity-60`}>
              {saving ? "Saving…" : `They agreed: mark ${people(customerIds.length)}`}
            </button>
          </div>
        </div>
      )}
    </Dialog>
  );
};

export default MarkAgreedModal;
