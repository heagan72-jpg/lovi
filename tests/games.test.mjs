// node tests/games.test.mjs
import assert from 'node:assert/strict';
import * as g from '../src/utils/gameRules.js';

// three in a row: only three pieces each, the oldest leaves
let t = g.newTacToe();
for (const c of [0, 1, 4, 8, 2, 6]) t = g.placePiece(t, c);
assert.equal(g.readTacToe(t).leaving, 0);
assert.equal(g.placePiece(t, 1), t); // taken
t = g.placePiece(t, 3);
assert.equal(g.readTacToe(t).cells[0], null);
assert.equal(g.readTacToe(t).cells.filter((c) => c !== null).length, 6);
// a win counts once, ends the round, and three wins end the match
t = g.newTacToe();
for (let round = 0; round < 3; round++) {
  for (const c of t.starter === 0 ? [0, 3, 1, 4, 2] : [3, 0, 4, 1, 8, 2]) t = g.placePiece(t, c);
  assert.equal(g.readTacToe(t).winner, 0);
  assert.equal(g.placePiece(t, 7), t);
  if (round < 2) t = g.nextTacToe(t);
}
assert.deepEqual([t.wins, t.total], [[3, 0], [1, 0]]);
assert.deepEqual(g.nextTacToe(t).wins, [0, 0]);
t = { ...g.newTacToe(), mode: 'classic' };
for (const c of [0, 1, 2, 4, 3, 5, 7, 6, 8]) t = g.placePiece(t, c);
assert.ok(g.readTacToe(t).draw);

// garden: a pair keeps the turn, a miss passes it, the end counts one win
let m = { ...g.newGarden(12), deck: ['a', 'a', 'b', 'c', 'b', 'c'], owner: Array(6).fill(null) };
m = g.flipCard(g.flipCard(m, 0), 1);
assert.deepEqual([m.turn, g.gardenScore(m)], [0, [1, 0]]);
m = g.flipCard(g.flipCard(m, 2), 3);
assert.equal(g.flipCard(m, 4), m); // two are open
m = g.hideCards(m);
assert.equal(m.turn, 1);
assert.equal(g.hideCards(m), m); // both phones may ask for it
for (const c of [2, 4, 3, 5]) m = g.flipCard(m, c);
assert.deepEqual([g.gardenScore(m), m.total], [[1, 2], [0, 1]]);
const deck = g.newGarden(20).deck;
assert.ok(deck.length === 20 && [...new Set(deck)].every((k) => deck.filter((d) => d === k).length === 2));

// this or that: own pick, then a guess
let c = g.choose(g.choose(g.newChoices(), 0, 'A'), 0, 'B');
assert.equal(g.choose(c, 0, 'A'), c);
assert.equal(g.nextChoice(c), c); // not before both are done
c = g.choose(g.choose(c, 1, 'B'), 1, 'B');
assert.deepEqual(g.choiceResult(c), { same: false, right: [true, false] });
assert.equal(g.nextChoice(c).log.length, 1);

// both answer at the same moment: neither answer is lost, and the phones end up equal without talking forever
const merge = g.mergeAnswers((a, b) => a.round === b.round && a.at === b.at, ['picks', 'guesses']);
let a = { ...g.choose(g.newChoices(), 0, 'A'), rev: 1 }; let b = { ...g.choose(g.newChoices(), 1, 'B'), rev: 1 };
const mail = [['b', a], ['a', b]]; let sent = 0;
while (mail.length) {
  assert.ok(++sent < 10, 'phones keep answering each other');
  const [to, state] = mail.shift();
  const r = g.settleStates(to === 'a' ? a : b, state, merge, to === 'a');
  if (to === 'a') a = r.state; else b = r.state;
  if (r.tell) mail.push([to === 'a' ? 'b' : 'a', r.state]);
}
assert.deepEqual(a, b);
assert.deepEqual(a.picks, ['A', 'B']);
assert.equal(g.settleStates({ rev: 5, x: 1 }, { rev: 2, x: 0 }, null, true).state.x, 1); // old news

assert.ok(g.isRightGuess(' An Umbrella!', 'umbrella') && g.isRightGuess('stars', 'star') && !g.isRightGuess('', 'star') && !g.isRightGuess('sun', 'star'));
console.log('games ok');
