import React, { useEffect, useMemo, useState } from 'react';
import Header from './components/Header.jsx';
import Controls from './components/Controls.jsx';
import Preview from './components/Preview.jsx';
import Summary from './components/Summary.jsx';
import BuildBox from './components/BuildBox.jsx';
import Inventory from './components/Inventory.jsx';
import ColorControls from './components/ColorControls.jsx';
import StockEditor from './components/StockEditor.jsx';
import { layoutName, PLATE_MIN, PLATE_MAX } from './lib/layout.js';
import { readUrlState, writeUrlState } from './lib/urlState.js';
import { applyColors } from './lib/colors.js';
import { useStock } from './lib/stock.js';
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
  const [colorMode, setColorMode] = useState(initial.colorMode);
  const [style, setStyle] = useState(initial.style);
  const [palette, setPalette] = useState(initial.palette);
  const [seed, setSeed] = useState(initial.seed);
  const stockApi = useStock();

  // Effective baseplate key: "HxW" (depth x width) for both standard and custom sizes.
  const baseplate = plateChoice === 'custom' ? `${clampStuds(customPlate.h)}x${clampStuds(customPlate.w)}` : plateChoice;

  useEffect(() => {
    writeUrlState({ name, view: initial.view || view !== 'volume' ? view : '', size, baseplate, colorMode, style, palette, seed });
  }, [name, view, size, baseplate, colorMode, style, palette, seed]);

  const shape = useMemo(() => layoutName(name, { view, size, baseplate }), [name, view, size, baseplate]);
  const model = useMemo(
    () => applyColors(shape, colorMode === 'stock' ? { mode: 'stock', stock: stockApi.stock } : { mode: 'design', style, palette, seed }),
    [shape, colorMode, style, palette, seed, stockApi.stock],
  );
  // Every shuffle draws a new random seed (kept in the URL, so the look can be shared).
  const shuffle = () => setSeed((s) => (s * 7919 + Math.floor(Math.random() * 99991) + 1) % 999983 || 1);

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
          <ColorControls
            mode={colorMode}
            onMode={setColorMode}
            style={style}
            onStyle={setStyle}
            palette={palette}
            onPalette={setPalette}
            onShuffle={shuffle}
          />
          <Summary model={model} size={size} />
          <BuildBox model={model} />
        </aside>
        <section className="studio__stage" aria-label={t.previewTitle}>
          <Preview model={model} size={size} onFix={applyFix} />
          {model.fits && colorMode === 'stock' && model.hasPieces && <StockEditor model={model} stockApi={stockApi} />}
          {model.fits && <Inventory model={model} />}
        </section>
      </main>
    </div>
  );
}
