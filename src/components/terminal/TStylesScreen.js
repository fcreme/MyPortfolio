import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  CONTINUE_LINE, appliedRows, isContinueKey, menuAction, menuRows, stepIndex,
} from './tstyles/picker';
import { useGlobalKeys } from './keyboard';
import { usePrefersReducedMotion } from '../../lib/usePrefersReducedMotion';

// The console colour tstyles.ps1 writes each part of the menu in, as the
// highlighted style's scheme maps it.
const ROLE_COLORS = {
  plain: 'var(--nvim-fg)',
  target: 'var(--tstyles-cyan)',
  hint: 'var(--tstyles-hint)',
  selected: 'var(--tstyles-yellow)',
  item: 'var(--tstyles-gray)',
  green: 'var(--tstyles-green)',
};

// A swatch cell is an inline-block so its background is a whole line tall, as
// a terminal cell's is: the cells of consecutive rows meet in solid bars.
const segStyle = (seg) => {
  if (seg.role === 'swatch') return { background: seg.bg, display: 'inline-block' };
  if (seg.role) return { color: ROLE_COLORS[seg.role] };
  return { color: seg.color || 'var(--nvim-fg)' };
};

const PROBE = '0000000000';

// A finger or pen tap is followed by a compatibility click, which the browser
// hit-tests once this screen is gone: it would land on the page under the
// tap. A tap that closes the picker swallows that one click. The guard
// outlives the screen's unmount; it ends at the click, the next pointerdown or
// after a second, whichever comes first.
let releaseClickGuard = null;
const swallowNextClick = () => {
  if (releaseClickGuard) releaseClickGuard();
  const onClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    releaseClickGuard();
  };
  const timer = setTimeout(() => releaseClickGuard(), 1000);
  const release = () => {
    window.removeEventListener('click', onClick, true);
    window.removeEventListener('pointerdown', release, true);
    clearTimeout(timer);
    if (releaseClickGuard === release) releaseClickGuard = null;
  };
  releaseClickGuard = release;
  window.addEventListener('click', onClick, true);
  window.addEventListener('pointerdown', release, true);
};

const continueRow = { kind: 'continue', segs: [{ text: CONTINUE_LINE, role: 'green' }] };

/**
 * The TerminalStyles picker, drawn full-window as text the way the app draws
 * it in a terminal, then the app's "Style applied" screen.
 *
 * In the menu, Up/Down move the highlight and preview that style, Enter keeps
 * it and Escape cancels. On a touch screen (a finger or a pen) a tap on a style
 * previews it, a tap on the highlighted one keeps it and a tap on the keys row
 * cancels. The applied screen prints the kept style's banner and prompt with
 * its cursor; a tap, or any key but a held one or a lone modifier, ends it,
 * and ':' also opens the editor's command line, as Neovim does at that prompt.
 * Rows and columns are measured, so the list scrolls the way the app's does in
 * a short window.
 */
