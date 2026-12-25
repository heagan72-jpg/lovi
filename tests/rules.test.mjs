// Checks database.rules.json and firestore.rules against Google's local emulators (no real data involved).
// Run: npm run test:rules   (needs the Firebase CLI and Java 21+)
import assert from 'node:assert/strict';
import { initializeApp } from 'firebase/app';
import { getDatabase, connectDatabaseEmulator, ref, get, set, update, remove } from 'firebase/database';
import { getFirestore, connectFirestoreEmulator, doc, getDoc, setDoc, collection, getDocs, setLogLevel } from 'firebase/firestore';

setLogLevel('silent');
console.warn = () => {}; // refused writes are expected here
const PROJECT = 'demo-lovi';
function open(name, token) {
  const app = initializeApp({ projectId: PROJECT, apiKey: 'x', databaseURL: `http://127.0.0.1:9000?ns=${PROJECT}-default-rtdb` }, name);
  const r = getDatabase(app);
  const f = getFirestore(app);
  const opts = token ? { mockUserToken: token } : {};
  connectDatabaseEmulator(r, '127.0.0.1', 9000, opts);
  connectFirestoreEmulator(f, '127.0.0.1', 8080, opts);
  return { r, f, uid: name };
}
const uid = (c) => c.repeat(28);
const user = (c) => open(uid(c), { sub: uid(c), user_id: uid(c), email: `${c.toLowerCase()}.x@test.dev` });
const admin = open('admin', 'owner');
const anon = open('anon');
const [A, B, C, D, E, F] = ['A', 'B', 'C', 'D', 'E', 'F'].map(user); // C+D are an older couple; E and F are strangers

const R = (u, p) => get(ref(u.r, p));
const W = (u, p, v) => set(ref(u.r, p), v);
const FR = (u, p) => getDoc(doc(u.f, p));
const FW = (u, p, v) => setDoc(doc(u.f, p), v, { merge: true });
let n = 0;
const yes = async (what, p) => { n++; try { await p; } catch (e) { assert.fail(`should be allowed: ${what} (${e.message})`); } };
const no = async (what, p) => { n++; await assert.rejects(p, /permission/i, `should be refused: ${what}`); };

const OLD = 'couple-1700000000000';
const NEW = `couple_${A.uid}_${B.uid}`;
await set(ref(admin.r), {
  users: {
    [A.uid]: { name: 'A', email: 'a.x@test.dev', coupleCode: 'LOVI-AAAAAAAA' },
    [B.uid]: { name: 'B', coupleCode: 'LOVI-BBBBBBBB' },
    [C.uid]: { name: 'C', coupleCode: 'LOVI-CCCC', coupleId: OLD, partnerId: D.uid },
    [D.uid]: { name: 'D', coupleCode: 'LOVI-CCCC', coupleId: OLD, partnerId: C.uid },
    [E.uid]: { name: 'E', coupleCode: 'LOVI-EEEEEEEE' },
  },
  couples: { [OLD]: { userAId: C.uid, userBId: D.uid } },
  invite_codes: { OLDX: { id: C.uid, email: 'c.x@test.dev', name: 'C' } },
  memories: { [OLD]: { items: [] }, default: { items: [] } },
});
await Promise.all([[C, D], [D, C]].map(([u, p]) => FW(admin, `users/${u.uid}`, { coupleId: OLD, partnerId: p.uid })));
await FW(admin, `letters/${OLD}`, { items: ['secret'] });

const link = (me, other, id, extra = {}) => update(ref(me.r), {
  [`users/${me.uid}/coupleId`]: id, [`users/${me.uid}/partnerId`]: other.uid, [`users/${me.uid}/isUserA`]: false,
  [`users/${me.uid}/isUnpaired`]: null, [`users/${me.uid}/pairEmail`]: null,
  [`users/${other.uid}/coupleId`]: id, [`users/${other.uid}/partnerId`]: me.uid, [`users/${other.uid}/isUserA`]: true,
  [`users/${other.uid}/isUnpaired`]: null, [`users/${other.uid}/pairEmail`]: null, ...extra,
});
const unlink = (me, other, extra = {}) => update(ref(me.r, `users/${other.uid}`), {
  coupleId: null, partnerId: null, isPaired: false, isUnpaired: true, coupleCode: null, pairEmail: null, ...extra,
});

