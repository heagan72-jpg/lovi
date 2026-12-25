// node tests/sharedlist.test.mjs
import assert from 'node:assert/strict';
import { createSharedLists, applyListChange } from '../src/utils/sharedList.js';

const server = {}; const ears = new Set();
const tick = () => new Promise((r) => setTimeout(r, 5));
const flip = (o) => Object.fromEntries(Object.entries(o).reverse()); // the server returns fields in its own order
const phone = () => {
  const data = new Map(); const p = { online: true, screen: [] };
  const storage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), removeItem: (k) => data.delete(k) };
  p.storage = storage;
  p.start = () => {
    p.lists = createSharedLists({
      storage, retryMs: 20,
      change: async (name, _o, edit) => { await tick(); if (!p.online) throw new Error('offline'); server[name] = JSON.parse(JSON.stringify(edit(server[name] ?? null))); ears.forEach((f) => f()); },
      listen: (name, _o, on) => { const f = () => p.online && on(server[name] ? server[name].map(flip) : null); ears.add(f); f(); return () => ears.delete(f); }
    });
    p.stop = p.lists.subscribe('notes', 'c', 'k', (l) => { p.screen = l; p.show(); });
  };
  p.show = () => p.lists.save('notes', 'c', 'k', p.screen); // the app saves whatever is on screen after every change
  p.add = (id, extra) => { p.screen = [{ id, by: 'x', ...extra }, ...p.screen]; return p.show(); };
  p.del = (id) => { p.screen = p.screen.filter((n) => n.id !== id); return p.lists.remove('notes', 'c', 'k', id); };
  p.ids = () => p.screen.map((n) => n.id).sort().join('');
  return p;
};
const ids = () => server.notes.map((n) => n.id).sort().join('');
const settle = () => new Promise((r) => setTimeout(r, 60));

// A new phone with nothing on it does not wipe the server
server.notes = [{ id: 'a', by: 'x' }];
const m = phone(); m.start(); const r = phone(); r.start();
await settle(); assert.equal(ids(), 'a'); assert.equal(m.ids(), 'a');

// Both write at the same moment: nobody loses anything
m.add('b'); r.add('c'); await settle();
assert.equal(ids(), 'abc'); assert.equal(m.ids(), 'abc'); assert.equal(r.ids(), 'abc');
assert.equal(server.notes.length, 3);

// Deleting reaches the other person and stays deleted, also when their screen still shows it
const old = r.screen;
m.del('a'); await settle();
assert.equal(r.ids(), 'bc');
await r.lists.save('notes', 'c', 'k', old); await settle();
assert.equal(ids(), 'bc');

// A phone that slept through a letter does not erase it when it writes next
r.online = false; m.add('d'); m.del('b'); await settle();
r.add('e'); await settle();
assert.equal(ids(), 'cd');
r.online = true; await settle(); await settle();
assert.equal(ids(), 'cde'); assert.equal(m.ids(), 'cde'); assert.equal(r.ids(), 'cde');

// Written and deleted offline, then the app was closed: both go out at the next start
r.stop(); r.online = false; r.start(); r.add('f'); r.del('c'); await settle(); r.stop();
const unsent = r.storage.getItem('k_unsent'); assert.ok(unsent);
r.online = true; r.start(); await settle();
assert.equal(ids(), 'def'); assert.equal(m.ids(), 'def'); assert.equal(r.storage.getItem('k_unsent'), null);

// Changing an item reaches the other person, and an old copy does not undo it
const before = r.screen;
m.screen = m.screen.map((n) => (n.id === 'd' ? { ...n, open: true } : n)); m.show(); await settle();
assert.equal(r.screen.find((n) => n.id === 'd').open, true);
await r.lists.save('notes', 'c', 'k', before); await settle();
assert.equal(server.notes.find((n) => n.id === 'd').open, true);

// The last one can be deleted, and what an older Lovi left unsent still goes out
for (const id of ['d', 'e', 'f']) m.del(id);
await settle(); assert.equal(ids(), ''); assert.equal(r.ids(), '');
const o = phone(); o.storage.setItem('k', '[{"id":"z"}]'); o.storage.setItem('k_unsent', '1'); o.start(); await settle();
assert.equal(ids(), 'z'); assert.equal(m.ids(), 'z');
[m, r, o].forEach((p) => p.stop());

// A send that never gets an answer is tried again, so what comes after it is not stuck
{
  let tries = 0; let saved = null; const kept = new Map();
  const lists = createSharedLists({
    storage: { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v), removeItem: (k) => kept.delete(k) }, retryMs: 5, limitMs: 10,
    change: (_n, _o, edit) => (++tries === 1 ? new Promise(() => {}) : Promise.resolve(void (saved = edit(saved)))), listen: () => () => {}
  });
  lists.save('notes', 'c', 'k', [{ id: 'a' }]); lists.remove('notes', 'c', 'k', 'b');
  await new Promise((r) => { setTimeout(r, 80); });
  assert.deepEqual(saved, [{ id: 'a' }]); assert.equal(kept.get('k_unsent'), undefined);
}

// Songs: my change lands on the list as it is now
const L = (s) => [...s].map((id) => ({ id })); const S = (l) => l.map((n) => n.id).join('');
assert.equal(S(applyListChange(L('abx'), L('ab'), L('abc'))), 'abxc');
assert.equal(S(applyListChange(L('abx'), L('ab'), L('cb'))), 'cbx');
console.log('shared lists ok');
