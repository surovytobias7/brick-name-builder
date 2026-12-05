import React, { Suspense, lazy } from 'react';
import FlatPreview from './FlatPreview.jsx';
import { useI18n } from '../i18n/I18nProvider.jsx';

const VolumePreview = lazy(() => import('./VolumePreview.jsx'));

export default function Preview({ model, children }) {
  const { t } = useI18n();
  return (
    <div className="lego-preview" data-size={model.size} data-view={model.view}>
      {model.view === 'volume' ? (
        <Suspense fallback={<div className="lego-preview-fallback" aria-label={t.loading3d} />}>
          <VolumePreview model={model} />
        </Suspense>
      ) : (
        <FlatPreview model={model} />
      )}
      {children}
    </div>
  );
}