// Nobody browses
for (const p of ['/', 'users', 'couples', 'invite_codes', 'email_lookup', 'memoryItems', 'unknown/x']) {
  await no(`stranger reads ${p}`, R(E, p));
  await no(`signed-out reads ${p}`, R(anon, p));
}
await no('signed-out writes', W(anon, `users/${A.uid}/name`, 'x'));
await no('listing Firestore users', getDocs(collection(E.f, 'users')));

// Lookup records
await yes('publish my code', W(A, 'invite_codes/AAAAAAAA', { id: A.uid }));
await yes('look up a code', R(B, 'invite_codes/AAAAAAAA'));
await no('take over a code', W(E, 'invite_codes/AAAAAAAA', { id: E.uid }));
await no('profile inside a code', W(A, 'invite_codes/AAAAAAAA', { id: A.uid, email: 'x' }));
await no('read an old record that holds an email', R(E, 'invite_codes/OLDX'));
await yes('publish my email', W(A, 'email_lookup/a,x@test,dev', { id: A.uid }));
await no('claim someone\'s email', W(E, 'email_lookup/b,x@test,dev', { id: E.uid }));

// Pairing by code
await no('read a stranger\'s profile', R(B, `users/${A.uid}`));
await no('pair without the code', link(E, A, `couple_${A.uid}_${E.uid}`));
await W(E, `users/${E.uid}/joinCode`, 'LOVI-WRONGXXX');
await no('pair with a wrong code', link(E, A, `couple_${A.uid}_${E.uid}`));
await W(B, `users/${B.uid}/joinCode`, 'LOVI-AAAAAAAA');
await no('pair into someone else\'s couple', link(B, A, OLD));
await no('rename the partner while pairing', link(B, A, NEW, { [`users/${A.uid}/name`]: 'hacked' }));
await yes('pair with the right code', link(B, A, NEW));
await yes('read my partner', R(B, `users/${A.uid}`));
await no('change my partner\'s profile', W(B, `users/${A.uid}/name`, 'x'));

// Alert addresses: mine to save, my partner's to use or clear, nobody else's
const device = { endpoint: 'https://fcm.googleapis.com/x', p256dh: 'k', auth: 'a' };
await yes('save my device', W(A, `push_devices/${A.uid}/phone`, device));
await yes('partner reads it', R(B, `push_devices/${A.uid}`));
await no('stranger reads it', R(E, `push_devices/${A.uid}`));
await no('signed-out reads it', R(anon, `push_devices/${A.uid}`));
await no('partner changes it', W(B, `push_devices/${A.uid}/phone`, { ...device, auth: 'b' }));
await no('partner adds one', W(B, `push_devices/${A.uid}/other`, device));
await no('stranger removes it', remove(ref(E.r, `push_devices/${A.uid}/phone`)));
await no('anything else in it', W(A, `push_devices/${A.uid}/phone`, { ...device, note: 'x' }));
await yes('partner clears a dead one', remove(ref(B.r, `push_devices/${A.uid}/phone`)));
await yes('save it again', W(A, `push_devices/${A.uid}/phone`, device));

await W(E, `users/${E.uid}/joinCode`, 'LOVI-AAAAAAAA');
await no('push out an existing partner with the right code', link(E, A, `couple_${A.uid}_${E.uid}`));

