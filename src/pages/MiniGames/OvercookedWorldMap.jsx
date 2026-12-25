import React, { useState } from 'react';
import { ArrowLeft, Lock, Play, Star } from 'lucide-react';
import { KITCHEN_LEVELS } from '../../utils/kitchenData';

const MODES = [['ONLINE', 'Online'], ['LOCAL', 'One keyboard'], ['SOLO', 'Alone']];
const ABOUT = {
  1: 'One open room. A good place to learn who does what.',
  2: 'A wall splits the kitchen. Pass everything over the counter in the middle.',
  3: 'More orders, less time, further to walk.'
};
const spotKind = (type) => (type.startsWith('crate') ? 'crate' : type === 'plate_dispenser' ? 'plate' : type);

/** The kitchen seen from above, drawn from the same counters the 3D level is built with. */
function FloorPlan({ level }) {
  const xs = level.counters.map(c => c.x), zs = level.counters.map(c => c.z);
  const left = Math.min(...xs) - 0.8, top = Math.min(...zs) - 0.8;
  return (
    <svg viewBox={`${left} ${top} ${Math.max(...xs) - left + 0.8} ${Math.max(...zs) - top + 0.8}`} aria-hidden="true">
      {level.counters.map(c => <rect key={c.id} x={c.x - 0.46} y={c.z - 0.46} width="0.92" height="0.92" rx="0.12" className={`plan-${spotKind(c.type)}`} />)}
      <circle cx={level.p1Start.x} cy={level.p1Start.z} r="0.34" className="plan-one" />
      <circle cx={level.p2Start.x} cy={level.p2Start.z} r="0.34" className="plan-two" />
    </svg>
  );
}

export default function OvercookedWorldMap({ selectedLevelId = 1, unlockedLevelId = 1, levelScores = {}, totalStars = 0, gameMode = 'SOLO', onSelectLevel, onStartLevel, onBackToMenu, onChangeMode }) {
  const [picked, setPicked] = useState(selectedLevelId);
  const pick = (id) => { setPicked(id); onSelectLevel?.(id); };

  return (
    <div className="kitchen-ui animate-fade-in">
      <div className="kitchen-bar">
        <button type="button" className="plain-btn" onClick={onBackToMenu}><ArrowLeft size={16} /> Back</button>
        <span className="kitchen-stars"><Star size={16} fill="currentColor" /> {totalStars} of 9 stars</span>
      </div>
      <div className="level-head">
        <h1>Which kitchen tonight?</h1>
        <div className="level-modes" role="group" aria-label="How you play">
          {MODES.map(([id, label]) => <button key={id} type="button" aria-pressed={gameMode === id} onClick={() => onChangeMode?.(id)}>{label}</button>)}
        </div>
      </div>
      <div className="level-list">
        {KITCHEN_LEVELS.map(level => {
          const locked = level.id > unlockedLevelId;
          const { stars = 0, score = 0 } = levelScores[level.id] || {};
          return (
            <button key={level.id} type="button" className="level-card" disabled={locked} aria-pressed={picked === level.id} onClick={() => pick(level.id)}>
              <span className="level-plan"><FloorPlan level={level} /></span>
              <strong>{level.id}. {level.name.replace(/^Level \d+: /, '')}</strong>
              <span>{ABOUT[level.id]}</span>
              {locked
                ? <span className="level-foot"><Lock size={14} /> Earn a star in kitchen {level.id - 1} first</span>
                : <span className="level-foot"><span className="cook-stars" role="img" aria-label={`${stars} of 3 stars`}>{[1, 2, 3].map(n => <Star key={n} size={16} className={n <= stars ? 'is-won' : ''} />)}</span>{score > 0 ? `Best ${score}` : 'Not played yet'}</span>}
            </button>
          );
        })}
      </div>
      <div className="kitchen-actions">
        <button type="button" className="plain-btn is-main" disabled={picked > unlockedLevelId} onClick={() => onStartLevel(picked)}><Play size={18} /> {gameMode === 'ONLINE' ? 'Go to this kitchen' : 'Start cooking'}</button>
      </div>
    </div>
  );
}
