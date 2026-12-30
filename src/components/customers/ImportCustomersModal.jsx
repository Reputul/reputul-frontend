// ADDED (customer import): add customers from a CSV file. If any row says the customer agreed to texts, the server
// saves nothing until the owner confirms.
import React, { useId, useState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import Dialog from "../common/Dialog";
import { BTN_PRIMARY, BTN_OUTLINE } from "../dashboard/DashboardSections";
import { CONFIRM_AGREED } from "./textConsent";
import { importCustomers, needsConfirmation } from "../../api/customerApi";
import { askErrorMessage } from "../../api/askApi";

const MAX_BYTES = 5 * 1024 * 1024;
const FIELD =
  "w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500";
const LABEL = "block text-sm font-medium text-slate-700 mb-1";

const SAMPLE =
  "Name,Email,Phone,Service date,Service,Agreed to texts,How they agreed\n" +
  'Mike Smith,mike@example.com,303-555-0100,2026-12-01,Roof repair,Yes,"Written: estimate, invoice or contract"\n' +
  "Ana Ruiz,ana@example.com,303-555-0101,2026-12-02,Gutter cleaning,No,\n";

const people = (n) => `${n} customer${n === 1 ? "" : "s"}`;

const ImportCustomersModal = ({ token, businesses, defaultBusinessId, onClose, onDone }) => {
  const id = useId();
  const [businessId, setBusinessId] = useState(defaultBusinessId || (businesses.length === 1 ? businesses[0].id : ""));
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(null);
  const [result, setResult] = useState(null);

  const run = async (confirmed) => {
    const problem = !businessId
      ? "Pick a business."
      : !file
        ? "Choose a CSV file."
        : file.size > MAX_BYTES
          ? "That file is over 5 MB. Split it into smaller files."
          : "";
    setError(problem);
    if (problem) return;
    setBusy(true);
    try {
      setResult(await importCustomers(token, businessId, file, confirmed));
      setConfirming(null);
      onDone?.();
    } catch (err) {
      const agreed = needsConfirmation(err);
      if (agreed != null) setConfirming(agreed);
      else setError(askErrorMessage(err, "Couldn't import that file. Try again."));
    } finally {
      setBusy(false);
    }
  };

  const alert = error && (
    <p role="alert" className="flex items-start gap-2 text-sm text-slate-900">
      <AlertCircle size={18} className="text-red-500 shrink-0 mt-0.5" aria-hidden="true" />
      {error}
    </p>
  );

  if (result) {
    return (
      <Dialog title="Import customers" onClose={onClose}>
        <div role="status" className="flex items-start gap-3">
          <CheckCircle2 size={24} className="text-green-600 shrink-0" aria-hidden="true" />
          <div className="text-sm text-slate-700 space-y-1">
            <p className="text-base font-bold text-slate-900">Added {people(result.added)}.</p>
            {result.agreed > 0 && <p>Marked {people(result.agreed)} as agreed to texts.</p>}
            {result.alreadyCustomers > 0 && <p>{people(result.alreadyCustomers)} {result.alreadyCustomers === 1 ? "was" : "were"} already on your list.</p>}
            {result.skipped > 0 && <p>Skipped {result.skipped === 1 ? "1 row" : `${result.skipped} rows`}.</p>}
          </div>
        </div>
        {result.problemCount > 0 && (
          <div className="mt-4">
            <h3 className="text-sm font-bold text-slate-900 mb-2">Check these rows</h3>
            <ul className="max-h-48 overflow-y-auto rounded-lg border border-slate-200 divide-y divide-slate-100 text-sm text-slate-700">
              {result.problems.map((p, i) => (
                <li key={i} className="px-3 py-2">
                  Customer {p.row} in the file: {p.message}
                </li>
              ))}
            </ul>
            {result.problemCount > result.problems.length && (
              <p className="mt-1 text-sm text-slate-500">And {result.problemCount - result.problems.length} more.</p>
            )}
          </div>
        )}
        <div className="mt-6 flex justify-end">
          <button type="button" onClick={onClose} className={BTN_PRIMARY}>
            Done
          </button>
        </div>
      </Dialog>
    );
  }

  if (confirming != null) {
    return (
      <Dialog title="Import customers" onClose={onClose}>
        <div className="space-y-4">
          <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-slate-900">
            <p>Your file says {people(confirming)} agreed to texts.</p>
            <p className="mt-1 font-medium">{CONFIRM_AGREED}</p>
          </div>
          {alert}
          <div className="flex flex-col-reverse sm:flex-row gap-3 sm:justify-end">
            <button type="button" onClick={() => setConfirming(null)} className={BTN_OUTLINE}>
              Go back
            </button>
            <button type="button" onClick={() => run(true)} disabled={busy} className={`${BTN_PRIMARY} disabled:opacity-60`}>
              {busy ? "Importing…" : "They agreed: import"}
            </button>
          </div>
        </div>
      </Dialog>
    );
  }

  return (
    <Dialog title="Import customers" onClose={onClose}>
      <div className="space-y-4">
        <p className="text-sm text-slate-700">
          Upload a CSV with a Name column and an Email or Phone column. Importing doesn't send anything.{" "}
          <a
            href={`data:text/csv;charset=utf-8,${encodeURIComponent(SAMPLE)}`}
            download="customers-sample.csv"
            className="font-bold text-[#7d2ae8] hover:text-purple-700"
          >
            Download a sample
          </a>
        </p>
        {businesses.length > 1 && (
          <div>
            <label htmlFor={`${id}-business`} className={LABEL}>
              Business
            </label>
            <select id={`${id}-business`} value={businessId} onChange={(e) => setBusinessId(e.target.value)} className={FIELD}>
              <option value="">Pick a business</option>
              {businesses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
        )}
        <div>
          <label htmlFor={`${id}-file`} className={LABEL}>
            CSV file
          </label>
          <input
            id={`${id}-file`}
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => {
              setFile(e.target.files?.[0] || null);
              setError("");
            }}
            aria-describedby={`${id}-help`}
            className={FIELD}
          />
          <p id={`${id}-help`} className="mt-1 text-sm text-slate-500">
            Optional columns: Service date, Service, Agreed to texts (Yes or No) and How they agreed. Customers without
            both of the last two are saved as not agreed.
          </p>
        </div>
        {alert}
        <div className="flex flex-col-reverse sm:flex-row gap-3 sm:justify-end">
          <button type="button" onClick={onClose} className={BTN_OUTLINE}>
            Cancel
          </button>
          <button type="button" onClick={() => run(false)} disabled={busy} className={`${BTN_PRIMARY} disabled:opacity-60`}>
            {busy ? "Importing…" : "Import"}
          </button>
        </div>
      </div>
    </Dialog>
  );
};

export default ImportCustomersModal;
