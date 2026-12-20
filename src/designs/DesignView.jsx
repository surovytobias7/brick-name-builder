import React, { useEffect, useRef, useState } from 'react';
import { createDesignScene } from './designScene.js';
import { useI18n } from '../i18n/I18nProvider.jsx';
import { DS } from './strings.js';

/** 3D view of a ready-made design: drag to spin, scroll to zoom, `side` turns it to the front or back. */
export default function DesignView({ model, side }) {
  const { t } = useI18n();
  const hostRef = useRef(null);
  const sceneRef = useRef(null);
  const [failed, setFailed] = useState(false);
  const coarse = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;

  useEffect(() => {
    try {
      sceneRef.current = createDesignScene(hostRef.current);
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

  useEffect(() => {
    sceneRef.current?.setSide(side);
  }, [side]);

  return (
    <div className="lego-volume-scene">
      <div className="lego-volume-viewport" ref={hostRef} role="img" aria-label={`${model.label} — ${side === 'back' ? DS.back : DS.front}`}>
        {failed && <p className="lego-volume-message lego-volume-message--error">{t.webglError}</p>}
      </div>
      <p className="lego-volume-hint">{coarse ? DS.dragHintTouch : DS.dragHint}</p>
    </div>
  );
}
