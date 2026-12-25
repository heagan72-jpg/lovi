import React from 'react';
import GameScreen from './GameScreen';
import GameArt, { PIECE_SETS } from './GameArt';
import { useSharedGame } from './useSharedGame';
import { newTacToe, nextTacToe, placePiece, readTacToe, ROUNDS_TO_WIN } from '../../utils/gameRules';
import { playCelebrateSound, playChimeNote } from '../../utils/soundEffects';

export default function LoveTacToe({ onBack }) {
  const game = useSharedGame('lovetactoe', newTacToe);
  const { state, play, me, players, sameDevice } = game;
  const { cells, line, winner, draw, over, turn, leaving } = readTacToe(state);
  const set = PIECE_SETS.find((t) => t.id === state.theme) || PIECE_SETS[0];
  const mayMove = !over && (sameDevice || turn === me);
  const champion = state.wins.indexOf(ROUNDS_TO_WIN);
  const vanish = state.mode === 'vanish';

  const tap = (i) => {
    if (!mayMove || !play((s) => placePiece(s, i))) return;
    if (cells.filter((c) => c === turn).length > 1 && readTacToe({ ...state, moves: [...state.moves, i] }).winner !== null) playCelebrateSound();
    else playChimeNote(turn ? 392 : 523.25, 0, 0.25);
  };

  let say;
  if (champion >= 0) say = `${players[champion].name} wins the match!`;
  else if (winner !== null) say = `${players[winner].name} takes this round.`;
  else if (draw) say = 'Nobody wins this one.';
  else if (sameDevice || turn !== me) say = turn === me && !sameDevice ? 'Your turn.' : `${players[turn].name}'s turn.`;
  else say = 'Your turn.';
  if (!over && leaving !== null && mayMove) say += ' The faded piece leaves when you place a new one.';

  const at = (i) => [(i % 3) * 100 + 50, Math.floor(i / 3) * 100 + 50];
  return (
    <GameScreen title="Three in a row" onBack={onBack} game={game} turn={over ? winner : turn} score={state.wins} say={say} className="g-ttt">
      <div className="ttt-board" data-set={set.id}>
        <svg className="ttt-lines" viewBox="0 0 300 300" aria-hidden="true">
          <path d="M100 14Q97 150 101 287M200 12Q204 150 199 288M13 100Q150 104 288 99M12 200Q150 196 287 201" />
          {line && <path className="ttt-win" pathLength="1" d={`M${at(line[0])}L${at(line[2])}`} />}
        </svg>
        {cells.map((p, i) => (
          <button
            key={i} type="button" className={`ttt-cell${leaving === i ? ' is-leaving' : ''}${line && !line.includes(i) ? ' is-out' : ''}`}
            onClick={() => tap(i)} disabled={p !== null || !mayMove}
            aria-label={`Row ${Math.floor(i / 3) + 1}, column ${(i % 3) + 1}: ${p === null ? 'empty' : players[p].name}`}
          >
            {p !== null ? <GameArt name={set.pieces[p]} /> : mayMove && <span className="ttt-ghost"><GameArt name={set.pieces[turn]} /></span>}
          </button>
        ))}
      </div>
      {over
        ? <button type="button" className="g-btn is-main g-next" onClick={() => play(nextTacToe)}>{champion >= 0 ? 'New match' : 'Next round'}</button>
        : <p className="g-note">First to {ROUNDS_TO_WIN} rounds wins the match.</p>}
      <div className="g-options">
        <div role="group" aria-label="Pieces">
          {PIECE_SETS.map((t) => (
            <button key={t.id} type="button" className="g-set" aria-pressed={t.id === set.id} aria-label={t.name} title={t.name} onClick={() => play((s) => (s.theme === t.id ? s : { ...s, theme: t.id }))}>
              <GameArt name={t.pieces[0]} size={26} /><GameArt name={t.pieces[1]} size={26} />
            </button>
          ))}
        </div>
        <label className="g-check">
          <input type="checkbox" checked={vanish} onChange={() => play((s) => ({ ...s, mode: vanish ? 'classic' : 'vanish', moves: [] }))} />
          <span>Only three pieces each, the oldest one leaves</span>
        </label>
      </div>
    </GameScreen>
  );
}
