import React, { useRef, useState } from 'react';
import { boundsOf, cornersOf, fixedFurniture, isBlocked, settle } from '../utils/roomLayout';

const HALF = 3.4; // the 3D floor runs from -3.4 to 3.4 on both sides
const percent = (v) => `${(v / (HALF * 2)) * 100}%`;
const points = (corners) => corners.map((p) => p.join(',')).join(' ');

/** The room from above, everything in its real size. The thick edge of a thing is its front. */
export default function RoomFloorPlan({ items, selectedId, onSelect, onMove, itemName, room, roomConfig }) {
  const floorRef = useRef(null);
  const [drag, setDrag] = useState(null);
  const isToyStory = room === 'shared' && Boolean(roomConfig?.isToyStory);
  const fixed = fixedFurniture(room, { isToyStory, hasFireplace: roomConfig?.hasFireplace });

  const move = (e, item) => {
    if (drag?.item.id !== item.id) return;
    if (!drag.to && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 5) return;
    const scale = (HALF * 2) / floorRef.current.getBoundingClientRect().width;
    setDrag({ ...drag, to: settle(item, item.x + (e.clientX - drag.startX) * scale, item.z + (e.clientY - drag.startY) * scale) });
  };
  const drop = () => {
    if (drag?.to) onMove(drag.to);
    setDrag(null);
  };
  const shown = items.map((item) => (drag?.item.id === item.id && drag.to) || item);

  return (
    <div className="floor-plan" ref={floorRef} style={{ background: roomConfig?.floorColor }}>
      <svg viewBox="-3.4 -3.4 6.8 6.8" aria-hidden="true">
        {!isToyStory && <rect x={room === 'shared' ? -1.6 : -1} y={room === 'shared' ? -1.9 : -1} width="3.2" height="2.4" rx="0.06" fill={roomConfig?.rugColor} />}
        <g className="floor-plan-fixed">
          {fixed.map((f) => (f.type === 'circle'
            ? <circle key={f.name} cx={f.cx} cy={f.cz} r={f.radius} />
            : <rect key={f.name} x={f.minX} y={f.minZ} width={f.maxX - f.minX} height={f.maxZ - f.minZ} rx="0.12" fill={['sofa', 'bed'].includes(f.name) ? roomConfig?.sofaColor : undefined} />))}
          <path d="M-3.4 0.6h0.12v1.2h-0.12z" />
        </g>
        {shown.map((item) => {
          const corners = cornersOf(item);
          return (
            <g key={item.id} className={`floor-plan-item ${selectedId === item.id ? 'is-chosen' : ''} ${isBlocked(item, shown, fixed) ? 'is-blocked' : ''}`}>
              <polygon points={points(corners)} />
              <polyline points={points(corners.slice(2))} />
            </g>
          );
        })}
      </svg>
      {shown.map((item) => {
        const b = boundsOf(item);
        return (
          <button
            key={item.id}
            type="button"
            aria-pressed={selectedId === item.id}
            style={{ left: percent((b.minX + b.maxX) / 2 + HALF), top: percent((b.minZ + b.maxZ) / 2 + HALF), width: percent(b.maxX - b.minX), height: percent(b.maxZ - b.minZ) }}
            onClick={() => onSelect(item.id)}
            onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setDrag({ item, startX: e.clientX, startY: e.clientY }); onSelect(item.id); }}
            onPointerMove={(e) => move(e, items.find((d) => d.id === item.id))}
            onPointerUp={drop}
            onPointerCancel={() => setDrag(null)}
          >
            <span>{itemName(item)}</span>
          </button>
        );
      })}
    </div>
  );
}
