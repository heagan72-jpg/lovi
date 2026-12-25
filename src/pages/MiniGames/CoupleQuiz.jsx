import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import GameScreen, { HandOver } from './GameScreen';
import { useSharedGame } from './useSharedGame';
import { QUESTIONS } from './questions';
import { mergeAnswers } from '../../utils/gameRules';
import { playCelebrateSound, playChimeNote } from '../../utils/soundEffects';

const fresh = () => ({ rev: 0, at: 0, answers: [null, null], alike: 0, asked: 0 });
const merge = mergeAnswers((a, b) => a.at === b.at && a.asked === b.asked, ['answers']);
const next = (s, change = {}) => ({ ...s, at: s.at + 1, answers: [null, null], ...change });

export default function CoupleQuiz({ onBack }) {
  const { addMemory } = useApp();
  const game = useSharedGame('couplequiz', fresh, merge);
  const { state, play, me, players, sameDevice } = game;
  const { at, answers, alike, asked } = state;
  const [text, setText] = useState('');
  const [holder, setHolder] = useState(null);
  const [kept, setKept] = useState(null);

  const question = QUESTIONS[at % QUESTIONS.length];
  const shown = answers.every(Boolean);
  const active = sameDevice && answers[me] ? 1 - me : me;
  const covered = sameDevice && !shown && active !== me && holder !== at;
  const waiting = !shown && Boolean(answers[active]);
  useEffect(() => setText(''), [at]);
  useEffect(() => { if (shown) playCelebrateSound(); }, [shown]);

  const submit = (e) => {
    e.preventDefault();
    const answer = text.trim();
    if (!answer) return;
    play((s) => ({ ...s, answers: s.answers.map((a, p) => (p === active ? answer : a)) }));
    setText('');
    playChimeNote(523.25, 0, 0.25);
  };
  const keep = () => {
    addMemory({
      title: question, category: 'Letters', imageColor: '#A89276',
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      note: [me, 1 - me].map((p) => `${players[p].name}: ${answers[p]}`).join('\n')
    });
    setKept(at);
  };

  let say;
  if (shown) say = 'Here is what you both said.';
  else if (covered) say = 'No peeking.';
  else if (waiting) say = answers[1 - active] ? '' : `Sealed. It opens when ${players[1 - active].name} has answered too.`;
  else say = sameDevice ? `${players[active].name} answers. It stays sealed until you've both written.` : answers[1 - me] ? `${players[1 - me].name} has answered. Your turn.` : 'Both answer, then the letters open together.';

  return (
    <GameScreen title="Couple quiz" onBack={onBack} game={game} turn={shown ? null : waiting ? 1 - active : active} say={say}>
      <h2 className="quiz-question">{question}</h2>
      {covered && <HandOver name={players[active].name} onReady={() => setHolder(at)} />}
      {!covered && !shown && !waiting && (
        <form className="quiz-form" onSubmit={submit}>
          <textarea key={active} rows={4} maxLength={400} value={text} onChange={(e) => setText(e.target.value)} aria-label={`${players[active].name}'s answer`} placeholder="Write what you really think" />
          <div className="g-row">
            <button type="button" className="g-btn" onClick={() => play((s) => next(s))}>Another question</button>
            <button type="submit" className="g-btn is-main" disabled={!text.trim()}>Seal my answer</button>
          </div>
        </form>
      )}
      {(shown || waiting) && (
        <div className="quiz-letters">
          {[me, 1 - me].map((p) => (
            <div key={`${at}${p}${shown}`} className={`quiz-letter${shown ? ' is-open' : answers[p] ? ' is-sealed' : ' is-empty'}`}>
              <strong>{players[p].name}</strong>
              {shown && <p>{answers[p]}</p>}
            </div>
          ))}
        </div>
      )}
      {shown && (
        <>
          <div className="g-row">
            <button type="button" className="g-btn is-main" onClick={() => play((s) => next(s, { alike: s.alike + 1, asked: s.asked + 1 }))}>We said the same</button>
            <button type="button" className="g-btn" onClick={() => play((s) => next(s, { asked: s.asked + 1 }))}>Not the same, next</button>
          </div>
          <button type="button" className="g-link" disabled={kept === at} onClick={keep}>{kept === at ? 'Saved in your memories' : 'Keep these answers in Memories'}</button>
        </>
      )}
      {asked > 0 && <p className="g-note">The same {alike} of {asked} times so far.</p>}
    </GameScreen>
  );
}
