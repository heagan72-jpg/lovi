import React, { useState } from 'react';
import { Check } from 'lucide-react';
import AvatarRenderer from '../../components/AvatarRenderer';
import GameScreen, { HandOver } from './GameScreen';
import { useSharedGame } from './useSharedGame';
import { CHOICES } from './questions';
import { allChosen, choiceResult, choose, mergeAnswers, newChoices, nextChoice, PER_ROUND } from '../../utils/gameRules';
import { playCelebrateSound, playChimeNote } from '../../utils/soundEffects';

const merge = mergeAnswers((a, b) => a.round === b.round && a.at === b.at, ['picks', 'guesses']);

export default function WouldYouRather({ onBack }) {
  const game = useSharedGame('wouldyourather', newChoices, merge);
  const { state, play, me, players, sameDevice } = game;
  const { round, at, picks, guesses, log } = state;
  const [holder, setHolder] = useState(null); // one phone: who has said "I'm here" for this question
  const step = `${round}.${at}`;

  const shown = allChosen(state);
  const finished = at >= PER_ROUND;
  const active = !sameDevice ? me : guesses[me] === null ? me : 1 - me;
  const other = 1 - active;
  const covered = sameDevice && !shown && active !== me && holder !== step;
  const waiting = !shown && guesses[active] !== null;
  const guessing = picks[active] !== null;
  const sides = CHOICES[(round * PER_ROUND + Math.min(at, PER_ROUND - 1)) % CHOICES.length];
  const result = shown ? choiceResult(state) : null;
  const all = shown ? [...log, result] : log;
  const known = [0, 1].map((p) => all.filter((l) => l.right[p]).length);

  const pick = (side) => {
    if (shown || waiting) return;
    play((s) => choose(s, active, side));
    playChimeNote(side === 'A' ? 493.88 : 587.33, 0, 0.25);
    if (guessing && guesses[other] !== null) playCelebrateSound();
  };

  let say;
  if (finished) say = 'That was the round.';
  else if (shown) say = result.same ? 'You chose the same!' : 'You see this one differently.';
  else if (covered) say = 'No peeking.';
  else if (waiting) say = `Now ${players[other].name} chooses. Nobody sees anything until you're both done.`;
  else if (guessing) say = `And what will ${players[other].name} pick?`;
  else say = `${sameDevice ? `${players[active].name}, what` : 'What'} would you rather?`;

  if (finished) {
    const same = log.filter((l) => l.same).length;
    return (
      <GameScreen title="This or that" onBack={onBack} game={game} score={known} say={say} turn={known[0] === known[1] ? null : known[0] > known[1] ? 0 : 1}>
        <div className="g-end">
          <h2>You agreed on {same} of {PER_ROUND}</h2>
          {[me, 1 - me].map((p) => <p key={p}>{players[p].name} guessed {players[1 - p].name} right <strong>{known[p]} times</strong>.</p>)}
          <button type="button" className="g-btn is-main g-next" onClick={() => play((s) => ({ ...newChoices(), round: s.round + 1 }))}>Five new ones</button>
        </div>
      </GameScreen>
    );
  }

  return (
    <GameScreen title="This or that" onBack={onBack} game={game} score={known} say={say} turn={shown ? null : active}>
      <ol className="g-steps" aria-label={`Question ${at + 1} of ${PER_ROUND}`}>{Array.from({ length: PER_ROUND }, (_, i) => <li key={i} className={i < at ? (log[i]?.same ? 'is-same' : 'is-done') : i === at ? 'is-now' : ''} />)}</ol>
      {covered ? <HandOver name={players[active].name} onReady={() => setHolder(step)} /> : (
        <div className={`tt-sides${guessing && !shown ? ' is-guessing' : ''}`}>
          {['A', 'B'].map((side, i) => {
            const mark = !shown && (guessing ? guesses[active] : picks[active]) === side && (!sameDevice || active === me || guesses[active] === null);
            return (
              <button key={side} type="button" className={`tt-side is-${side.toLowerCase()}${mark && waiting ? ' is-mine' : ''}`} disabled={shown || waiting} onClick={() => pick(side)}>
                <span className="tt-text">{sides[i]}</span>
                {shown && (
                  <span className="tt-who">
                    {[me, 1 - me].filter((p) => picks[p] === side).map((p) => (
                      <span key={p}><AvatarRenderer avatar={players[p].avatar} size={34} /> {players[p].name}{guesses[1 - p] === side && <Check size={16} aria-label={`${players[1 - p].name} guessed this`} />}</span>
                    ))}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
      {shown && (
        <div className="g-row">
          <p className="g-note">{[me, 1 - me].map((p) => `${players[p].name} guessed ${result.right[p] ? 'right' : 'wrong'}`).join(', ')}.</p>
          <button type="button" className="g-btn is-main g-next" onClick={() => play(nextChoice)}>{at + 1 === PER_ROUND ? 'See the round' : 'Next one'}</button>
        </div>
      )}
      {!shown && !waiting && !covered && !guessing && <button type="button" className="g-link" onClick={() => play((s) => ({ ...newChoices(), round: s.round + 1 }))}>Other questions</button>}
    </GameScreen>
  );
}
