// Alerts your partner's devices when Lovi is closed. Runs on Vercel (project lovi-alerts, deployed from the sender folder); needs PUSH_PRIVATE_KEY there.
// It has no database rights of its own: every read uses the caller's sign-in, so the database rules
// decide whether the two people are really a couple.
import webpush from 'web-push';
import { PUSH_PUBLIC_KEY, alertFor } from '../alertText.js';

const DB = 'https://lovi-73a1e-default-rtdb.asia-southeast1.firebasedatabase.app';
const SITES = ['https://lovi-app.web.app', 'https://lovi-73a1e.web.app', 'https://lovi-73a1e.firebaseapp.com', 'http://localhost:5173'];
// Addresses come from the database, so only real push services are ever contacted
const PUSH_HOST = /^(fcm\.googleapis\.com|.+\.push\.apple\.com|.+\.notify\.windows\.com|.+\.push\.services\.mozilla\.com)$/;
const isPushAddress = (url) => { try { const u = new URL(url); return u.protocol === 'https:' && !u.port && PUSH_HOST.test(u.hostname); } catch { return false; } };

export const config = { maxDuration: 20 };

export default async function handler(req, res) {
  if (SITES.includes(req.headers.origin)) res.setHeader('Access-Control-Allow-Origin', req.headers.origin);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'POST');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!process.env.PUSH_PRIVATE_KEY) return res.status(503).json({ error: 'Alerts are not set up' });

  const token = (req.headers.authorization || '').replace(/^Bearer /, '');
  let me;
  try { me = JSON.parse(Buffer.from(token.split('.')[1], 'base64url')).user_id; } catch { /* refused below */ }
  if (!/^[\w-]{1,128}$/.test(me || '')) return res.status(401).json({ error: 'Sign in first' });

  // Firebase checks the token's signature on each of these
  const db = async (path, method = 'GET') => {
    const r = await fetch(`${DB}/${path}.json?auth=${encodeURIComponent(token)}`, { method });
    if (!r.ok) throw Object.assign(new Error('refused'), { status: r.status === 401 ? 401 : 502 });
    return r.json();
  };

  try {
    const { kind, room } = req.body || {};
    const isTest = kind === 'test';
    const [name, partnerId] = await Promise.all([db(`users/${me}/name`), db(`users/${me}/partnerId`)]);
    const alert = alertFor(kind, name, room);
    if (!alert) return res.status(400).json({ error: 'Unknown alert' });
    const to = isTest ? me : partnerId;
    if (!/^[\w-]{1,128}$/.test(to || '')) return res.status(200).json({ sent: 0 });

    const devices = Object.entries(await db(`push_devices/${to}`) || {}).filter(([, d]) => isPushAddress(d?.endpoint)).slice(0, 10);
    if (isTest) await new Promise((r) => setTimeout(r, 5000)); // time to lock the phone
    const results = await Promise.allSettled(devices.map(([, d]) => webpush.sendNotification(
      { endpoint: d.endpoint, keys: { p256dh: d.p256dh, auth: d.auth } }, JSON.stringify(alert),
      { vapidDetails: { subject: SITES[0], publicKey: PUSH_PUBLIC_KEY, privateKey: process.env.PUSH_PRIVATE_KEY.replace(/[^\w-]/g, '') },
        TTL: kind === 'booth' ? 600 : 86400, urgency: 'high', timeout: 8000 })));

    // 404 and 410 mean the app was removed from that device
    await Promise.allSettled(results.map((r, i) => [404, 410].includes(r.reason?.statusCode) && db(`push_devices/${to}/${encodeURIComponent(devices[i][0])}`, 'DELETE')));
    results.forEach((r) => { if (r.reason) console.error('push failed', r.reason.statusCode || r.reason.message); });
    return res.status(200).json({ sent: results.filter((r) => r.status === 'fulfilled').length });
  } catch (e) {
    return res.status(e.status || 500).json({ error: e.status === 401 ? 'Sign in again' : 'Could not send' });
  }
}
