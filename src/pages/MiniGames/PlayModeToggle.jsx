import React from 'react';

/** Two phones, or both of you taking turns on this one (always possible when your partner isn't online). */
export default function PlayModeToggle({ sameDevice, onChange, partnerName = 'your partner', partnerOnline = false }) {
  return (
    <div className="play-mode" role="group" aria-label="How you're playing">
      <button type="button" aria-pressed={!sameDevice} onClick={() => onChange(false)}>Two phones{partnerOnline ? '' : ` (${partnerName} is away)`}</button>
      <button type="button" aria-pressed={sameDevice} onClick={() => onChange(true)}>This phone</button>
    </div>
  );
}
