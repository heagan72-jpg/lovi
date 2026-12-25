import React from 'react';
import { Play } from 'lucide-react';
import GameArt from './GameArt';

/** A small still life of each game for the games page (decorative; the text beside it names the game). */
export default function GamePreview({ id }) {
  if (id === 'tactoe') {
    return <span className="gp-board">{['matcha', '', 'coffee', '', 'matcha', '', 'coffee', '', 'matcha'].map((p, i) => <span key={i}>{p && <GameArt name={p} />}</span>)}</span>;
  }
  if (id === 'memory') {
    return <span className="gp-cards">{['', 'tulip', '', 'tulip', ''].map((p, i) => <span key={i} className={p ? 'is-up' : ''}>{p && <GameArt name={p} />}</span>)}</span>;
  }
  if (id === 'rather') {
    return <span className="gp-sides"><span><GameArt name="strawberry" /></span><em>or</em><span><GameArt name="blueberry" /></span></span>;
  }
  if (id === 'quiz') return <span className="gp-letters"><span className="quiz-letter is-sealed" /><span className="quiz-letter is-sealed" /></span>;
  if (id === 'doodle') {
    return (
      <svg className="gp-draw" viewBox="0 0 200 130" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M14 8h172v114H14Z" fill="#FFFDF7" />
        <g strokeWidth="5"><path d="M42 100V66l26-22 26 22v34Z" stroke="#CF4B3E" /><path d="M62 100V82h13v18" stroke="#8A5A3B" /><path d="M24 101q80 5 150-1" stroke="#5E9A63" /><path d="M146 28a13 13 0 1 0 .1 0M146 16v-3M168 41h4M130 24l-3-3M162 25l3-3" stroke="#F0C341" /><path d="M124 99V83M124 82c-13-7-13-18-6-19 4 0 6 3 6 5 0-2 2-5 6-5 7 1 7 12-6 19Z" stroke="#E58CA4" /></g>
      </svg>
    );
  }
  if (id === 'cinema') return <span className="gp-screen"><span><Play size={20} fill="currentColor" /></span></span>;
  return null;
}
