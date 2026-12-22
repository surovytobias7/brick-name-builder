import React, { Suspense, lazy } from 'react';
import BuildBox from '../components/BuildBox.jsx';
import { CUSTOM_TEXT_KEY } from '../lib/customText.js';
import { useI18n } from '../i18n/I18nProvider.jsx';
import { DESIGN_MODELS, ALL_COLORS } from './model.js';
import { DS } from './strings.js';
import SheetBox from './SheetBox.jsx';
import { downloadSheet } from './downloadSheet.js';

const DesignView = lazy(() => import('./DesignView.jsx'));

/** One-page plans offered in the booklet editor next to the booklet itself. */
const EDITOR_DOWNLOADS = [
  { id: 'sheet', label: DS.sheetShort, title: DS.sheetButton, run: (model, custom) => downloadSheet(model, 'sheet', custom) },
  { id: 'zine', label: DS.zineShort, title: DS.zineButton, run: (model, custom) => downloadSheet(model, 'zine', custom) },
];

/** Brick colours of a model (all piece colours for a model of special pieces), most used first. */
function brickColors(model) {
  return model.inventory
    .filter((i) => i.kind === 'brick' || i.kind === 'part')
    .reduce((acc, i) => {
      const hit = acc.find((x) => x.color === i.color);
      if (hit) hit.count += i.count;
      else acc.push({ color: i.color, count: i.count });
      return acc;
    }, [])
    .sort((a, b) => b.count - a.count);
}

const Swatch = ({ color }) => <span className="inventory-item__swatch" style={{ '--swatch': ALL_COLORS[color] ?? '#b9bcc6' }} aria-hidden="true" />;

/**
 * "Designs" tab: eight models rebuilt from photos of real builds. Their bricks and
 * colours are fixed; only the booklet texts can be changed (kept per design).
 */
export default function DesignsStudio({ designId, onDesign, side, onSide }) {
  const { t } = useI18n();
  const model = DESIGN_MODELS.find((m) => m.id === designId) ?? DESIGN_MODELS[0];
  const storageKey = `${CUSTOM_TEXT_KEY}-design-${model.id}`;
  const colors = brickColors(model);
  const decos = model.inventory.filter((i) => i.kind === 'deco');
  const bases = model.inventory.filter((i) => i.kind === 'baseplate');

  return (
    <main id="main" className="studio studio--designs" aria-label={DS.title}>
      <aside className="studio__panel">
        <div className="card controls design-picker">
          <h2 className="card__title">{DS.title}</h2>
          <p className="field__help design-picker__intro">{DS.intro}</p>
          <div className="design-picker__grid" role="group" aria-label={DS.pickLabel}>
            {DESIGN_MODELS.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`design-pick${m.id === model.id ? ' is-active' : ''}`}
                aria-pressed={m.id === model.id}
                title={m.label}
                onClick={() => onDesign(m.id)}
              >
                <span className="design-pick__name">{m.name}</span>
                <span className="design-pick__dots" aria-hidden="true">
                  {brickColors(m)
                    .slice(0, 4)
                    .map((c) => (
                      <span key={c.color} style={{ '--swatch': ALL_COLORS[c.color] }} />
                    ))}
                </span>
                {m.variant && <span className="design-pick__variant">{DS.variants[m.variant]}</span>}
              </button>
            ))}
          </div>
        </div>

        <dl className="summary">
          {[
            ...(model.kind === 'parts'
              ? [
                  [DS.statPieces, model.totalPieces],
                  [DS.statSteps, model.steps.length],
                ]
              : [
                  [DS.statBricks, model.brickCount],
                  [DS.statDecos, model.decoCount],
                ]),
            [DS.statSize, DS.sizeValue(model.bp.w, model.bp.h), DS.sizeTitle(model.bp.w, model.bp.h)],
          ].map(([label, value, title]) => (
            <div className="summary__item" key={label} title={title}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>

        <div className="card design-info">
          <h2 className="card__title">{model.kind === 'parts' ? DS.partsColorsTitle : DS.colorsTitle}</h2>
          <ul className="design-info__list">
            {colors.map((c) => (
              <li key={c.color}>
                <Swatch color={c.color} />
                <span>{DS.colorName(c.color)}</span>
                <span className="design-info__count">{c.count}×</span>
              </li>
            ))}
          </ul>
          {decos.length > 0 && (
            <>
              <h3 className="design-info__subtitle">{DS.decosTitle}</h3>
              <ul className="design-info__list">
                {decos.map((d) => (
                  <li key={d.key}>
                    <Swatch color={d.color} />
                    <span>{DS.pieceLabel(d)}</span>
                    <span className="design-info__count">{d.count}×</span>
                  </li>
                ))}
              </ul>
            </>
          )}
          {bases.length > 0 && (
            <>
              <h3 className="design-info__subtitle">{DS.basesTitle}</h3>
              <ul className="design-info__list">
                {bases.map((b) => (
                  <li key={b.key}>
                    <Swatch color={b.color} />
                    <span>{DS.pieceLabel(b)}</span>
                    <span className="design-info__count">{b.count}×</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        {/* A new key per design: its own booklet texts, editor closed. */}
        <BuildBox
          key={model.id}
          model={model}
          storageKey={storageKey}
          title={DS.buildTitle}
          hint={model.kind === 'parts' ? DS.partsBuildHint : DS.buildHint}
          printLabel={DS.printLabel}
          printShort={DS.printShort}
          printHint={DS.printHint}
          editorDownloads={EDITOR_DOWNLOADS}
        />
        <SheetBox key={`sheet-${model.id}`} model={model} storageKey={storageKey} />
      </aside>

      <section className="studio__stage" aria-label={model.label}>
        <div className="card preview" data-view="volume">
          <h2 className="card__title">
            {model.label}
            <span className="preview__badge">3D</span>
          </h2>
          <div className="field design-side">
            <span className="field__label" id="design-side-label">
              {DS.sideLabel}
            </span>
            <div className="segmented" role="group" aria-labelledby="design-side-label">
              {['front', 'back'].map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`segmented__option${side === s ? ' is-active' : ''}`}
                  aria-pressed={side === s}
                  onClick={() => onSide(s)}
                >
                  {s === 'front' ? DS.front : DS.back}
                </button>
              ))}
            </div>
          </div>
          <Suspense fallback={<div className="preview__loading" aria-label={t.loading3d} />}>
            <DesignView model={model} side={side} />
          </Suspense>
        </div>

        <div className="card inventory" aria-label={t.totalPieces(model.totalPieces)}>
          <h2 className="card__title">{DS.partsTitle}</h2>
          <ul className="inventory__grid">
            {model.inventory.map((item) => (
              <li className="inventory-item" key={item.key}>
                <Swatch color={item.color} />
                <span className="inventory-item__count">{item.count}×</span>
                <span className="inventory-item__label">
                  {DS.pieceLabel(item)}
                  {item.part && <span className="inventory-item__part"> · {item.part}</span>}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}
