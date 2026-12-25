/** The rules of the small games, without any screen. A move returns the next state, or the same object when it isn't allowed. */

// ---------- Two phones, one state ----------
const flat = ({ rev: _rev, ...rest }) => JSON.stringify(Object.entries(rest).sort(([a], [b]) => (a < b ? -1 : 1)));

/**
 * Both phones may move at the same moment. The higher rev wins; `merge` keeps what the older one had that the newer lacks.
 * tell = the other phone is missing something, so send the result back.
 */
export function settleStates(mine, theirs, merge, theyWinTies) {
  const theirsIsNewer = theirs.rev > mine.rev || (theirs.rev === mine.rev && theyWinTies);
  const [newer, older] = theirsIsNewer ? [theirs, mine] : [mine, theirs];
  const state = { ...(merge ? merge(newer, older) : newer), rev: newer.rev };
  const tell = flat(state) !== flat(theirs);
  if (tell && theirsIsNewer) state.rev += 1; // or the other phone would not take it as news
  return { state, tell };
}

/** For games where both answer at once: keep both answers when they belong to the same question */
export const mergeAnswers = (isSameStep, fields) => (newer, older) => {
  if (!isSameStep(newer, older)) return newer;
  const out = { ...newer };
  fields.forEach((f) => { out[f] = newer[f].map((v, i) => v ?? older[f][i]); });
  return out;
};

export function shuffle(list, random = Math.random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const addOne = (pair, p) => pair.map((n, i) => (i === p ? n + 1 : n));

// ---------- Three in a row ----------
export const ROUNDS_TO_WIN = 3;
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
export const newTacToe = () => ({ rev: 0, mode: 'vanish', theme: 'cafe', moves: [], starter: 0, wins: [0, 0], total: [0, 0] });

/** Everything the board shows, worked out from the list of moves */
export function readTacToe({ mode, moves, starter }) {
  const cells = Array(9).fill(null);
  const vanish = mode === 'vanish';
  moves.forEach((cell, i) => { if (!vanish || i >= moves.length - 6) cells[cell] = (starter + i) % 2; }); // three pieces each stay
  const line = LINES.find(([a, b, c]) => cells[a] !== null && cells[a] === cells[b] && cells[a] === cells[c]) || null;
  const winner = line ? cells[line[0]] : null;
  const draw = !line && cells.every((c) => c !== null);
  return { cells, line, winner, draw, over: Boolean(line) || draw, turn: (starter + moves.length) % 2, leaving: vanish && !line && moves.length >= 6 ? moves[moves.length - 6] : null };
}

export function placePiece(s, cell) {
  const now = readTacToe(s);
  if (now.over || now.cells[cell] !== null || !(cell >= 0 && cell < 9)) return s;
  const next = { ...s, moves: [...s.moves, cell] };
  const { winner } = readTacToe(next);
  if (winner === null) return next;
  const wins = addOne(s.wins, winner);
  return { ...next, wins, total: wins[winner] === ROUNDS_TO_WIN ? addOne(s.total, winner) : s.total };
}
export const nextTacToe = (s) => ({ ...s, moves: [], starter: 1 - s.starter, wins: s.wins.includes(ROUNDS_TO_WIN) ? [0, 0] : s.wins });

// ---------- Memory garden ----------
export const FLOWERS = ['daisy', 'tulip', 'sunflower', 'bluebell', 'lavender', 'poppy', 'cactus', 'mushroom', 'clover', 'fern'];
export const newGarden = (size = 12, before = null) => {
  const kinds = shuffle(FLOWERS).slice(0, size / 2);
  return { rev: 0, deck: shuffle([...kinds, ...kinds]), up: [], owner: Array(size).fill(null), turn: before ? 1 - before.first : 0, first: before ? 1 - before.first : 0, total: before?.total || [0, 0] };
};
export const gardenScore = ({ owner }) => [0, 1].map((p) => owner.filter((o) => o === p).length / 2);

export function flipCard(s, i) {
  if (s.up.length > 1 || s.up.includes(i) || s.owner[i] !== null || !s.deck[i]) return s;
  if (!s.up.length) return { ...s, up: [i] };
  if (s.deck[s.up[0]] !== s.deck[i]) return { ...s, up: [s.up[0], i] };
  const owner = s.owner.map((o, k) => (k === i || k === s.up[0] ? s.turn : o)); // a pair: the same player goes again
  const next = { ...s, up: [], owner };
  if (owner.includes(null)) return next;
  const [a, b] = gardenScore(next);
  return { ...next, total: a === b ? s.total : addOne(s.total, a > b ? 0 : 1) };
}
export const hideCards = (s) => (s.up.length === 2 ? { ...s, up: [], turn: 1 - s.turn } : s);

// ---------- This or that ----------
export const PER_ROUND = 5;
export const newChoices = () => ({ rev: 0, round: 0, at: 0, picks: [null, null], guesses: [null, null], log: [] });
/** Pick your own side first, then guess the other's */
export function choose(s, p, side) {
  const field = s.picks[p] === null ? 'picks' : s.guesses[p] === null ? 'guesses' : null;
  return field ? { ...s, [field]: s[field].map((v, i) => (i === p ? side : v)) } : s;
}
export const allChosen = (s) => [...s.picks, ...s.guesses].every(Boolean);
export const choiceResult = ({ picks, guesses }) => ({ same: picks[0] === picks[1], right: [guesses[0] === picks[1], guesses[1] === picks[0]] });
export function nextChoice(s) {
  if (!allChosen(s)) return s;
  return { ...s, at: s.at + 1, picks: [null, null], guesses: [null, null], log: [...s.log, choiceResult(s)] };
}

// ---------- Guess the drawing ----------
const plain = (t) => String(t).toLowerCase().replace(/^\s*(a|an|the)\s+/, '').replace(/[^a-z]/g, '').replace(/s$/, '');
export const isRightGuess = (guess, word) => plain(guess).length > 0 && plain(guess) === plain(word);
