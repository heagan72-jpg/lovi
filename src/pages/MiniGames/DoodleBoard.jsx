import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Eraser, Eye, Trash2, Undo2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import GameScreen from './GameScreen';
import { useSharedGame } from './useSharedGame';
import { DRAW_IDEAS, DRAW_WORDS } from './questions';
import { broadcastGameEvent, subscribeToGameEvents } from '../../services/supabase';
import { isRightGuess } from '../../utils/gameRules';
import { getServerTime } from '../../utils/serverTime';
import { playCelebrateSound, playChimeNote } from '../../utils/soundEffects';

const W = 780; const H = 520; // drawing units; the canvas itself has twice the pixels
const PAPER = '#FFFDF7';
const COLORS = [['Ink', '#2B2A33'], ['Red', '#CF4B3E'], ['Orange', '#E8923A'], ['Yellow', '#F0C341'], ['Green', '#5E9A63'], ['Blue', '#3F74A8'], ['Purple', '#8A67B0'], ['Pink', '#E58CA4'], ['Brown', '#8A5A3B'], ['Skin', '#F0C9A8']];
const SIZES = [['Thin', 4], ['Medium', 10], ['Thick', 24]];
const SECONDS = 75;
const clock = () => getServerTime().getTime(); // the same on both phones
const LINES = 'drawtogether';
const freshGame = () => ({ rev: 0, idea: 0, round: null, together: 0 });
const linesKey = (room) => `lovi_drawing_${room}`;

function drawLine(ctx, { color, size, pts }, from = 0) {
  ctx.strokeStyle = ctx.fillStyle = color || PAPER;
  ctx.lineWidth = size;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath();
  if (pts.length === 2) { ctx.arc(pts[0], pts[1], size / 2, 0, Math.PI * 2); ctx.fill(); return; }
  const start = Math.max(0, from - 4);
  ctx.moveTo(pts[start], pts[start + 1]);
  // Curves through the halfway points, so fast lines are round instead of cornered
  for (let i = start + 2; i < pts.length - 2; i += 2) ctx.quadraticCurveTo(pts[i], pts[i + 1], (pts[i] + pts[i + 2]) / 2, (pts[i + 1] + pts[i + 3]) / 2);
  ctx.lineTo(pts[pts.length - 2], pts[pts.length - 1]);
  ctx.stroke();
}

