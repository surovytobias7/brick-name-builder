import React, { useEffect, useRef, useState } from 'react';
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

/** Scales the stud size so any baseplate (16×16 up to custom 96×96) fits the available width. */
export default function FlatPreview({ model }) {
  const ref = useRef(null);
  const [avail, setAvail] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([entry]) => setAvail(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const plate = model.plates[0];
  const studPx = avail ? Math.max(3, Math.min(14, Math.floor(avail / plate.w))) : STUD_PX;
  return (
    <div className="lego-baseplate-container" ref={ref}>
      <Baseplate plate={plate} label={model.name || 'baseplate'} studPx={studPx} />
    </div>
  );
}
