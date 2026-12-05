import React, { Suspense, lazy } from 'react';
import FlatPreview from './FlatPreview.jsx';
import NoFit from './NoFit.jsx';
import { useI18n } from '../i18n/I18nProvider.jsx';

const VolumePreview = lazy(() => import('./VolumePreview.jsx'));

export default function Preview({ model, size, onFix }) {
  const { t } = useI18n();
  let body;
  if (!model.fits) body = <NoFit model={model} size={size} onFix={onFix} />;
  else if (model.view === 'volume')
    body = (
      <Suspense fallback={<div className="preview__loading" aria-label={t.loading3d} />}>
        <VolumePreview model={model} />
      </Suspense>
    );
  else
    body = (
      <div className="flat-stage">
        <FlatPreview model={model} />
      </div>
    );
  return (
    <div className="card preview" data-size={model.size} data-view={model.view}>
      <h2 className="card__title">
        {t.previewTitle}
        <span className="preview__badge">{model.view === 'volume' ? '3D' : '2D'}</span>
      </h2>
      {body}
    </div>
  );
}
