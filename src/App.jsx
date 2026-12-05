import React, { useEffect, useMemo, useState } from 'react';
import Header from './components/Header.jsx';
import Controls from './components/Controls.jsx';
import Preview from './components/Preview.jsx';
import Summary from './components/Summary.jsx';
import BuildBox from './components/BuildBox.jsx';
import Inventory from './components/Inventory.jsx';
import { layoutName, PLATE_MIN, PLATE_MAX } from './lib/layout.js';
import { readUrlState, writeUrlState } from './lib/urlState.js';
import { useI18n } from './i18n/I18nProvider.jsx';

const initial = readUrlState();
const clampStuds = (n) => Math.min(PLATE_MAX, Math.max(PLATE_MIN, Math.round(Number(n) || PLATE_MIN)));

export default function App() {
  const { t } = useI18n();
  const [name, setName] = useState(initial.name);
  const [view, setView] = useState(initial.view ?? 'volume');
  const [size, setSize] = useState(initial.size);
  const [plateChoice, setPlateChoice] = useState(initial.plateChoice);
  const [customPlate, setCustomPlate] = useState(initial.customPlate);

  // Effective baseplate key: "HxW" (depth x width) for both standard and custom sizes.
  const baseplate = plateChoice === 'custom' ? `${clampStuds(customPlate.h)}x${clampStuds(customPlate.w)}` : plateChoice;

  useEffect(() => {
    writeUrlState({ name, view: initial.view || view !== 'volume' ? view : '', size, baseplate });
  }, [name, view, size, baseplate]);

  const model = useMemo(() => layoutName(name, { view, size, baseplate }), [name, view, size, baseplate]);

  // Suggestion buttons in the "doesn't fit" message.
  const applyFix = ({ size: newSize, baseplate: newPlate }) => {
    if (newSize) setSize(newSize);
    if (newPlate) setPlateChoice(newPlate);
  };

  return (
    <div className="app">
      <Header />
      <main id="main" className="studio" aria-label={t.mainLabel}>
        <aside className="studio__panel">
          <Controls
            name={name}
            onName={setName}
            view={view}
            onView={setView}
            size={size}
            resolvedSize={model.size}
            onSize={setSize}
            plateChoice={plateChoice}
            onPlateChoice={setPlateChoice}
            customPlate={customPlate}
            onCustomPlate={setCustomPlate}
          />
          <Summary model={model} size={size} />
          <BuildBox model={model} />
        </aside>
        <section className="studio__stage" aria-label={t.previewTitle}>
          <Preview model={model} size={size} onFix={applyFix} />
          {model.fits && <Inventory model={model} />}
        </section>
      </main>
    </div>
  );
}
