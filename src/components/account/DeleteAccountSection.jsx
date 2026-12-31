// ADDED (account deletion): "Delete account" card + confirmation, used on Account & Billing and Profile.
// The server decides what goes: the last owner deletes the whole organization; anyone else leaves it.
import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { buildUrl, API_ENDPOINTS } from '../../config/api';
import { useAuth } from '../../context/AuthContext';

const PREVIEW_URL = '/api/v1/users/profile/deletion-preview';

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

const DeleteAccountSection = ({ onDeleted }) => {
  const { token, user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [typed, setTyped] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  const email = user?.email || '';
  const matches = typed.trim().length > 0 && (!email || typed.trim().toLowerCase() === email.toLowerCase());

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoadingPreview(true);
    setError('');
    axios
      .get(buildUrl(PREVIEW_URL), { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => !cancelled && setPreview(r.data))
      .catch((err) => !cancelled && setError(err.response?.data?.error || 'Could not load account details.'))
      .finally(() => !cancelled && setLoadingPreview(false));
    return () => {
      cancelled = true;
    };
  }, [open, token]);

  const close = () => {
    setOpen(false);
    setTyped('');
    setError('');
  };

  const handleDelete = async () => {
    setDeleting(true);
    setError('');
    try {
      await axios.delete(buildUrl(API_ENDPOINTS.USERS.PROFILE), {
        headers: { Authorization: `Bearer ${token}` },
        data: { confirmEmail: typed.trim() },
      });
      if (onDeleted) {
        onDeleted();
      } else {
        logout();
        window.location.assign('/login?accountDeleted=1');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Your account was not deleted. Please try again.');
      setDeleting(false);
    }
  };

  const orgWide = preview?.scope === 'ORGANIZATION';

  return (
    <section aria-labelledby="delete-account-heading" className="p-6 border-2 border-red-200 rounded-2xl bg-red-50">
      <h4 id="delete-account-heading" className="font-bold text-red-900 text-lg mb-2">Delete account</h4>
      <p className="text-red-800 text-sm mb-4">
        Permanently delete your account. If you're the account owner, this deletes your whole organization and all its
        data. <strong>This can't be undone.</strong>
      </p>

      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="bg-red-600 text-white px-5 py-2.5 rounded-xl font-semibold hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
        >
          Delete account…
        </button>
      ) : (
        <div role="dialog" aria-modal="false" aria-labelledby="delete-account-heading" className="bg-white rounded-xl border border-red-200 p-4 space-y-4">
          {loadingPreview && <p className="text-sm text-gray-600">Checking what will be deleted…</p>}

          {preview && !preview.allowed && (
            <p className="text-sm text-gray-800">This account can't be deleted. It's a demo or review account.</p>
          )}

          {preview && preview.allowed && (
            <>
              {orgWide ? (
                <div className="text-sm text-gray-800 space-y-2">
                  <p><strong>This deletes your organization and everything in it:</strong></p>
                  <ul className="list-disc ml-5 space-y-1">
                    <li>{plural(preview.businesses, 'business')}, with all their reviews, customers, contacts and review requests</li>
                    <li>templates, campaigns, automations and widgets</li>
                    <li>your Google and Facebook connections (Reputul's access is revoked)</li>
                    {/* ADDED (sms disconnect): the number can't be recovered, so say so before they confirm */}
                    {preview.textingNumberReleased && (
                      <li>
                        <strong>your texting number, which is permanently released.</strong> You can't get it back, even
                        if you sign up again.
                      </li>
                    )}
                    {preview.teammatesRemoved > 0 && (
                      <li><strong>{plural(preview.teammatesRemoved, 'teammate')}' accounts</strong></li>
                    )}
                  </ul>
                  <p>Your subscription is cancelled right away. Download anything you need first.</p>
                </div>
              ) : (
                <p className="text-sm text-gray-800">
                  This deletes your login. Your organization and its data stay; what you created moves to a teammate.
                </p>
              )}

              <label htmlFor="delete-account-confirm" className="block text-sm font-medium text-gray-900">
                Type your email{email ? <> (<span className="font-mono">{email}</span>)</> : null} to confirm
              </label>
              <input
                id="delete-account-confirm"
                type="email"
                autoComplete="off"
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500"
              />
            </>
          )}

          {error && (
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={close}
              disabled={deleting}
              className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50"
            >
              Cancel
            </button>
            {preview?.allowed && (
              <button
                type="button"
                onClick={handleDelete}
                disabled={!matches || deleting}
                className="px-4 py-2 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
              >
                {deleting ? 'Deleting…' : orgWide ? 'Delete organization permanently' : 'Delete my account'}
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

export default DeleteAccountSection;
