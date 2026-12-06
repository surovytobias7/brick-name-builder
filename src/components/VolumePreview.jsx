import React, { useEffect, useRef, useState } from 'react';
import { createVolumeScene } from '../lib/volumeScene.js';
import { useI18n } from '../i18n/I18nProvider.jsx';

/** 3D standing-letter view: a three.js scene you can drag to spin and scroll to zoom. */
export default function VolumePreview({ model }) {
  const { t } = useI18n();
  const hostRef = useRef(null);
  const sceneRef = useRef(null);
  const [failed, setFailed] = useState(false);
  const coarse = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;

  useEffect(() => {
    try {
      sceneRef.current = createVolumeScene(hostRef.current);
    } catch (err) {
      console.error(err);
      setFailed(true);
    }
    return () => {
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.setModel(model);
  }, [model]);

  return (
    <div className="lego-volume-scene">
      <div className="lego-volume-viewport" ref={hostRef} role="img" aria-label={model.name || 'baseplate'}>
        {failed && <p className="lego-volume-message lego-volume-message--error">{t.webglError}</p>}
      </div>
      <p className="lego-volume-hint">{coarse ? t.dragHintTouch : t.dragHint}</p>
    </div>
  );
}
