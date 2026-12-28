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

const continueRow = { kind: 'continue', segs: [{ text: CONTINUE_LINE, role: 'green' }] };

/**
 * The TerminalStyles picker, drawn full-window as text the way the app draws
 * it in a terminal, then the app's "Style applied" screen.
 *
 * In the menu, Up/Down move the highlight and preview that style, Enter keeps
 * it and Escape cancels. The applied screen prints the kept style's banner and
 * prompt with its cursor, and any key but a held one or a lone modifier ends it.
 * Rows and columns are measured, so the list scrolls the way the app's does in
 * a short window.
 */
const TStylesScreen = ({ themes, startId, onPreview, onKeep, onCancel, onDone }) => {
  const reducedMotion = usePrefersReducedMotion();
  const [activeIndex] = useState(() => themes.findIndex((t) => t.id === startId));
  const [view, setView] = useState(() => ({ mode: 'menu', index: Math.max(activeIndex, 0) }));
  // Keys read and move this, not `view`: two can arrive before React re-renders.
  const current = useRef(view);
  const ready = useRef(false);
  const [size, setSize] = useState({ rows: 0, columns: 0 });
  const rootRef = useRef(null);
  const probeRef = useRef(null);

  // The Enter that typed :tstyles, or kept a style, is still on its way to
  // window when the next phase mounts: React renders a real keypress's update
  // between listeners, so this screen's listener is attached in time to get it.
  // A phase therefore takes keys only once it has been up for one macrotask.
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

  const handleKey = useCallback((e) => {
    if (!ready.current) return;
    const { mode, index } = current.current;
    const go = (next) => {
      current.current = next;
      setView(next);
    };
    // Ending a phase stops keys at once, before React has re-rendered.
    if (mode === 'applied') {
      if (!isContinueKey(e)) return;
      ready.current = false;
      onDone();
      return;
    }
    const action = menuAction(e);
    if (!action) return;
    e.preventDefault();
    if (action === 'cancel') {
      ready.current = false;
      onCancel();
    } else if (action === 'keep') {
      ready.current = false;
      go({ mode: 'applied', index });
      onKeep(themes[index].id);
    } else {
      const next = stepIndex(index, action === 'up' ? -1 : 1, themes.length);
      if (next === index) return;
      go({ mode, index: next });
      onPreview(themes[next].id);
    }
  }, [themes, onPreview, onKeep, onCancel, onDone]);

  useGlobalKeys(handleKey, true, true);

  const { mode, index } = view;
  let rows;
  let cursorClass;
  if (mode === 'menu') {
    rows = menuRows({ themes, index, activeIndex, windowRows: size.rows, columns: size.columns, touch: false });
  } else {
    const kept = themes[index];
    rows = [...appliedRows(kept, size.rows), continueRow];
    cursorClass = `tstyles-cursor tstyles-cursor--${kept.cursor}${reducedMotion ? ' tstyles-cursor--still' : ''}`;
  }

  return (
    <div className="tstyles-screen" data-mode={mode} ref={rootRef}>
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
