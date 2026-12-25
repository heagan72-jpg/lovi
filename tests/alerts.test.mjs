// The alert sender: who may alert whom, and what is said. No real network. Run: node tests/alerts.test.mjs
import assert from 'node:assert/strict';
import webpush from 'web-push';
import { alertFor } from '../sender/alertText.js';
import handler from '../sender/api/push.js';

assert.deepEqual(alertFor('hug', 'Mika'), { title: 'Mika sent you a hug', body: 'Open Lovi to send one back.', url: '/#dashboard', tag: 'lovi-hug' });
assert.equal(alertFor('booth', '', 'LOVI-12').url, '/?booth=LOVI-12#photobooth');
assert.equal(alertFor('booth', 'x', '//evil.com').url, '/#photobooth');
assert.equal(alertFor('constructor', 'x'), null);

process.env.PUSH_PRIVATE_KEY = 'test';
const token = `x.${Buffer.from(JSON.stringify({ user_id: 'me' })).toString('base64url')}.y`;
const good = { endpoint: 'https://fcm.googleapis.com/a', p256dh: 'k', auth: 'a' };
let data; let calls; let pushed; let dead = false; let refuse = false;
globalThis.fetch = async (url, { method }) => {
  const path = new URL(url).pathname.slice(1, -5); calls.push(`${method} ${path}`);
  return { ok: !refuse, status: refuse ? 401 : 200, json: async () => data[path] ?? null };
};
webpush.sendNotification = async (sub, text) => { if (dead) throw Object.assign(new Error('gone'), { statusCode: 410 }); pushed.push([sub.endpoint, JSON.parse(text).title]); };
async function ask(body, { auth = `Bearer ${token}`, origin = 'https://lovi-app.web.app', method = 'POST' } = {}) {
  calls = []; pushed = []; const out = { headers: {} };
  const res = { setHeader: (k, v) => { out.headers[k] = v; }, status(c) { out.code = c; return this; }, json(b) { out.body = b; return this; }, end() { return this; } };
  await handler({ method, headers: { origin, authorization: auth }, body }, res); return out;
}
data = { 'users/me/name': 'Mika', 'users/me/partnerId': 'you', 'push_devices/you': { phone: good, trap: { ...good, endpoint: 'https://fcm.googleapis.com.evil.com/a' }, local: { ...good, endpoint: 'https://localhost/a' }, plain: { ...good, endpoint: 'http://fcm.googleapis.com/a' } } };

let r = await ask({ kind: 'letter', title: 'my own words' });
assert.equal(r.body.sent, 1); assert.deepEqual(pushed, [[good.endpoint, 'Mika wrote you a letter']]); // only real push services, only our wording
assert.equal(r.headers['Access-Control-Allow-Origin'], 'https://lovi-app.web.app');
assert.equal((await ask({ kind: 'hug' }, { origin: 'https://evil.com' })).headers['Access-Control-Allow-Origin'], undefined);
assert.equal((await ask({ kind: 'nope' })).code, 400);
assert.equal((await ask({ kind: 'hug' }, { auth: '' })).code, 401); assert.equal(calls.length, 0);
assert.equal((await ask({}, { method: 'GET' })).code, 405);
dead = true; r = await ask({ kind: 'hug' }); assert.equal(r.body.sent, 0); assert(calls.includes('DELETE push_devices/you/phone')); dead = false;
refuse = true; assert.equal((await ask({ kind: 'hug' })).code, 401); assert.equal(pushed.length, 0); refuse = false;
data['users/me/partnerId'] = null; assert.equal((await ask({ kind: 'hug' })).body.sent, 0); assert.equal(pushed.length, 0);
console.log('alerts ok');