export default function DoodleBoard({ onBack }) {
  const { addMemory } = useApp();
  const game = useSharedGame('drawguess', freshGame);
  const { state, play, me, myId, room, players, sameDevice } = game;
  const { round } = state;

  const canvasRef = useRef(null);
  const linesRef = useRef([]); // [{ id, by, color, size, pts: [x, y, x, y] }]
  const liveRef = useRef(null);
  const sentRef = useRef(0);
  const [color, setColor] = useState(COLORS[0][1]); // null rubs out
  const [size, setSize] = useState(SIZES[1][1]);
  const [saved, setSaved] = useState(false);
  const [empty, setEmpty] = useState(true);
  const [guess, setGuess] = useState('');
  const [wrong, setWrong] = useState('');
  const [peek, setPeek] = useState(false);
  const [now, setNow] = useState(clock);

  const send = useCallback((data) => { broadcastGameEvent(room, LINES, { ...data, senderId: myId }).catch(() => {}); }, [room, myId]);
  const redraw = useCallback(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(canvasRef.current.width / W, 0, 0, canvasRef.current.height / H, 0, 0);
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, W, H);
    linesRef.current.forEach((l) => drawLine(ctx, l));
    if (liveRef.current) drawLine(ctx, liveRef.current);
  }, []);
  const keepLines = useCallback((lines) => {
    linesRef.current = lines;
    setEmpty(!lines.length);
    setSaved(false);
    // shortcut: a very long drawing no longer fits here and is then lost on reload, store it elsewhere if that happens
    try { localStorage.setItem(linesKey(room), JSON.stringify(lines)); } catch { /* it stays on screen */ }
  }, [room]);
  const putLine = useCallback((line) => {
    const known = linesRef.current.some((l) => l.id === line.id);
    keepLines(known ? linesRef.current.map((l) => (l.id === line.id ? line : l)) : [...linesRef.current, line]);
  }, [keepLines]);

  useEffect(() => {
    try { keepLines(JSON.parse(localStorage.getItem(linesKey(room))) || []); } catch { keepLines([]); }
    redraw();
    const stop = subscribeToGameEvents(room, LINES, (event) => {
      if (!event || String(event.senderId) === myId) return;
      let data = null;
      try { data = event.strokes ? JSON.parse(event.strokes) : null; } catch { return; }
      if (event.type === 'REQUEST_SYNC') { if (linesRef.current.length) send({ type: 'ALL', strokes: JSON.stringify(linesRef.current) }); return; }
      if ((event.type === 'CURSOR' || event.type === 'LINE') && Array.isArray(data?.pts)) putLine(data);
      else if (event.type === 'ALL' && Array.isArray(data)) data.forEach((l) => Array.isArray(l?.pts) && putLine(l));
      else if (event.type === 'UNDO') keepLines(linesRef.current.filter((l) => l.id !== event.cardId));
      else if (event.type === 'CLEAR') keepLines([]);
      redraw();
    });
    // Only the last message waits in the database, so always ask for the lines drawn while this phone was away
    const ask = setTimeout(() => send({ type: 'REQUEST_SYNC' }), 1500);
    return () => { clearTimeout(ask); stop?.(); };
  }, [room, myId, send, redraw, putLine, keepLines]);

  // While drawing, the partner sees the line grow; the finished line is sent once more, whole
  useEffect(() => {
    const t = setInterval(() => {
      const l = liveRef.current;
      if (l && l.pts.length !== sentRef.current) { sentRef.current = l.pts.length; send({ type: 'CURSOR', strokes: JSON.stringify(l) }); }
    }, 120);
    return () => clearInterval(t);
  }, [send]);

  // ----- Guess the drawing -----
  const left = round && !round.done ? Math.max(0, Math.ceil((round.ends - now) / 1000)) : 0;
  const timeUp = Boolean(round) && !round.done && left === 0;
  const over = Boolean(round) && (round.done || timeUp);
  const drawer = round?.drawer;
  const iDraw = !round || over || sameDevice || drawer === me;
  const word = round ? DRAW_WORDS[round.word % DRAW_WORDS.length] : '';
  useEffect(() => {
    if (!round || round.done) return undefined;
    setNow(clock());
    const t = setInterval(() => setNow(clock()), 500);
    return () => clearInterval(t);
  }, [round]);
  useEffect(() => { setGuess(''); setWrong(''); setPeek(false); }, [round?.word]);

  const clear = () => { keepLines([]); redraw(); send({ type: 'CLEAR' }); };
  const startRound = () => {
    clear();
    play((s) => ({ ...s, round: { word: (s.round ? s.round.word + 1 : Math.floor(Math.random() * DRAW_WORDS.length)) % DRAW_WORDS.length, drawer: s.round ? 1 - s.round.drawer : me, ends: clock() + SECONDS * 1000, done: false } }));
  };
  const gotIt = () => { play((s) => (s.round && !s.round.done ? { ...s, together: s.together + 1, round: { ...s.round, done: true } } : s)); playCelebrateSound(); };
  const tryGuess = (e) => {
    e.preventDefault();
    if (!guess.trim()) return;
    if (isRightGuess(guess, word)) gotIt(); else { setWrong(guess.trim()); playChimeNote(220, 0, 0.25); }
    setGuess('');
  };

  // ----- The pen -----
  const point = (e) => {
    const r = canvasRef.current.getBoundingClientRect();
    return [Math.round(((e.clientX - r.left) / r.width) * W), Math.round(((e.clientY - r.top) / r.height) * H)];
  };
  const down = (e) => {
    if (!iDraw || e.button > 0 || liveRef.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    liveRef.current = { id: `${myId}-${Date.now()}`, by: me, color, size: color ? size : size * 2, pts: point(e) };
    sentRef.current = 0;
    drawLine(canvasRef.current.getContext('2d'), liveRef.current);
  };
  const move = (e) => {
    const l = liveRef.current;
    if (!l) return;
    const from = l.pts.length;
    const missed = e.nativeEvent.getCoalescedEvents?.() || []; // points between two screen updates
    (missed.length ? missed : [e]).forEach((p) => l.pts.push(...point(p)));
    drawLine(canvasRef.current.getContext('2d'), l, from);
  };
  const up = () => {
    const l = liveRef.current;
    if (!l) return;
    liveRef.current = null;
    putLine(l);
    redraw();
    send({ type: 'LINE', strokes: JSON.stringify(l) });
  };
  const undo = () => {
    const mine = linesRef.current.filter((l) => l.by === me).pop();
    if (!mine) return;
    keepLines(linesRef.current.filter((l) => l !== mine));
    redraw();
    send({ type: 'UNDO', cardId: mine.id });
  };
  const save = () => {
    const idea = over ? word : DRAW_IDEAS[state.idea % DRAW_IDEAS.length];
    addMemory({
      title: 'Our drawing', category: 'Photos', imageColor: '#A8B9A0',
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      note: `${players[me].name} and ${players[1 - me].name} drew: ${idea}`,
      imageUrl: canvasRef.current.toDataURL('image/jpeg', 0.9)
    });
    setSaved(true);
  };

  let say;
  if (!round) say = `An idea: ${DRAW_IDEAS[state.idea % DRAW_IDEAS.length]}.`;
  else if (round.done) say = `Yes, ${word}!`;
  else if (timeUp) say = `Time is up. It was: ${word}.`;
  else if (sameDevice) say = `${players[drawer].name} draws, ${players[1 - drawer].name} guesses out loud.`;
  else if (drawer === me) say = `Draw: ${word}. No letters or numbers!`;
  else say = `What is ${players[drawer].name} drawing? ${word.replace(/[^ ]/g, '_ ').replace(/ {2}/g, '\u2003')}`;

  return (
    <GameScreen title="Draw together" onBack={onBack} game={game} turn={round && !over ? drawer : null} say={say} className="g-draw">
      <div className="draw-info">
        {round && !over && <span className={`draw-time${left <= 10 ? ' is-late' : ''}`} role="timer">{left}s</span>}
        {state.together > 0 && <span>{state.together} guessed together</span>}
        {round && !over && sameDevice && <button type="button" className="g-btn" onClick={() => setPeek((v) => !v)}><Eye size={16} /> {peek ? `${word} (tap to hide)` : `Only for ${players[drawer].name}: show the word`}</button>}
        {!round && <button type="button" className="g-link" onClick={() => play((s) => ({ ...s, idea: (s.idea + 1) % DRAW_IDEAS.length }))}>Another idea</button>}
      </div>
      <canvas
        ref={canvasRef} className={`draw-paper${iDraw ? '' : ' is-locked'}`} width={W * 2} height={H * 2}
        role="img" aria-label="Shared drawing paper" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      />
      {iDraw ? (
        <div className="draw-tools">
          <div className="draw-colors" role="group" aria-label="Colour">
            {COLORS.map(([name, c]) => <button key={c} type="button" aria-label={name} title={name} aria-pressed={color === c} style={{ '--pen': c }} onClick={() => setColor(c)} />)}
          </div>
          <div className="draw-sizes" role="group" aria-label="Pen">
            {SIZES.map(([name, px], i) => <button key={px} type="button" aria-label={name} title={name} aria-pressed={size === px} onClick={() => setSize(px)}><i style={{ '--dot': `${6 + i * 7}px` }} /></button>)}
            <button type="button" aria-label="Eraser" title="Eraser" aria-pressed={color === null} onClick={() => setColor(color === null ? COLORS[0][1] : null)}><Eraser size={19} /></button>
            <button type="button" aria-label="Undo my last line" title="Undo my last line" onClick={undo}><Undo2 size={19} /></button>
            <button type="button" aria-label="Clear the paper" title="Clear the paper" disabled={empty} onClick={() => { if (window.confirm('Clear the whole drawing for both of you?')) clear(); }}><Trash2 size={19} /></button>
          </div>
        </div>
      ) : (
        <form className="draw-guess" onSubmit={tryGuess}>
          <input value={guess} onChange={(e) => setGuess(e.target.value)} aria-label="Your guess" placeholder="Your guess" autoComplete="off" maxLength={40} />
          <button type="submit" className="g-btn is-main">Guess</button>
          {wrong && <p className="g-note" role="status">Not {wrong}. Try again.</p>}
        </form>
      )}
      <div className="g-row">
        {round && !over && sameDevice && <button type="button" className="g-btn is-main" onClick={gotIt}>Guessed it!</button>}
        {(!round || over) && <button type="button" className="g-btn is-main" onClick={startRound}>{round ? `Next word, ${players[1 - drawer].name} draws` : 'Play guess the drawing'}</button>}
        {(!round || over) && <button type="button" className="g-btn" disabled={empty || saved} onClick={save}>{saved ? 'Saved in Memories' : 'Save to Memories'}</button>}
        {round && <button type="button" className="g-btn" onClick={() => play((s) => ({ ...s, round: null }))}>Just draw</button>}
      </div>
    </GameScreen>
  );
}