const TStylesScreen = ({ themes, startId, touchStart = false, onPreview, onKeep, onCancel, onDone }) => {
  const reducedMotion = usePrefersReducedMotion();
  const [activeIndex] = useState(() => themes.findIndex((t) => t.id === startId));
  const [view, setView] = useState(() => ({ mode: 'menu', index: Math.max(activeIndex, 0) }));
  // Keys and taps read and move this, not `view`: two can arrive before React
  // re-renders.
  const current = useRef(view);
  const ready = useRef(false);
  // Starts as how the picker was opened; the first tap on it (a finger or a
  // pen) makes it true.
  const [touch, setTouch] = useState(touchStart);
  const [size, setSize] = useState({ rows: 0, columns: 0 });
  const rootRef = useRef(null);
  const probeRef = useRef(null);

  // The Enter that typed :tstyles, or kept a style, is still on its way to
  // window when the next phase mounts: React renders a real keypress's update
  // between listeners, so this screen's listener is attached in time to get it.
  // A phase therefore takes keys, and taps too, only once it has been up for
  // one macrotask.
  useEffect(() => {
    ready.current = false;
    const timer = setTimeout(() => {
      ready.current = true;
    }, 0);
    return () => clearTimeout(timer);
  }, [view.mode]);

  // Before the first paint, so the frame never shows at the wrong height.
  useLayoutEffect(() => {
    const screen = rootRef.current;
    const probe = probeRef.current;
    const measure = () => {
      const cell = probe.getBoundingClientRect();
      const box = screen.getBoundingClientRect();
      const style = window.getComputedStyle(screen);
      const px = (value) => parseFloat(value) || 0;
      // Text gets the content box: the padding is the window's margin.
      const width = box.width - px(style.paddingLeft) - px(style.paddingRight);
      const height = box.height - px(style.paddingTop) - px(style.paddingBottom);
      const charWidth = cell.width / PROBE.length;
      const lineHeight = cell.height;
      // Nothing measured (no layout yet) is 0, which the frame reads as unknown.
      const rows = lineHeight > 0 ? Math.max(0, Math.floor(height / lineHeight)) : 0;
      const columns = charWidth > 0 ? Math.max(0, Math.floor(width / charWidth)) : 0;
      setSize((prev) => (prev.rows === rows && prev.columns === columns ? prev : { rows, columns }));
    };
    measure();
    if (typeof window.ResizeObserver !== 'function') return undefined;
    // The probe as well: a style with another font changes the cell, not the screen.
    const observer = new window.ResizeObserver(measure);
    observer.observe(screen);
    observer.observe(probe);
    return () => observer.disconnect();
  }, []);

  // The transitions keys and taps share, acting at once rather than when React
  // re-renders: go and moveTo update `current`, so a second key moves on from
  // the first, and keep, cancel and done also close the gate (`ready`), so the
  // event that ends a phase cannot act twice.
  const go = useCallback((next) => {
    current.current = next;
    setView(next);
  }, []);
  const keep = useCallback(() => {
    ready.current = false;
    go({ mode: 'applied', index: current.current.index });
    onKeep(themes[current.current.index].id);
  }, [themes, go, onKeep]);
  const cancel = useCallback(() => {
    ready.current = false;
    onCancel();
  }, [onCancel]);
  const done = useCallback((options) => {
    ready.current = false;
    onDone(options);
  }, [onDone]);
  const moveTo = useCallback((next) => {
    if (next === current.current.index) return;
    go({ mode: current.current.mode, index: next });
    onPreview(themes[next].id);
  }, [themes, go, onPreview]);

  const handleKey = useCallback((e) => {
    if (!ready.current) return;
    const { mode, index } = current.current;
    if (mode === 'applied') {
      if (!isContinueKey(e)) return;
      // The editor never sees the key that ends this screen: React re-renders
      // between window listeners and the editor's listener is swapped
      // mid-dispatch. Two keys would show it. ':' opens the command line here,
      // as Neovim does at this prompt (a bare ':', as the editor takes it).
      const bare = !e.ctrlKey && !e.metaKey && !e.altKey;
      if (e.key === ':' && bare) {
        e.preventDefault();
        done({ command: true });
        return;
      }
      // Ctrl+P, the editor's Telescope key, would open the print dialog the
      // editor normally prevents (Cmd+P would on a Mac): here either one only
      // ends the screen.
      if ((e.ctrlKey || e.metaKey) && (e.key === 'p' || e.key === 'P')) e.preventDefault();
      done();
      return;
    }
    const action = menuAction(e);
    if (!action) return;
    e.preventDefault();
    if (action === 'cancel') cancel();
    else if (action === 'keep') keep();
    else moveTo(stepIndex(index, action === 'up' ? -1 : 1, themes.length));
  }, [themes, keep, cancel, done, moveTo]);

  // Taps from a finger or a pen, which cannot type the keys. Not the mouse: the
  // app takes no mouse input.
  const handlePointerUp = (e) => {
    if ((e.pointerType !== 'touch' && e.pointerType !== 'pen') || !ready.current) return;
    setTouch(true);
    const { mode, index } = current.current;
    if (mode === 'applied') {
      swallowNextClick();
      done();
      return;
    }
    const row = e.target.closest('.tstyles-screen-row');
    const kind = row?.dataset.kind;
    if (kind === 'keys') {
      swallowNextClick();
      cancel();
    } else if (kind === 'item') {
      const tapped = Number(row.dataset.index);
      if (tapped === index) keep();
      else moveTo(tapped);
    }
  };

  useGlobalKeys(handleKey, true, true);

  const { mode, index } = view;
  let rows;
  let cursorClass;
  if (mode === 'menu') {
    rows = menuRows({ themes, index, activeIndex, windowRows: size.rows, columns: size.columns, touch });
  } else {
    const kept = themes[index];
    rows = [...appliedRows(kept, size.rows), continueRow];
    cursorClass = `tstyles-cursor tstyles-cursor--${kept.cursor}${reducedMotion ? ' tstyles-cursor--still' : ''}`;
  }

  return (
    <div className="tstyles-screen" data-mode={mode} ref={rootRef} onPointerUp={handlePointerUp}>
      <span className="tstyles-screen-probe" ref={probeRef} aria-hidden="true">{PROBE}</span>
      {rows.map((row, i) => (
        <div key={i} className="tstyles-screen-row" data-kind={row.kind} data-index={row.index}>
          {row.segs.map((seg, j) => <span key={j} style={segStyle(seg)}>{seg.text}</span>)}
          {row.cursor && <span className={cursorClass} aria-hidden="true" />}
        </div>
      ))}
    </div>
  );
};

export default TStylesScreen;
