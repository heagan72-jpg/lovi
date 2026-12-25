/**
 * Lists two people share (letters, notes, dates, capsules, photo strips), kept on the server and on the device.
 * Each phone sends only what it added, changed or deleted, never its whole list: a phone that missed something
 * would otherwise erase what the other person wrote.
 */
const idOf = (item) => (item?.id != null ? String(item.id) : text(item));
// The server returns fields in another order, so compare with the keys sorted
const text = (value) => JSON.stringify(value, (_, v) => (v && typeof v === 'object' && !Array.isArray(v)
  ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, v[k]])) : v)) ?? '';

/** Put this device's unsent changes on top of a list. `first`: it goes before the items that were there already. */
const withChanges = (list, { put, del }) => {
  const mine = new Map(put.map((p) => [idOf(p.item), p.item]));
  const there = new Set(list.map(idOf));
  const fresh = put.filter((p) => !there.has(idOf(p.item)));
  return [
    ...fresh.filter((p) => p.first).map((p) => p.item),
    ...list.filter((item) => !del.includes(idOf(item))).map((item) => mine.get(idOf(item)) ?? item),
    ...fresh.filter((p) => !p.first).map((p) => p.item)
  ];
};

/** What someone did to a list (before -> after), done to the list as it is now */
export const applyListChange = (now, before, after) => {
  const had = new Set(before.map(idOf)); const has = new Set(after.map(idOf));
  const firstKnown = after.findIndex((item) => had.has(idOf(item)));
  return withChanges(now, {
    put: after.map((item, i) => ({ item, first: i < firstKnown })).filter(({ item }) => !had.has(idOf(item))),
    del: [...had].filter((id) => !has.has(id))
  });
};

/**
 * change(name, owner, edit) replaces the saved array (null if never saved) with edit(array) in one step, or rejects.
 * listen(name, owner, onList) reports the saved array (or null) now and after every change; returns a stop function.
 */
export function createSharedLists({ change, listen, storage, retryMs = 5000, limitMs = 20000 }) {
  const open = new Map();
  const parse = (key, empty) => { try { return JSON.parse(storage.getItem(key)) ?? empty; } catch { return empty; } };
  const keep = (key, value) => { try { storage.setItem(key, JSON.stringify(value)); } catch { /* storage full: the server still has it */ } };

  const find = (name, owner, key) => {
    const at = `${name}/${owner}`;
    if (open.has(at)) return open.get(at);
    const local = parse(key, []);
    const items = Array.isArray(local) ? local : [];
    const saved = parse(`${key}_unsent`, null);
    // versions: every form of an item already seen, so an old copy on screen is never mistaken for an edit
    const s = { name, owner, key, items, versions: new Map(), gone: new Set(), put: saved?.put || [], del: saved?.del || [], busy: false, wait: retryMs };
    // An older Lovi only marked the list as unsent
    if (saved && !saved.put) s.put = items.map((item) => ({ item }));
    items.forEach((item) => see(s, item));
    s.del.forEach((id) => s.gone.add(id));
    open.set(at, s);
    return s;
  };
  const see = (s, item) => {
    const id = idOf(item);
    if (!s.versions.has(id)) s.versions.set(id, new Set());
    s.versions.get(id).add(text(item));
  };
  const remember = (s) => {
    keep(s.key, s.items);
    if (s.put.length || s.del.length) keep(`${s.key}_unsent`, { put: s.put, del: s.del });
    else storage.removeItem(`${s.key}_unsent`);
  };

  const send = async (s) => {
    if (s.busy || !(s.put.length || s.del.length)) return;
    s.busy = true;
    clearTimeout(s.timer);
    const put = [...s.put]; const del = [...s.del];
    let sent = false; let limit;
    try {
      await Promise.race([ // no answer counts as not sent; sending the same change twice does no harm
        change(s.name, s.owner, (list) => withChanges(list || [], { put: put.filter((p) => !s.gone.has(idOf(p.item))), del })),
        new Promise((_, reject) => { limit = setTimeout(() => reject(new Error('No answer')), limitMs); })
      ]);
      s.put = s.put.filter((p) => !put.includes(p));
      s.del = s.del.filter((id) => !del.includes(id));
      s.wait = retryMs;
      sent = true;
      remember(s);
    } catch {
      s.timer = setTimeout(() => send(s), s.wait); // kept on this device meanwhile
      s.timer.unref?.();
      s.wait = Math.min(s.wait * 2, 5 * 60000);
    }
    clearTimeout(limit);
    s.busy = false;
    if (sent) await send(s); // written while the last ones were on their way
  };

  return {
    /** The list on screen. Items missing from it are not deleted: use remove(). */
    save(name, owner, key, items) {
      const s = find(name, owner, key);
      const firstKnown = items.findIndex((item) => s.versions.has(idOf(item)));
      const news = items
        .map((item, i) => ({ item, first: i < firstKnown }))
        .filter(({ item }) => !s.gone.has(idOf(item)) && !s.versions.get(idOf(item))?.has(text(item)));
      if (!news.length) return Promise.resolve();
      news.forEach((p) => see(s, p.item));
      const ids = new Set(news.map((p) => idOf(p.item)));
      s.put = [...s.put.filter((p) => !ids.has(idOf(p.item))), ...news];
      s.items = withChanges(s.items, s);
      remember(s);
      return send(s);
    },
    remove(name, owner, key, id) {
      const s = find(name, owner, key);
      const gone = String(id);
      s.gone.add(gone);
      s.put = s.put.filter((p) => idOf(p.item) !== gone);
      s.del = [...s.del.filter((x) => x !== gone), gone];
      s.items = s.items.filter((item) => idOf(item) !== gone);
      remember(s);
      return send(s);
    },
    /** onList gets this device's copy at once, then the shared list every time either person changes it */
    subscribe(name, owner, key, onList) {
      const s = find(name, owner, key);
      if (s.items.length) onList(s.items);
      let known = null;
      const stop = listen(name, owner, (saved) => {
        if (saved === null) { // nothing was ever saved: offer what this device has
          const waiting = new Set(s.put.map((p) => idOf(p.item)));
          s.put = [...s.items.filter((item) => !waiting.has(idOf(item))).map((item) => ({ item })), ...s.put];
        }
        const list = saved || [];
        const ids = new Set(list.map(idOf));
        known?.forEach((id) => { if (!ids.has(id)) s.gone.add(id); }); // the other person deleted it, so an edit still waiting here is dropped
        s.put = s.put.filter((p) => !s.gone.has(idOf(p.item)));
        known = ids;
        list.forEach((item) => see(s, item));
        s.items = withChanges(list, s);
        remember(s);
        onList(s.items);
        send(s);
      });
      return stop;
    }
  };
}
