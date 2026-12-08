// ADDED (owner alerts): turn phone/browser alerts (Web Push) on and off for this device.
import axios from 'axios';
import { buildUrl, API_ENDPOINTS } from '../config/api';

const SW_URL = '/sw.js';

export const isPushSupported = () =>
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator &&
  'PushManager' in window &&
  'Notification' in window;

export const isIos = () =>
  typeof navigator !== 'undefined' &&
  (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

// On iPhone, push only works once Reputul is opened from the Home Screen.
export const isStandalone = () =>
  typeof window !== 'undefined' &&
  ((window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
    window.navigator.standalone === true);

export const urlBase64ToUint8Array = (base64) => {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const raw = window.atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
};

const auth = (token) => ({ headers: { Authorization: `Bearer ${token}` } });

export const getCurrentSubscription = async () => {
  if (!isPushSupported()) return null;
  const reg = await navigator.serviceWorker.getRegistration(SW_URL);
  return reg ? reg.pushManager.getSubscription() : null;
};

/** Asks for permission, subscribes this device and saves it on the server. Throws an Error with a readable message. */
export const enablePush = async (token) => {
  if (!isPushSupported()) {
    throw new Error(
      isIos()
        ? 'On iPhone, add Reputul to your Home Screen first (Share, then Add to Home Screen), then open it from there.'
        : "This browser can't show alerts. Try Chrome, Edge, Firefox or Safari."
    );
  }
  const { data: config } = await axios.get(buildUrl(API_ENDPOINTS.NOTIFICATIONS.PUSH_CONFIG), auth(token));
  if (!config?.enabled || !config.publicKey) {
    throw new Error("Phone alerts aren't set up yet. Email alerts still work.");
  }
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    throw new Error('Alerts are blocked for this site. Allow notifications in your browser or phone settings, then try again.');
  }
  const reg = await navigator.serviceWorker.register(SW_URL);
  await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(config.publicKey),
    });
  }
  const json = sub.toJSON();
  await axios.post(
    buildUrl(API_ENDPOINTS.NOTIFICATIONS.PUSH_SUBSCRIPTIONS),
    { endpoint: json.endpoint, keys: { p256dh: json.keys.p256dh, auth: json.keys.auth } },
    auth(token)
  );
  return sub;
};

/** Stops alerts on this device, on the server and in the browser. */
export const disablePush = async (token) => {
  const sub = await getCurrentSubscription();
  if (!sub) return;
  await axios.delete(buildUrl(API_ENDPOINTS.NOTIFICATIONS.PUSH_SUBSCRIPTIONS), {
    ...auth(token),
    data: { endpoint: sub.endpoint },
  });
  await sub.unsubscribe();
};

export const sendTestPush = (token) =>
  axios.post(buildUrl(API_ENDPOINTS.NOTIFICATIONS.PUSH_TEST), {}, auth(token));
