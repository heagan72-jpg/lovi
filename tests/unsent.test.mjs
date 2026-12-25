// A photo the server has not confirmed must survive closing the app. Run: node tests/unsent.test.mjs
import assert from 'node:assert/strict';
import { createUnsent } from '../src/utils/unsentMemories.js';

const disk = new Map(); // what the device keeps when the app closes
const store = {
  put: async (o, key, item) => { disk.set(`${o}|${key}`, { key, item }); },
  remove: async (o, key) => { disk.delete(`${o}|${key}`); },
  all: async (o) => [...disk].filter(([k]) => k.startsWith(`${o}|`)).map(([, v]) => v)
};
const server = {};
const online = async (o, key, item) => { server[key] = item; };
const never = () => new Promise(() => {}); // offline: Firebase waits forever
const tick = () => new Promise((r) => setTimeout(r));
const alive = () => Object.values(server).filter((m) => !m.deleted);
const gone = (key) => Boolean(server[key]?.deleted);
const ids = (list) => list.map((m) => m.id);
const photo = (id, createdAt) => ({ id, createdAt });
const quiet = console.warn; console.warn = () => {};

// Added offline, app closed, opened again: still shown over the server's older list, then sent
server.old = photo('old', '1');
let app = createUnsent({ store, write: never });
app.add('us', 'new', photo('new', '2')); await tick();
app = createUnsent({ store, write: online });
let again = await app.resume('us');
assert.deepEqual(ids(app.merge('us', alive(), String, gone)), ['new', 'old']);
assert.equal(app.count(), 1);
again(gone); await tick();
assert.ok(server.new); assert.equal(app.count(), 0); assert.equal(disk.size, 0);

// Deleted offline: stays hidden, and the delete is sent at the next start
app = createUnsent({ store, write: never });
app.add('us', 'old', { id: 'old', deleted: true }); await tick();
app = createUnsent({ store, write: online });
again = await app.resume('us');
assert.deepEqual(ids(app.merge('us', alive(), String, gone)), ['new']);
again(gone); await tick();
assert.ok(gone('old'));

// The other person deleted it meanwhile: it is not brought back
disk.set('us|old', { key: 'old', item: photo('old', '1') });
app = createUnsent({ store, write: online });
again = await app.resume('us');
assert.deepEqual(ids(app.merge('us', alive(), String, gone)), ['new']);
again(gone); await tick();
assert.ok(gone('old')); assert.equal(disk.size, 0);

// Refused by the server: kept. Another couple on the same device never sees it.
app = createUnsent({ store, write: async () => { throw new Error('refused'); } });
assert.equal(await app.add('us', 'x', photo('x', '3')), false);
assert.equal(disk.size, 1);
await app.resume('others');
assert.equal(app.count(), 0); assert.deepEqual(app.merge('others', [], String, () => false), []);

// Deleted while the photo itself is still on its way: the delete stays waiting
const done = []; disk.clear();
app = createUnsent({ store, write: () => new Promise((r) => done.push(r)) });
app.add('us', 'y', photo('y', '4')); await tick();
app.add('us', 'y', { id: 'y', deleted: true }); await tick();
done[0](); await tick();
assert.ok(disk.get('us|y').item.deleted);

// A device that cannot store still sends
console.warn = () => {};
app = createUnsent({ store: { ...store, put: async () => { throw new Error('full'); } }, write: online });
assert.equal(await app.add('us', 'z', photo('z', '5')), true);
console.warn = quiet;
console.log('unsent memories ok');
