// Alerts on this device, also while Lovi is closed. The sender is sender/api/push.js on Vercel.
import { ref, set, remove } from 'firebase/database';
import { auth, rtdb } from '../services/firebase';
import { PUSH_PUBLIC_KEY, alertFor } from '../../sender/alertText.js';

const SENDER = 'https://lovi-alerts.vercel.app/api/push';
const CHOICE = 'lovi_alerts'; // 'on' | 'off'
const canPush = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const choice = () => { try { return localStorage.getItem(CHOICE); } catch { return null; } };
const choose = (value) => { try { localStorage.setItem(CHOICE, value); } catch { /* private mode */ } };
const slow = (promise, ms) => Promise.race([promise, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);

function myDevice() {
  let id = localStorage.getItem('lovi_device');
  if (!id) localStorage.setItem('lovi_device', id = crypto.randomUUID());
  return ref(rtdb, `push_devices/${auth.currentUser.uid}/${id}`);
}

/** 'on' | 'off' | 'blocked' | 'install' (iPhone: only works from the Home Screen) | 'unsupported' */
export function alertState() {
  if (!canPush()) return 'standalone' in navigator && !navigator.standalone ? 'install' : 'unsupported';
  if (Notification.permission === 'denied') return 'blocked';
  return Notification.permission === 'granted' && choice() === 'on' ? 'on' : 'off';
}

async function register() {
  const { pushManager } = await slow(navigator.serviceWorker.ready, 10000);
  let sub = await pushManager.getSubscription();
  const key = sub?.options?.applicationServerKey;
  const sameKey = key && btoa(String.fromCharCode(...new Uint8Array(key))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '') === PUSH_PUBLIC_KEY;
  if (sub && !sameKey) { await sub.unsubscribe(); sub = null; } // made with an older key
  sub ||= await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: PUSH_PUBLIC_KEY });
  const { endpoint, keys } = sub.toJSON();
  await slow(set(myDevice(), { endpoint, p256dh: keys.p256dh, auth: keys.auth }), 10000);
  choose('on');
}

export async function turnOnAlerts() {
  if (await Notification.requestPermission() !== 'granted') return alertState();
  if (!rtdb || !auth?.currentUser) throw new Error('not signed in');
  await register();
  return alertState();
}

/** Also used when signing out, so the next person on this device never gets your alerts */
export async function turnOffAlerts(signingOut = false) {
  if (!signingOut) choose('off');
  if (!canPush()) return;
  try { if (rtdb && auth?.currentUser) await slow(remove(myDevice()), 3000); } catch { /* the sender drops it once the push address is gone */ }
  try { await (await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription())?.unsubscribe(); } catch { /* already gone */ }
}

/** On opening the app: browsers change push addresses now and then, so save the current one again */
export function refreshAlerts() {
  if (rtdb && auth?.currentUser && canPush() && Notification.permission === 'granted' && choice() !== 'off') register().catch((e) => console.warn('[alerts]', e.message));
}

async function send(body) {
  if (!auth?.currentUser) return false;
  try {
    const r = await fetch(SENDER, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await auth.currentUser.getIdToken()}` }, body: JSON.stringify(body) });
    return r.ok && (await r.json()).sent > 0;
  } catch (e) { console.warn('[alerts]', e.message); return false; }
}
export const notifyPartner = (kind, room) => send({ kind, room });
export const sendTestAlert = () => send({ kind: 'test' });

/** For browsers without push: shows it while Lovi is still open in the background */
export async function alertHere(kind, name) {
  if (!('Notification' in window) || Notification.permission !== 'granted' || choice() === 'off' || alertState() === 'on') return;
  const { title, ...rest } = alertFor(kind, name);
  try { await (await navigator.serviceWorker.ready).showNotification(title, { body: rest.body, tag: rest.tag, icon: '/icon-192.png', data: { url: rest.url } }); } catch { /* not supported */ }
}
