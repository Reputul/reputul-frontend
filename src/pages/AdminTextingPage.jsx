// ADDED (texting setup): Reputul's own page for texting requests, reached from the email we get for each one. The server
// allows only platform admins; anyone else sees "You don't have access". Every "Show EIN" is recorded.
import React, { useCallback, useEffect, useId, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { askErrorMessage } from "../api/askApi";
import { getTextingRequest, listTextingRequests, proofImageUrl, reviewTextingRequest, showEin } from "../api/textingApi";
import { BTN_OUTLINE, BTN_PRIMARY, CARD } from "../components/dashboard/DashboardSections";
import CopyButton from "../components/common/CopyButton";
import Dialog from "../components/common/Dialog";
import StatusChip from "../components/texting/StatusChip";
import { filledInRows } from "../components/texting/FilledInByReputul";
import { COMPANY_TYPES, OPT_IN_TYPES, labelFor, shortDate } from "../components/texting/texting";

const loadMessage = (err) =>
  err?.response?.status === 403 ? "You don't have access to this page." : askErrorMessage(err, "Couldn't load that. Try again.");

const Problem = ({ message, onRetry }) => (
  <div role="alert" className={`${CARD} p-6 flex flex-col sm:flex-row sm:items-center gap-3`}>
    <AlertCircle size={20} className="text-red-500 shrink-0" aria-hidden="true" />
    <p className="text-sm text-slate-900 flex-1">{message}</p>
    {onRetry && (
      <button type="button" onClick={onRetry} className={BTN_OUTLINE}>
        Try again
      </button>
    )}
  </div>
);

const Skeleton = ({ label }) => <div role="status" aria-label={label} className="h-48 rounded-xl bg-slate-100 animate-pulse" />;

const Rows = ({ title, rows, children }) => {
  const id = useId();
  return (
    <section aria-labelledby={id} className={`${CARD} p-5 sm:p-6`}>
      <h2 id={id} className="text-lg font-bold text-slate-900 mb-2">
        {title}
      </h2>
      <dl className="divide-y divide-slate-100">
        {rows.filter(([, value]) => value).map(([label, value]) => (
          <div key={label} className="py-3 flex items-start justify-between gap-4">
            <div className="min-w-0">
              <dt className="text-sm text-slate-500">{label}</dt>
              <dd className="text-sm text-slate-900 break-words">{value}</dd>
            </div>
            <CopyButton text={value} label={label} className="shrink-0" />
          </div>
        ))}
      </dl>
      {children}
    </section>
  );
};

const Ein = ({ token, request, onViewed }) => {
  const [ein, setEin] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  if (!request.einSaved && !request.einLast4) return <p className="pt-3 text-sm text-slate-500">No EIN: sole proprietor.</p>;

  const show = async () => {
    setError("");
    setLoading(true);
    try {
      setEin(await showEin(token, request.id));
      onViewed();
    } catch (err) {
      setError(askErrorMessage(err, "Couldn't show the EIN. Try again."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pt-3 border-t border-slate-100">
      <p className="text-sm text-slate-500">EIN</p>
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-sm text-slate-900 tabular-nums" data-testid="ein">
          {request.einSaved && ein ? ein : `••-•••${request.einLast4}`}
        </p>
        {request.einSaved && !ein && (
          <button type="button" onClick={show} disabled={loading} className={BTN_OUTLINE}>
            {loading ? "Loading…" : "Show EIN"}
          </button>
        )}
        {request.einSaved && ein && (
          <>
            <CopyButton text={ein} label="EIN" />
            <button type="button" onClick={() => setEin(null)} className={BTN_OUTLINE}>
              Hide
            </button>
          </>
        )}
      </div>
      <p className="mt-1 text-sm text-slate-500">
        {request.einSaved ? "Each time you show it is recorded. It's deleted when you approve." : "The full EIN was deleted on approval."}
      </p>
      {error && (
        <p role="alert" className="mt-1 text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
};

const STEPS = {
  RECEIVED: ["IN_REVIEW", "NEEDS_FIX"],
  IN_REVIEW: ["APPROVED", "NEEDS_FIX"],
  NEEDS_FIX: ["IN_REVIEW"],
  APPROVED: [],
};
const STEP = {
  IN_REVIEW: { button: "Mark in review", title: "Mark in review?", text: "Do this after you've submitted it for approval. The owner gets an email and can't change the request while it's in review." },
  APPROVED: { button: "Approve", title: "Approve this request?", text: "The owner gets an email. The saved EIN is deleted. This can't be undone." },
  NEEDS_FIX: { button: "Needs a fix", title: "What needs fixing?", text: "The owner sees these words on their page and in an email, so keep them plain." },
};

const StepDialog = ({ token, request, next, onClose, onDone }) => {
  const id = useId();
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const step = STEP[next];
  const needsReason = next === "NEEDS_FIX";

  const save = async () => {
    if (needsReason && !reason.trim()) {
      setError("Say what the owner needs to fix.");
      return;
    }
    setError("");
    setSaving(true);
    try {
      onDone(await reviewTextingRequest(token, request.id, {
        status: next,
        reason: needsReason ? reason.trim() : null,
        version: request.version,
      }));
    } catch (err) {
      setError(askErrorMessage(err, "Couldn't save that. Try again."));
      setSaving(false);
    }
  };

  return (
    <Dialog title={step.title} onClose={onClose}>
      <p className="text-sm text-slate-700">{step.text}</p>
      {needsReason && (
        <div className="mt-4">
          <label htmlFor={id} className="block text-sm font-medium text-slate-700 mb-1">
            Reason
          </label>
          <textarea
            id={id}
            rows={4}
            maxLength={1000}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full p-3 rounded-lg border border-slate-300 text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
        </div>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          {error}
        </p>
      )}
      <div className="mt-6 flex flex-col-reverse sm:flex-row gap-3 sm:justify-end">
        <button type="button" onClick={onClose} className={BTN_OUTLINE}>
          Cancel
        </button>
        <button type="button" onClick={save} disabled={saving} className={`${BTN_PRIMARY} disabled:opacity-60`}>
          {saving ? "Saving…" : needsReason ? "Send to owner" : step.button}
        </button>
      </div>
    </Dialog>
  );
};

const Detail = ({ token, id, onBack }) => {
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState("");
  const [next, setNext] = useState(null);

  const load = useCallback(async () => {
    setError("");
    try {
      setDetail(await getTextingRequest(token, id));
    } catch (err) {
      setError(loadMessage(err));
    }
  }, [token, id]);
  useEffect(() => {
    load();
  }, [load]);

  const back = (
    <button type="button" onClick={onBack} className={BTN_OUTLINE}>
      <ArrowLeft size={16} aria-hidden="true" />
      All requests
    </button>
  );
  if (error) return <div className="space-y-4">{back}<Problem message={error} onRetry={load} /></div>;
  if (!detail) return <Skeleton label="Loading the request" />;

  const r = detail.request;
  return (
    <>
    <div className="space-y-6">
      {back}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{detail.organizationName || r.legalName}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <StatusChip status={r.status} />
            <span className="text-sm text-slate-500">
              Organization {detail.organizationId} · sent {shortDate(r.submittedAt)}
            </span>
          </div>
          {r.fixReason && <p className="mt-2 text-sm text-slate-700">Asked the owner to fix: {r.fixReason}</p>}
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          {STEPS[r.status].map((s, i) => (
            <button key={s} type="button" onClick={() => setNext(s)} className={i === 0 ? BTN_PRIMARY : BTN_OUTLINE}>
              {STEP[s].button}
            </button>
          ))}
        </div>
      </div>

      <Rows
        title="Business"
        rows={[
          ["Legal business name", r.legalName],
          ["Name customers know", r.customerFacingName],
          ["Company type", labelFor(COMPANY_TYPES, r.companyType)],
          ["Street address", r.street],
          ["Suite or unit", r.street2],
          ["City", r.city],
          ["State", r.state],
          ["ZIP code", r.postalCode],
          ["Website", r.website],
          ["Privacy policy link", r.privacyPolicyUrl],
          ["Terms link", r.termsUrl],
        ]}
      >
        <Ein key={r.version} token={token} request={r} onViewed={() => getTextingRequest(token, id).then(setDetail).catch(() => {})} />
        {detail.einViews?.length > 0 && (
          <p className="mt-2 text-sm text-slate-500">
            Shown {detail.einViews.length} {detail.einViews.length === 1 ? "time" : "times"}, last on{" "}
            {new Date(detail.einViews[0].viewedAt).toLocaleString("en-US")}.
          </p>
        )}
      </Rows>

      <Rows
        title="Contact person"
        rows={[
          ["First name", r.contactFirstName],
          ["Last name", r.contactLastName],
          ["Email", r.contactEmail],
          ["Phone", r.contactPhone],
        ]}
      />

      <Rows
        title="How customers agree"
        rows={[
          ["How they agree", labelFor(OPT_IN_TYPES, r.optInType)],
          ["Public link to the picture", detail.proofUrl],
        ]}
      >
        {detail.proofUrl && (
          <a href={detail.proofUrl} target="_blank" rel="noopener noreferrer" className="inline-block mt-2 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500">
            <img src={proofImageUrl(detail.proofUrl)} alt="How customers agree (opens the public link in a new tab)" className="max-h-80 rounded-lg border border-slate-200" />
          </a>
        )}
      </Rows>

      <Rows title="Filled in by Reputul" rows={filledInRows(r.filledIn)}>
        <p className="pt-3 border-t border-slate-100 text-sm text-slate-500">
          {r.certifiedByName} confirmed on {shortDate(r.certifiedAt)}: "{r.certificationText}"
        </p>
      </Rows>
    </div>

      {/* Outside the spaced list, whose margin would push the dialog's backdrop down */}
      {next && (
        <StepDialog
          token={token}
          request={r}
          next={next}
          onClose={() => setNext(null)}
          onDone={(saved) => {
            setDetail(saved);
            setNext(null);
          }}
        />
      )}
    </>
  );
};

const RequestList = ({ token, onOpen }) => {
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setError("");
    try {
      setData(await listTextingRequests(token, page));
    } catch (err) {
      setError(loadMessage(err));
    }
  }, [token, page]);
  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Texting requests</h1>
      {error ? (
        <Problem message={error} onRetry={load} />
      ) : !data ? (
        <Skeleton label="Loading requests" />
      ) : data.items.length === 0 ? (
        <div className={`${CARD} p-6`}>
          <h2 className="text-lg font-bold text-slate-900">No requests yet</h2>
          <p className="mt-1 text-sm text-slate-500">You'll get an email when a business asks for texting.</p>
        </div>
      ) : (
        <ul className={`${CARD} divide-y divide-slate-100`}>
          {data.items.map((r) => (
            <li key={r.id} className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-bold text-slate-900 break-words">{r.organizationName || r.legalName}</p>
                <p className="text-sm text-slate-500">
                  {r.legalName} · sent {shortDate(r.submittedAt)}
                </p>
              </div>
              <div className="flex items-center justify-between gap-4">
                <StatusChip status={r.status} />
                <button type="button" onClick={() => onOpen(r.id)} className={BTN_OUTLINE} aria-label={`Open ${r.organizationName || r.legalName}`}>
                  Open
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {data?.totalPages > 1 && (
        <div className="flex items-center justify-between gap-3">
          <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)} className={`${BTN_OUTLINE} disabled:opacity-60`}>
            Newer
          </button>
          <span className="text-sm text-slate-500">
            Page {page + 1} of {data.totalPages}
          </span>
          <button type="button" disabled={page + 1 >= data.totalPages} onClick={() => setPage(page + 1)} className={`${BTN_OUTLINE} disabled:opacity-60`}>
            Older
          </button>
        </div>
      )}
    </div>
  );
};

const AdminTextingPage = () => {
  const { token } = useAuth();
  const [params, setParams] = useSearchParams();
  const open = params.get("request");
  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {open && /^\d+$/.test(open) ? (
          <Detail key={open} token={token} id={open} onBack={() => setParams({})} />
        ) : (
          <RequestList token={token} onOpen={(id) => setParams({ request: String(id) })} />
        )}
      </div>
    </div>
  );
};

export default AdminTextingPage;
