// ADDED (contact bulk actions): add a tag to, or delete, the ticked contacts. They replace the browser's own pop-ups so
// an error shows next to the button and nothing is sent twice.
import React, { useId, useState } from "react";
import { AlertCircle } from "lucide-react";
import Dialog from "../common/Dialog";
import { BTN_PRIMARY, BTN_OUTLINE } from "../dashboard/DashboardSections";
import { contactsApi, handleApiError } from "../../api/Contacts";

export const countContacts = (n) => `${n} contact${n === 1 ? "" : "s"}`;

// While a request runs, Escape, the X and a click outside do nothing: closing would look like cancelling
const stayOpen = () => {};

const BTN_DELETE =
  "inline-flex items-center justify-center min-h-[44px] px-4 rounded-lg bg-red-600 text-white text-sm font-semibold hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-red-500 disabled:opacity-60";

/** Runs one request at a time and keeps the dialog open, with the reason, if it fails. */
const useRequest = (send, onDone) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = async () => {
    if (busy) return;
    setError("");
    setBusy(true);
    try {
      const { data } = await send();
      onDone(data.count);
    } catch (err) {
      setError(handleApiError(err));
      setBusy(false);
    }
  };
  return { busy, error, setError, run };
};

const ErrorText = ({ id, children }) => (
  <p id={id} role="alert" className="flex items-start gap-2 text-sm text-slate-900">
    <AlertCircle size={18} className="text-red-500 shrink-0 mt-0.5" aria-hidden="true" />
    {children}
  </p>
);

const Buttons = ({ onClose, busy, children }) => (
  <div className="flex flex-col-reverse sm:flex-row gap-3 sm:justify-end">
    <button type="button" onClick={onClose} disabled={busy} className={BTN_OUTLINE}>
      Cancel
    </button>
    {children}
  </div>
);

export const AddTagDialog = ({ ids, onClose, onDone }) => {
  const id = useId();
  const [tag, setTag] = useState("");
  const clean = tag.trim().toLowerCase();
  const { busy, error, setError, run } = useRequest(
    () => contactsApi.bulkAddTag(ids, clean),
    (count) => onDone(count, clean)
  );
  const submit = (e) => {
    e.preventDefault();
    if (clean) run();
    else setError("Enter a tag.");
  };
  return (
    <Dialog title={`Add a tag to ${countContacts(ids.length)}`} onClose={busy ? stayOpen : onClose}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div>
          <label htmlFor={id} className="block text-sm font-medium text-slate-700 mb-1">
            Tag
          </label>
          <input
            id={id}
            type="text"
            value={tag}
            onChange={(e) => setTag(e.target.value)}
            maxLength={50}
            autoComplete="off"
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${id}-error` : undefined}
            className="w-full min-h-[44px] px-3 border border-slate-300 rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
        </div>
        {error && <ErrorText id={`${id}-error`}>{error}</ErrorText>}
        <Buttons onClose={onClose} busy={busy}>
          <button type="submit" disabled={busy} className={`${BTN_PRIMARY} disabled:opacity-60`}>
            {busy ? "Adding…" : "Add tag"}
          </button>
        </Buttons>
      </form>
    </Dialog>
  );
};

/** offPage: how many of the ticked contacts aren't in the list on screen, so nobody deletes one they can't see. */
export const DeleteContactsDialog = ({ ids, offPage, onClose, onDone }) => {
  const { busy, error, run } = useRequest(() => contactsApi.bulkDelete(ids), onDone);
  return (
    <Dialog title={`Delete ${countContacts(ids.length)}?`} onClose={busy ? stayOpen : onClose}>
      <div className="space-y-4">
        <p className="text-sm text-slate-700">This can't be undone.</p>
        {offPage > 0 && (
          <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-slate-900">
            This includes {countContacts(offPage)} you ticked earlier that {offPage === 1 ? "isn't" : "aren't"} in the
            list on screen now.
          </p>
        )}
        {error && <ErrorText>{error}</ErrorText>}
        <Buttons onClose={onClose} busy={busy}>
          <button type="button" onClick={run} disabled={busy} className={BTN_DELETE}>
            {busy ? "Deleting…" : `Delete ${countContacts(ids.length)}`}
          </button>
        </Buttons>
      </div>
    </Dialog>
  );
};
