import React from 'react';

/** Row of chunky brick-style toggle buttons (used for View and Size). */
export default function ToggleGroup({ id, label, options, value, onChange }) {
  return (
    <div className="size-selector">
      <span className="size-selector__label" id={id}>
        {label}
      </span>
      <div className="size-buttons" role="group" aria-labelledby={id}>
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            className={`size-button ${value === o.value ? 'active' : ''}`}
            aria-pressed={value === o.value}
            title={o.title}
            onClick={() => onChange(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
