import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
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

// The "Designs" tab (its models, 3D view and booklet) is only loaded when opened.
const DesignsStudio = lazy(() => import('./designs/DesignsStudio.jsx'));

const initial = readUrlState();
const initialQuery = new URLSearchParams(window.location.search);
const DESIGNS_TAB = 'navrhy';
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
  const [tab, setTab] = useState(initialQuery.get('tab') === DESIGNS_TAB ? 'designs' : 'name');
  const [designId, setDesignId] = useState(initialQuery.get('design') ?? 'lea');
  const [designSide, setDesignSide] = useState(initialQuery.get('side') === 'back' ? 'back' : 'front');

  // The open tab, design and side are kept in the URL (?tab=navrhy&design=artur&side=back), next to the generator settings.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (tab === 'designs') {
      q.set('tab', DESIGNS_TAB);
      q.set('design', designId);
      if (designSide === 'back') q.set('side', 'back');
      else q.delete('side');
    } else {
      q.delete('tab');
      q.delete('design');
      q.delete('side');
    }
    const qs = q.toString();
    window.history.replaceState(null, '', `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`);
  }, [tab, designId, designSide]);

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
      <nav className="mode-tabs" aria-label={t.modeLabel}>
        <div className="mode-tabs__inner segmented">
          {['name', 'designs'].map((m) => (
            <button
              key={m}
              type="button"
              className={`segmented__option${tab === m ? ' is-active' : ''}`}
              aria-pressed={tab === m}
              onClick={() => setTab(m)}
            >
              {t.modes[m]}
            </button>
          ))}
        </div>
      </nav>
      {tab === 'designs' ? (
        <Suspense
          fallback={
            <div className="studio">
              <div className="preview__loading" aria-label={t.loading3d} />
            </div>
          }
        >
          <DesignsStudio designId={designId} onDesign={setDesignId} side={designSide} onSide={setDesignSide} />
        </Suspense>
      ) : (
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
      )}
    </div>
  );
}
