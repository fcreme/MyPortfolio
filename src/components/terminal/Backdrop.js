import React, { useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from '../../lib/usePrefersReducedMotion';

// The opacity transition on .nvim-backdrop-layer.
const FADE_MS = 150;

/**
 * The picture behind the whole window, swapped so that a theme change never
 * shows a dark frame: the old picture stays up until the new one has loaded,
 * the new one fades in over it, and only after that does the old one go. If
 * the new one fails to load, the old one stays. While the style picker is
 * open a change first waits `settleMs` for the highlight to rest, so arrowing
 * past a style downloads nothing.
 *
 * Layers run bottom to top. The top one is `entering` (on top at opacity 0,
 * waiting a frame so the fade has a 0 to start from) or `shown`; when it turns
 * shown the ones under it fade out as it fades in (unless it is opaque), and
 * they are dropped once the fade is over. A newer change cancels a swap that
 * is still waiting or loading, but never one already on screen.
 */
const Backdrop = ({ src, opacity, position, settleMs }) => {
  const reducedMotion = usePrefersReducedMotion();
  const [layers, setLayers] = useState(() => [{ id: 0, src, opacity, position, state: 'shown' }]);
  const nextId = useRef(1);
  // The top layer's picture, updated the moment a layer is added.
  const topSrc = useRef(src);
  // A load lands after later renders, so it reads the props from here.
  const latest = useRef({ opacity, position, settleMs, reducedMotion });
  useEffect(() => {
    latest.current = { opacity, position, settleMs, reducedMotion };
  });

  useEffect(() => {
    if (src === topSrc.current) return undefined;
    let cancelled = false;
    let img = null;

    const land = () => {
      if (cancelled) return;
      img = null;
      const { opacity: o, position: p, reducedMotion: still } = latest.current;
      const layer = { id: nextId.current++, src, opacity: o, position: p, state: still ? 'shown' : 'entering' };
      topSrc.current = src;
      setLayers((prev) => (still ? [layer] : [...prev, layer]));
    };
    // A picture that never arrived (offline, or a hashed file a redeploy has
    // since removed) would paint nothing while the old one fades out under it,
    // so the old one stays up. A later change of picture tries again.
    const fail = () => {
      if (cancelled) return;
      img = null;
    };
    const load = () => {
      const pic = new Image();
      img = pic;
      if (typeof pic.decode !== 'function') {
        // Browsers from before 2019 have no decode().
        pic.onload = land;
        pic.onerror = fail;
        pic.src = src;
        return;
      }
      pic.src = src;
      // decode() can also reject for a picture that did load, which paints
      // fine: only one with no pixels at all keeps the old one up.
      pic.decode().then(land, () => (pic.complete && pic.naturalWidth > 0 ? land() : fail()));
    };

    let timer = null;
    if (latest.current.settleMs > 0) timer = setTimeout(load, latest.current.settleMs);
    else load();
    return () => {
      cancelled = true;
      clearTimeout(timer);
      if (img) img.removeAttribute('src'); // stops the download
    };
  }, [src]);

  // The same picture with a new opacity or position: change the top layer in place.
  useEffect(() => {
    setLayers((prev) => {
      const last = prev[prev.length - 1];
      if (last.src !== src || (last.opacity === opacity && last.position === position)) return prev;
      return [...prev.slice(0, -1), { ...last, opacity, position }];
    });
  }, [src, opacity, position]);

  const top = layers[layers.length - 1];

  useEffect(() => {
    if (top.state !== 'entering') return undefined;
    const frame = requestAnimationFrame(() => {
      // Under a see-through top the layers beneath go to opacity 0 in the same
      // update, so they fade out over the transition the top fades in over. An
      // opaque top covers them fully once it is in, so they keep their opacity:
      // fading both would let the dark page show through mid-swap. Either way
      // they stay `shown`, and the fade timer below removes them.
      setLayers((prev) => {
        const i = prev.findIndex((l) => l.id === top.id);
        if (i < 0) return prev;
        const fadeBeneath = prev[i].opacity < 1;
        return prev.map((l, j) => {
          if (j === i) return { ...l, state: 'shown' };
          return j < i && fadeBeneath ? { ...l, opacity: 0 } : l;
        });
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [top.id, top.state]);

  // The fade timer starts only once the top layer is shown: if its frame never
  // comes (a background tab), the old picture stays up rather than leaving none.
  useEffect(() => {
    if (top.state !== 'shown' || layers.length === 1) return undefined;
    const timer = setTimeout(() => {
      setLayers((prev) => {
        const i = prev.findIndex((l) => l.id === top.id);
        return i > 0 ? prev.slice(i) : prev;
      });
    }, FADE_MS);
    return () => clearTimeout(timer);
  }, [top.id, top.state, layers.length]);

  return (
    <>
      {layers.map((layer) => (
        <div
          key={layer.id}
          className="nvim-backdrop-layer"
          data-src={layer.src}
          data-state={layer.state}
          style={{
            backgroundImage: `url("${layer.src}")`,
            backgroundPosition: layer.position,
            opacity: layer.state === 'entering' ? 0 : layer.opacity,
          }}
        />
      ))}
    </>
  );
};

export default Backdrop;
