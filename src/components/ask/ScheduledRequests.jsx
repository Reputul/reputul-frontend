// ADDED (ask for review): requests waiting to go out (with Cancel), and ones that failed in the last week.
// Hidden when there are none. Reload it by changing `refreshKey`.
import React, { useCallback, useEffect, useState } from "react";
import { AlertCircle, Clock } from "lucide-react";
import { CARD, BTN_OUTLINE } from "../dashboard/DashboardSections";
import { listScheduled, cancelScheduled, askErrorMessage } from "../../api/askApi";
import { formatSendTime, channelWords } from "./sendTimes";

const ScheduledRequests = ({ token, businessId, refreshKey = 0, className = "" }) => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async ({ keepError = false } = {}) => {
    if (!token || !businessId) return;
    setLoading(true);
    if (!keepError) setError("");
    try {
      setRows(await listScheduled(token, businessId));
    } catch {
      // The list is secondary: if it can't load, leave the card hidden rather than show an error on the page
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [token, businessId]);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  const cancel = async (row) => {
    setBusyId(row.id);
    setError("");
    try {
      await cancelScheduled(token, businessId, row.id);
      setRows((prev) => prev.filter((r) => r.id !== row.id));
    } catch (err) {
      setError(askErrorMessage(err, "Couldn't cancel it. Try again."));
      load({ keepError: true });
    } finally {
      setBusyId(null);
    }
  };

  if (loading && rows.length === 0) return null; // nothing to show yet; the page has its own loading state
  if (rows.length === 0) return null;

  return (
    <section aria-labelledby="scheduled-heading" className={`${CARD} ${className}`}>
      <div className="px-5 sm:px-6 pt-5 pb-3">
        <h2 id="scheduled-heading" className="text-lg font-bold text-slate-900">
          Scheduled
        </h2>
        <p className="text-sm text-slate-500">Requests set to go out later.</p>
      </div>
      {error && (
        <p role="alert" className="px-5 sm:px-6 pb-3 flex items-center gap-2 text-sm text-slate-900">
          <AlertCircle size={18} className="text-red-500 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}
      <ul>
        {rows.map((r) => {
          const failed = r.status === "FAILED" || r.status === "PARTIAL";
          return (
            <li
              key={r.id}
              className="flex flex-wrap sm:flex-nowrap items-center gap-x-4 gap-y-2 px-5 sm:px-6 py-4 border-t border-slate-100"
            >
              {failed ? (
                <AlertCircle size={20} className="text-red-500 shrink-0" aria-hidden="true" />
              ) : (
                <Clock size={20} className="text-[#7d2ae8] shrink-0" aria-hidden="true" />
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm text-slate-900">
                  <span className="font-bold">{r.customerName}</span>
                  <span className="text-slate-500"> · by {channelWords(r.deliveryMethod)}</span>
                </p>
                <p className="text-sm text-slate-500">
                  {failed
                    ? `${r.status === "PARTIAL" ? "Partly sent" : "Didn't send"}: ${r.errorMessage || "something went wrong."}`
                    : r.status === "SENDING"
                      ? "Sending now"
                      : `Sends ${formatSendTime(r.sendAt)}`}
                </p>
              </div>
              {r.status === "SCHEDULED" && (
                <button
                  type="button"
                  onClick={() => cancel(r)}
                  disabled={busyId === r.id}
                  className={`${BTN_OUTLINE} w-full sm:w-auto disabled:opacity-60`}
                  aria-label={`Cancel the request to ${r.customerName}`}
                >
                  {busyId === r.id ? "Cancelling…" : "Cancel"}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
};

export default ScheduledRequests;
