import assert from 'node:assert/strict';
import { createSlotReader } from '../src/utils/slots.js';

const read = createSlotReader();
const a1 = { _n: 'a1', timestamp: 1000 }; const b1 = { _n: 'b1', timestamp: 9000 };
const a2 = { _n: 'a2', timestamp: 9500 }; const b2 = { _n: 'b2', timestamp: 9400 };
assert.deepEqual(read({ type: 'old format', timestamp: 99999, payload: { id: 1 }, a: a1, b: b1 }), [b1]); // only the last one waits
assert.deepEqual(read({ a: a1, b: b1 }), []);
assert.deepEqual(read({ a: a2, b: b2 }), [b2, a2]); // both sent at the same moment: nothing is lost
assert.deepEqual(read(null), []);
assert.deepEqual(createSlotReader()({ a: a2, b: b2 }), [b2, a2]);
console.log('slots ok');
