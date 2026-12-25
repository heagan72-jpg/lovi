import React from 'react';
import { ArrowLeft } from 'lucide-react';
import AvatarRenderer from '../../components/AvatarRenderer';
import PlayModeToggle from './PlayModeToggle';

/** The frame around every small game: who plays, the score, one line saying what to do, and the game itself */
export default function GameScreen({ title, onBack, game, turn = null, score = null, say, tools = null, className = '', children }) {
  const { players, me, partnerOnline, sameDevice, setSameDevice } = game;
  const seats = [me, 1 - me];
  return (
    <div className={`g-screen ${className}`}>
      <header className="g-top">
        <button type="button" className="g-btn" onClick={onBack}><ArrowLeft size={17} /> Games</button>
        <h1>{title}</h1>
        <div className="g-tools">{tools}</div>
      </header>
      <div className="g-seats">
        {seats.map((p, i) => (
          <React.Fragment key={p}>
            {i === 1 && <div className="g-score" aria-label={score ? `Score ${score[me]} to ${score[1 - me]}` : undefined}>{score ? <>{score[me]}<span>:</span>{score[1 - me]}</> : <small>and</small>}</div>}
            <div className={`g-seat${turn === p ? ' is-turn' : ''}`}>
              <AvatarRenderer avatar={players[p].avatar} size={46} />
              <strong>{players[p].name}</strong>
            </div>
          </React.Fragment>
        ))}
      </div>
      <p className="g-say" role="status">{say}</p>
      {children}
      <div className="g-mode">
        <PlayModeToggle sameDevice={sameDevice} onChange={setSameDevice} partnerName={players[1 - me].name} partnerOnline={partnerOnline} />
      </div>
    </div>
  );
}

/** On one phone: a cover between two secret turns */
export function HandOver({ name, onReady }) {
  return (
    <div className="g-cover">
      <p>Give the phone to</p>
      <strong>{name}</strong>
      <button type="button" className="g-btn is-main" onClick={onReady}>I&apos;m {name}, show me</button>
    </div>
  );
}
