// node tests/layout.test.mjs
import assert from 'node:assert/strict';
import { settle, turned, isBlocked, freeSpot, fixedFurniture, boundsOf, putItem } from '../src/utils/roomLayout.js';
const tv = { id: 'tv', type: 'tv_modern', x: 0, z: 0, rotation: 0 };

// near a wall it stands flat against it, facing the room, and never through it
for (const [x, z, turn] of [[-3, 0, Math.PI / 2], [3.4, 0, -Math.PI / 2], [0, -9, 0], [0, 3, Math.PI]]) {
  const at = settle(tv, x, z); const b = boundsOf(at);
  assert.equal(at.rotation, Number(turn.toFixed(3)));
  for (const edge of Object.values(b)) assert.ok(Math.abs(edge) < 3.29, JSON.stringify(b));
  assert.ok(Math.max(...Object.values(b).map(Math.abs)) > 3.25);
}
assert.deepEqual(settle({ ...tv, rotation: 1 }, 0.5, 0.5), { ...tv, x: 0.5, z: 0.5, rotation: 1 }); // in the middle it keeps its turn
assert.ok(boundsOf(turned({ id: 'c', type: 'cat_bed', x: 2.79, z: 0 })).maxX < 3.29); // turning does not push it into a wall

const fixed = fixedFurniture('shared', { hasFireplace: true });
assert.ok(isBlocked({ ...tv, z: -1.8 }, [], fixed)); // in the sofa
assert.ok(isBlocked({ id: 'c', type: 'cat_bed', x: -2.8, z: 1.2 }, [], fixed)); // in front of the door
assert.ok(!isBlocked({ id: 'c', type: 'cat_bed', x: 0, z: 1.5 }, [{ id: 'c', type: 'cat_bed', x: 0, z: 1.5 }], fixed)); // not by itself

// something new never lands in something else, also when many are added
for (const room of ['shared', 'mine']) {
  const around = fixedFurniture(room, { hasFireplace: true }); const items = [];
  ['tv_modern', 'bookshelf', 'tv_retro', 'cat_bed', 'cat_bed', 'guitar', 'coffee_station', 'plant_pot'].forEach((type, id) => {
    const spot = freeSpot({ id, type, x: 2.2, z: 1.4 }, items, around);
    assert.ok(!isBlocked(spot, items, around), `${room} ${type}`);
    items.push(spot);
  });
}

assert.deepEqual(putItem([{ id: 1 }, { id: 2 }], 1, { id: 1, x: 5 }), [{ id: 1, x: 5 }, { id: 2 }]);
assert.deepEqual(putItem([{ id: 1 }, { id: 2 }], 1, null), [{ id: 2 }]);
assert.deepEqual(putItem([{ id: 2 }], 1, { id: 1 }), [{ id: 2 }, { id: 1 }]); // undo of taking something away
console.log('room layout ok');
