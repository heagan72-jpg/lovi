import React from 'react';
import { FRAMES, FRAME_GROUPS } from '../utils/photoboothStrip';
import StripCanvas from './StripCanvas';

/** Every frame as a close-up of the real strip, in the chosen layout. */
export default function FramePicker({ layout, value, onSelect }) {
  return (
    <div className="frame-picker">
      {FRAME_GROUPS.map(group => (
        <fieldset key={group} className="frame-group">
          <legend>{group}</legend>
          <div className="frame-grid">
            {FRAMES.filter(f => f.group === group).map(frame => (
              <button
                key={frame.id}
                type="button"
                className="frame-option"
                aria-pressed={frame.id === value}
                onClick={() => onSelect(frame.id)}
              >
                <StripCanvas layout={layout} frame={frame} width={110} />
                <span>{frame.name}</span>
              </button>
            ))}
          </div>
        </fieldset>
      ))}
    </div>
  );
}
