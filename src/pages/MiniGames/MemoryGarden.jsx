import React, { useEffect } from 'react';
import GameScreen from './GameScreen';
import GameArt from './GameArt';
import { useSharedGame } from './useSharedGame';
import { flipCard, gardenScore, hideCards, newGarden } from '../../utils/gameRules';
import { playCelebrateSound, playChimeNote } from '../../utils/soundEffects';

export default function MemoryGarden({ onBack }) {
  const game = useSharedGame('memorygarden', newGarden);
  const { state, play, me, players, sameDevice } = game;
  const { deck, up, owner, turn } = state;
  const score = gardenScore(state);
  const done = !owner.includes(null);
  const mine = sameDevice || turn === me;
  const open = up.length === 2;

  // Whoever turned the cards hides them again; the other phone only steps in if that one has gone
  useEffect(() => {
    if (!open) return undefined;
    const t = setTimeout(() => play(hideCards), mine ? 1300 : 4000);
    return () => clearTimeout(t);
  }, [open, mine, play]);

  const tap = (i) => {
    if (!mine) return;
    const pair = up.length === 1 && deck[up[0]] === deck[i];
    if (!play((s) => flipCard(s, i))) return;
    if (pair) playCelebrateSound(); else playChimeNote(440 + (i % 5) * 40, 0, 0.2);
  };

  const best = score[0] === score[1] ? null : score[0] > score[1] ? 0 : 1;
  const name = mine && !sameDevice ? 'You' : players[turn].name;
  let say;
  if (done) say = best === null ? 'The garden is full, and you share the win.' : `The garden is full. ${players[best].name} planted the most.`;
  else if (open) say = 'Not a pair. Remember where they are.';
  else if (up.length) say = `${name}: find the other ${deck[up[0]]}.`;
  else say = mine && !sameDevice ? 'Your turn. A pair lets you go again.' : `${name}'s turn. A pair means another go.`;

  const plots = [me, 1 - me];
  return (
    <GameScreen title="Memory garden" onBack={onBack} game={game} turn={done ? best : turn} score={score} say={say} className="g-garden">
      <div className={`garden-cards${deck.length > 12 ? ' is-big' : ''}`}>
        {deck.map((kind, i) => {
          const shown = up.includes(i) || owner[i] !== null;
          return (
            <button key={i} type="button" className={`garden-card${shown ? ' is-up' : ''}${owner[i] !== null ? ' is-found' : ''}`} disabled={shown || !mine || open} onClick={() => tap(i)} aria-label={`Card ${i + 1}: ${shown ? kind : 'face down'}`}>
              <span className="garden-back" /><span className="garden-front">{shown && <GameArt name={kind} />}</span>
            </button>
          );
        })}
      </div>
      <div className="garden-beds">
        {plots.map((p) => (
          <div key={p} className="garden-bed" role="img" aria-label={`${players[p].name}'s garden: ${score[p]} flowers`}>
            {deck.filter((kind, i) => owner[i] === p && deck.indexOf(kind) === i).map((kind) => <GameArt key={kind} name={kind} size={38} />)}
          </div>
        ))}
      </div>
      <div className="g-row">
        {[[12, 'Small garden'], [20, 'Big garden']].map(([size, label]) => (
          <button key={size} type="button" className={`g-btn${done && deck.length === size ? ' is-main' : ''}`} onClick={() => play((s) => newGarden(size, s))}>New {label.toLowerCase()}</button>
        ))}
      </div>
    </GameScreen>
  );
}
