// ADDED (owner alerts): "Notifications" card on Profile. Email / text / phone alerts for new reviews,
// the daily digest of good reviews, and turning on phone alerts for this device. Styled per DESIGN.md.
import React, { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { Bell, Mail, MessageSquare, Smartphone, CalendarDays } from 'lucide-react';
import { buildUrl, API_ENDPOINTS } from '../../config/api';
import { useAuth } from '../../context/AuthContext';
import {
  isPushSupported,
  isIos,
  isStandalone,
  getCurrentSubscription,
  enablePush,
  disablePush,
  sendTestPush,
} from '../../utils/push';

const TOGGLES = [
  {
    key: 'emailAlerts',
    icon: Mail,
    label: 'Email me right away',
    help: 'For 1 to 3 star reviews and private feedback.',
  },
  {
    key: 'pushAlerts',
    icon: Smartphone,
    label: 'Phone alerts',
    help: 'A notice on the phones and computers you turn on below.',
  },
  {
    key: 'smsAlerts',
    icon: MessageSquare,
    label: 'Text me right away',
    help: 'Sent to the phone number on your profile. Message and data rates may apply. Reply STOP to end.',
  },
  {
    key: 'dailyDigest',
    icon: CalendarDays,
    label: 'Daily summary of good reviews',
    help: 'One email each morning listing new 4 and 5 star reviews.',
  },
];

const Toggle = ({ id, checked, disabled, onChange, labelledBy, describedBy }) => (
  <button
    id={id}
    type="button"
    role="switch"
    aria-checked={checked}
    aria-labelledby={labelledBy}
    aria-describedby={describedBy}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-11 w-14 shrink-0 items-center justify-center rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9] focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed`}
  >
    <span
      aria-hidden="true"
      className={`relative h-6 w-11 rounded-full transition-colors duration-150 ${checked ? 'bg-[#6D28D9]' : 'bg-[#CBD5E1]'}`}
    >
      <span
        className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white transition-transform duration-150 ${checked ? 'translate-x-5' : ''}`}
      />
    </span>
  </button>
);