// Couple records, both id styles
for (const [id, inside, outside] of [[NEW, [A, B], [C, E]], [OLD, [C, D], [A, E]]]) {
  for (const store of ['couples', 'memoryItems', 'cinema', 'vinyl_shelf']) {
    for (const u of inside) { await yes(`${store} write`, W(u, `${store}/${id}/x`, 1)); await yes(`${store} read`, R(u, `${store}/${id}`)); }
    for (const u of outside) { await no(`${store} read`, R(u, `${store}/${id}`)); await no(`${store} write`, W(u, `${store}/${id}/x`, 2)); }
  }
  const low = id.toLowerCase();
  for (const p of [`live_events/couple_${id}`, `live_events/couple_${id}_stream`, `live_queue/couple_${id}/m`, `webrtc_signals/couple_${id}/s`, `room_positions/couple_${low}`, `mini_games/game_quiz_${low}`]) {
    for (const u of inside) { await yes(p, W(u, p, { a: 1 })); await yes(p, R(u, p)); }
    for (const u of outside) { await no(p, R(u, p)); await no(p, W(u, p, { a: 2 })); }
  }
}
await no('the old shared list', R(E, 'memories/default'));
await yes('my older couple list', R(C, `memories/${OLD}`));
await yes('solo storage', W(E, `memoryItems/solo_${E.uid}/x`, 1));
await no('someone\'s solo storage', R(A, `memoryItems/solo_${E.uid}`));

// Claiming an older couple
await no('point my profile at an older couple', W(E, `users/${E.uid}/coupleId`, OLD));

// Disconnecting
await no('stranger disconnects a couple', unlink(E, A));
await no('disconnect but leave the code usable', unlink(B, A, { coupleCode: 'LOVI-AAAAAAAA' }));
await yes('disconnect my partner', unlink(B, A));
await no('reconnect with the old code', link(B, A, NEW));
await no('read them afterwards', R(B, `users/${A.uid}`));
await no('alert them afterwards', R(B, `push_devices/${A.uid}`));
await update(ref(B.r, `users/${B.uid}`), { coupleId: null, partnerId: null });

// Pairing by email needs both people
await no('email known, but they never entered mine', link(E, B, `couple_${B.uid}_${E.uid}`));
await W(B, `users/${B.uid}/pairEmail`, 'e.x@test.dev');
await no('a third person uses that opening', link(F, B, `couple_${B.uid}_${F.uid}`));
await yes('both entered each other', link(E, B, `couple_${B.uid}_${E.uid}`));

// Firestore
for (const store of ['couples', 'rooms', 'cinema', 'letters', 'sticky_notes', 'events', 'capsules', 'photobooth', 'vinyl_shelf']) {
  await yes(`${store} new id`, FW(A, `${store}/${NEW}`, { x: 1 }));
  await yes(`${store} old id`, FW(C, `${store}/${OLD}`, { x: 1 }));
  await yes(`${store} partner reads`, FR(D, `${store}/${OLD}`));
  await no(`${store} stranger reads`, FR(E, `${store}/${OLD}`));
  await no(`${store} stranger reads`, FR(E, `${store}/${NEW}`));
  await no(`${store} stranger writes`, FW(E, `${store}/${NEW}`, { x: 2 }));
}
await yes('solo letters', FW(E, `letters/solo_${E.uid}`, { x: 1 }));
await yes('unpaired placeholder id', FW(E, `letters/${E.uid}_partner-pending`, { x: 1 }));
await no('shared default', FR(E, 'letters/default'));
for (const s of ['mini_games', 'live_events']) {
  await yes(`${s} new id`, FW(A, `${s}/game_quiz_${NEW.toLowerCase()}`, { x: 1 }));
  await yes(`${s} old id`, FW(C, `${s}/game_quiz_${OLD}`, { x: 1 }));
  await no(`${s} stranger`, FR(E, `${s}/game_quiz_${OLD}`));
}
await no('wildcard couple id', (async () => {
  await FW(E, `users/${E.uid}`, { coupleId: `.*|x_${E.uid}` }).catch(() => {});
  await FR(E, `mini_games/game_quiz_${OLD}`);
})());
await no('write someone\'s profile', FW(E, `users/${C.uid}`, { name: 'x' }));
await no('read someone\'s profile', FR(E, `users/${C.uid}`));
await yes('read my partner', FR(C, `users/${D.uid}`));
await no('unknown collection', FW(E, 'other/x', { x: 1 }));
await no('delete someone\'s record', remove(ref(E.r, `couples/${OLD}`)));

console.log(`rules: ${n} checks passed`);
process.exit(0);
