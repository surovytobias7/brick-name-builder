import React from 'react';

/** Pill-shaped segmented control (used for View and Size). */
export default function ToggleGroup({ id, label, options, value, onChange }) {
  return (
    <div className="field">
      <span className="field__label" id={id}>
        {label}
      </span>
      <div className="segmented" role="group" aria-labelledby={id}>
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            className={`segmented__option${value === o.value ? ' is-active' : ''}`}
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
