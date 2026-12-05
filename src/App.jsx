import React, { useEffect, useMemo, useState } from 'react';
import Header from './components/Header.jsx';
import Controls from './components/Controls.jsx';
import Preview from './components/Preview.jsx';
import Inventory from './components/Inventory.jsx';
import { layoutName } from './lib/layout.js';
import { readUrlState, writeUrlState } from './lib/urlState.js';
import { useI18n } from './i18n/I18nProvider.jsx';

const initial = readUrlState();

export default function App() {
  const { t } = useI18n();
  const [name, setName] = useState(initial.name);
  const [view, setView] = useState(initial.view ?? 'volume');
  const [size, setSize] = useState(initial.size);
  const [baseplate, setBaseplate] = useState(initial.baseplate);

  useEffect(() => {
    writeUrlState({ name, view: initial.view || view !== 'volume' ? view : '', size, baseplate });
  }, [name, view, size, baseplate]);

  const model = useMemo(() => layoutName(name, { view, size, baseplate }), [name, view, size, baseplate]);

  return (
    <div className="app">
      <Header />
      <main id="main" className="main-content" aria-label={t.mainLabel}>
        <div className="lego-builder">
          <Controls
            name={name}
            onName={setName}
            view={view}
            onView={setView}
            size={size}
            onSize={setSize}
            baseplate={baseplate}
            onBaseplate={setBaseplate}
          />
          <Preview model={model}>
            <Inventory model={model} />
          </Preview>
        </div>
      </main>
    </div>
  );
}
