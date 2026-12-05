import React from 'react';
import { COLORS } from '../lib/layout.js';

export const STUD_PX = 10;

/** One baseplate seen from above, with every plate absolutely positioned on the stud grid. */
export function Baseplate({ plate, label, studPx = STUD_PX, className = 'lego-baseplate-surface', pieceClass = 'lego-plate' }) {
  return (
    <div
      className={className}
      role="img"
      aria-label={label}
      style={{ width: plate.w * studPx, height: plate.h * studPx, '--stud-px': `${studPx}px` }}
    >
      {plate.pieces.map((p, i) => (
        <div
          key={i}
          className={pieceClass}
          style={{
            left: p.x * studPx,
            top: p.y * studPx,
            width: p.w * studPx,
            height: p.h * studPx,
            backgroundColor: COLORS[p.color],
          }}
        />
      ))}
    </div>
  );
}

export default function FlatPreview({ model }) {
  return model.plates.map((plate, i) => (
    <div className="lego-baseplate-container" key={i}>
      <Baseplate plate={plate} label={model.name || 'baseplate'} />
    </div>
  ));
}
