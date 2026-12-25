import { useCallback, useEffect, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { broadcastGameEvent, subscribeToGameEvents } from '../../services/supabase';
import { settleStates } from '../../utils/gameRules';

const savedKey = (gameId, room) => `lovi_game_state_${gameId}_${room}`;
export function readSavedGame(gameId, room) {
  try { return JSON.parse(localStorage.getItem(savedKey(gameId, room))); } catch { return null; }
}

/** Who is playing, in the same order on both phones: players[0] and players[1] */
export function usePlayers() {
  const { currentUser, partner, coupleId, isPartnerOnline } = useApp();
  const myId = String(currentUser?.id || currentUser?.uid || 'me');
  const partnerId = String(partner?.id || partner?.uid || 'partner');
  const me = myId <= partnerId ? 0 : 1;
  const mine = { name: currentUser?.name || 'You', avatar: currentUser?.avatar };
  const theirs = { name: partner?.name || 'Partner', avatar: partner?.avatar };
  const room = coupleId || currentUser?.coupleId || partner?.coupleId || `couple_${[myId, partnerId].sort().join('_')}`;
  return { me, myId, room, players: me === 0 ? [mine, theirs] : [theirs, mine], partnerOnline: Boolean(isPartnerOnline) };
}

/**
 * One game state shared by both phones. It is always sent whole (as text, because the database drops empty lists),
 * so a lost message or a reload can't leave the two of you on different boards.
 */
export function useSharedGame(gameId, fresh, merge = null) {
  const who = usePlayers();
  const { me, myId, room, partnerOnline } = who;
  const [state, setState] = useState(() => ({ ...fresh(), ...readSavedGame(gameId, room) }));
  const [sameDevice, setSameDevice] = useState(!partnerOnline); // partner away: take turns on this one
  const ref = useRef(state);
  const mergeRef = useRef(merge); mergeRef.current = merge;
  const freshRef = useRef(fresh); freshRef.current = fresh;

  const put = useCallback((next) => {
    ref.current = next;
    setState(next);
    try { localStorage.setItem(savedKey(gameId, room), JSON.stringify(next)); } catch { /* full storage: the game still runs */ }
  }, [gameId, room]);
  const send = useCallback((data) => { broadcastGameEvent(room, gameId, { ...data, senderId: myId }).catch(() => {}); }, [room, gameId, myId]);

  /** change(state) returns the next state, or the same one when the move isn't allowed */
  const play = useCallback((change) => {
    const next = change(ref.current);
    if (next === ref.current) return false;
    put({ ...next, rev: ref.current.rev + 1 });
    send({ type: 'STATE', board: JSON.stringify(ref.current) });
    return true;
  }, [put, send]);

  useEffect(() => {
    let heard = false;
    const stop = subscribeToGameEvents(room, gameId, (event) => {
      const fromMe = String(event?.senderId || '') === myId;
      if (event?.type === 'REQUEST_SYNC' && !fromMe && ref.current.rev > 0) send({ type: 'STATE', board: JSON.stringify(ref.current) });
      if (event?.type !== 'STATE') return;
      let theirs;
      try { theirs = { ...freshRef.current(), ...JSON.parse(event.board) }; } catch { return; }
      if (!Number.isFinite(theirs.rev)) return;
      heard = true;
      if (fromMe) { if (theirs.rev > ref.current.rev) put(theirs); return; }
      const { state: next, tell } = settleStates(ref.current, theirs, mergeRef.current, me === 1);
      put(next);
      if (tell) send({ type: 'STATE', board: JSON.stringify(next) });
    });
    // Asking replaces the last message in the database, so first give that message a moment to arrive
    const ask = setTimeout(() => { if (!heard) send({ type: 'REQUEST_SYNC' }); }, 1500);
    return () => { clearTimeout(ask); stop?.(); };
  }, [room, gameId, myId, me, put, send]);

  return { ...who, state, play, sameDevice, setSameDevice };
}