const NotificationSettings = () => {
  const { token } = useAuth();
  const [prefs, setPrefs] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [deviceOn, setDeviceOn] = useState(false);
  const [deviceBusy, setDeviceBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const { data } = await axios.get(buildUrl(API_ENDPOINTS.NOTIFICATIONS.PREFERENCES), {
        headers: { Authorization: `Bearer ${token}` },
      });
      setPrefs(data);
    } catch (err) {
      setLoadError(err.response?.data?.error || "Couldn't load your alert settings.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    load();
    getCurrentSubscription()
      .then((sub) => setDeviceOn(!!sub))
      .catch(() => setDeviceOn(false));
  }, [load]);

  const save = async (key, value) => {
    const previous = prefs;
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    setSaving(key);
    setError('');
    setStatus('');
    try {
      const { data } = await axios.put(
        buildUrl(API_ENDPOINTS.NOTIFICATIONS.PREFERENCES),
        {
          emailAlerts: next.emailAlerts,
          smsAlerts: next.smsAlerts,
          pushAlerts: next.pushAlerts,
          dailyDigest: next.dailyDigest,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setPrefs(data);
      setStatus('Saved.');
    } catch (err) {
      setPrefs(previous);
      setError(err.response?.data?.error || "Your change wasn't saved. Try again.");
    } finally {
      setSaving('');
    }
  };

  const toggleDevice = async () => {
    setDeviceBusy(true);
    setError('');
    setStatus('');
    try {
      if (deviceOn) {
        await disablePush(token);
        setDeviceOn(false);
        setStatus('Phone alerts are off on this device.');
      } else {
        await enablePush(token);
        setDeviceOn(true);
        setStatus('Phone alerts are on for this device.');
      }
      load();
    } catch (err) {
      setError(err.response?.data?.error || err.message || "Couldn't change phone alerts. Try again.");
    } finally {
      setDeviceBusy(false);
    }
  };

  const test = async () => {
    setDeviceBusy(true);
    setError('');
    setStatus('');
    try {
      await sendTestPush(token);
      setStatus('Test sent. It should show up in a few seconds.');
    } catch (err) {
      setError(err.response?.data?.error || "The test didn't go through.");
    } finally {
      setDeviceBusy(false);
    }
  };

  const needsHomeScreen = isIos() && !isStandalone();
  const pushReady = prefs?.pushAvailable !== false;

  return (
    <section
      aria-labelledby="notification-settings-heading"
      aria-busy={loading}
      className="bg-white border border-[#E2E8F0] rounded-lg p-6 md:p-8 text-[#0F172A]"
    >
      <div className="flex items-center gap-3 mb-1">
        <Bell aria-hidden="true" size={20} strokeWidth={1.75} className="text-[#475569]" />
        <h3 id="notification-settings-heading" className="text-[22px] leading-tight font-semibold">
          Notifications
        </h3>
      </div>
      <p className="text-[#475569] mb-6">Find out about new reviews while you're on the job.</p>

      {loading && (
        <div data-testid="notification-settings-loading" className="space-y-4" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-12 rounded-lg bg-[#F1F5F9] animate-pulse" />
          ))}
        </div>
      )}

      {!loading && loadError && (
        <div role="alert" className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-4 text-[#B91C1C]">
          <p className="mb-3">{loadError}</p>
          <button
            type="button"
            onClick={load}
            className="min-h-[44px] px-4 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] font-medium hover:bg-[#F1F5F9] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9] focus-visible:ring-offset-2"
          >
            Try again
          </button>
        </div>
      )}

      {!loading && prefs && (
        <>
          <ul className="divide-y divide-[#E2E8F0] border-y border-[#E2E8F0]">
            {TOGGLES.map(({ key, icon: Icon, label, help }) => {
              const smsBlocked = key === 'smsAlerts' && !prefs.smsPhoneOnFile;
              const description = smsBlocked ? 'Add a mobile number to your profile to turn this on.' : help;
              return (
                <li key={key} className="flex items-center gap-4 py-4">
                  <Icon aria-hidden="true" size={20} strokeWidth={1.75} className="text-[#64748B] shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p id={`notif-${key}-label`} className="font-medium">
                      {label}
                    </p>
                    <p id={`notif-${key}-help`} className="text-sm text-[#475569]">
                      {description}
                    </p>
                  </div>
                  <Toggle
                    id={`notif-${key}`}
                    checked={!!prefs[key]}
                    disabled={saving !== '' || (smsBlocked && !prefs[key])}
                    onChange={(v) => save(key, v)}
                    labelledBy={`notif-${key}-label`}
                    describedBy={`notif-${key}-help`}
                  />
                </li>
              );
            })}
          </ul>

          <div className="mt-6">
            <h4 className="font-semibold mb-1">This device</h4>
            {!pushReady ? (
              <p className="text-sm text-[#475569]">Phone alerts aren't set up yet. Email alerts still work.</p>
            ) : needsHomeScreen ? (
              <p className="text-sm text-[#475569]">
                On iPhone, add Reputul to your Home Screen first: tap Share, then Add to Home Screen. Open Reputul from
                there and come back to this page.
              </p>
            ) : !isPushSupported() ? (
              <p className="text-sm text-[#475569]">This browser can't show alerts. Try Chrome, Edge, Firefox or Safari.</p>
            ) : (
              <>
                <p className="text-sm text-[#475569] mb-3">
                  {deviceOn
                    ? 'This device gets phone alerts.'
                    : 'Turn on alerts here to get a notice on this phone or computer.'}
                  {prefs.pushDevices > 0 && ` ${prefs.pushDevices} device${prefs.pushDevices === 1 ? '' : 's'} on in total.`}
                </p>
                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    onClick={toggleDevice}
                    disabled={deviceBusy}
                    className={`min-h-[44px] px-5 rounded-lg font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9] focus-visible:ring-offset-2 disabled:opacity-60 ${
                      deviceOn
                        ? 'border border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F1F5F9]'
                        : 'bg-[#6D28D9] text-white hover:bg-[#5B21B6]'
                    }`}
                  >
                    {deviceBusy ? 'Working…' : deviceOn ? 'Turn off on this device' : 'Turn on phone alerts'}
                  </button>
                  {deviceOn && (
                    <button
                      type="button"
                      onClick={test}
                      disabled={deviceBusy}
                      className="min-h-[44px] px-5 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] font-medium hover:bg-[#F1F5F9] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9] focus-visible:ring-offset-2 disabled:opacity-60"
                    >
                      Send a test
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </>
      )}

      <div aria-live="polite" className="mt-4 min-h-[1.5rem] text-sm">
        {error && (
          <p role="alert" className="text-[#B91C1C]">
            {error}
          </p>
        )}
        {!error && status && <p className="text-[#047857]">{status}</p>}
      </div>
    </section>
  );
};

export default NotificationSettings;
