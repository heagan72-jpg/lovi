/**
 * A channel in the Realtime Database with one place per sender ({ [senderId]: last message }).
 * With one place for everybody, two people who sent at the same moment wiped out each other's message.
 * Returns a reader: give it every snapshot and it returns the messages that are new, oldest first.
 */
export function createSlotReader() {
  const seen = new Map();
  let first = true;
  return (value) => {
    const fresh = Object.entries(value || {})
      .filter(([sender, m]) => m && typeof m === 'object' && m._n !== undefined && seen.get(sender) !== m._n)
      .sort(([, a], [, b]) => (a.timestamp || 0) - (b.timestamp || 0));
    fresh.forEach(([sender, m]) => seen.set(sender, m._n));
    const wasFirst = first;
    first = false;
    // What was waiting here before we came is old news, except the last message (or two sent at about the same moment)
    const last = fresh[fresh.length - 1]?.[1].timestamp || 0;
    return fresh.map(([, m]) => m).filter((m) => !wasFirst || last - (m.timestamp || 0) < 3000);
  };
}
