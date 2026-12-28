import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import TStylesScreen from './TStylesScreen';
import { CONTINUE_LINE, KEYS_LINE, TOUCH_KEYS_LINE } from './tstyles/picker';

window.IS_REACT_ACT_ENVIRONMENT = true;

const THEMES = [
  {
    id: 'christmas', description: 'A halftone Christmas tree with twinkling lights.', quote: 'Merry Christmas.',
    cursor: 'filledBox', swatch: ['#050a16', '#e6edf3'], banner: [], prompt: [[['PS ~> ', null]]],
  },
  {
    id: 'eva', description: 'Evangelion.', quote: 'Anta baka?', cursor: 'filledBox', swatch: ['#0a0006', '#ffe8e8'],
    banner: [[], [['NERV // EVA-02', '#ffe8e8']]],
    prompt: [[['[PILOT', '#ff3d5a'], [' ', null], ['[LOC: ~]', '#ff3d5a']], [['>', '#ff3d5a'], [' ', null]]],
  },
  {
    id: 'marquee', description: 'LED marquee.', quote: '', cursor: 'vintage', swatch: ['#000000'],
    banner: [], prompt: [[['>', '#ff4090'], [' ', null]]],
  },
];

let host;
let root;
let calls;
let padding;

beforeEach(() => {
  jest.useFakeTimers();
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  calls = { onPreview: jest.fn(), onKeep: jest.fn(), onCancel: jest.fn(), onDone: jest.fn() };
});

afterEach(() => {
  if (root) act(() => root.unmount());
  host.remove();
  padding?.remove();
  padding = null;
  delete window.matchMedia;
  delete window.ResizeObserver;
  // A click guard is module state on the shared window: release it, timer and all.
  window.dispatchEvent(new Event('pointerdown'));
  jest.restoreAllMocks();
  jest.useRealTimers();
});

// root.render is React's own, which the Testing Library rule takes for its render().
// eslint-disable-next-line testing-library/no-unnecessary-act
const mount = (startId, extra = {}) => act(() => {
  root.render(<TStylesScreen themes={THEMES} startId={startId} {...calls} {...extra} />);
});
const unmount = () => {
  act(() => root.unmount());
  root = null;
};
// The screen takes keys once its phase has been up for one macrotask.
const settle = () => act(() => jest.runOnlyPendingTimers());
const keydown = (key, init = {}) => window.dispatchEvent(new KeyboardEvent('keydown', { key, ...init }));
const press = (key, init) => act(() => {
  keydown(key, init);
});
// A cancelable keydown, returned so a test can see whether it was prevented.
const pressEvent = (key, init = {}) => {
  const e = new KeyboardEvent('keydown', { key, cancelable: true, ...init });
  act(() => {
    window.dispatchEvent(e);
  });
  return e;
};
// Keeps the start style and lets the applied screen take keys.
const toApplied = () => {
  mount('tokyonight');
  settle();
  press('Enter');
  settle();
};
const screenEl = () => host.querySelector('.tstyles-screen');
const rowEls = () => [...host.querySelectorAll('.tstyles-screen-row')];
const texts = () => rowEls().map((r) => r.textContent);
const items = () => rowEls().filter((r) => r.dataset.kind === 'item').map((r) => r.dataset.index);
const highlighted = () => rowEls().filter((r) => r.textContent.startsWith('   > '));

// jsdom has no layout: report sizes for the screen and its probe, 0 for the rest.
const layout = (sizes) => {
  jest.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function rect() {
    let size = { width: 0, height: 0 };
    if (this.classList.contains('tstyles-screen')) size = sizes.screen;
    if (this.classList.contains('tstyles-screen-probe')) size = sizes.probe;
    return { x: 0, y: 0, top: 0, left: 0, right: size.width, bottom: size.height, ...size };
  });
};
const fakeResizeObserver = () => {
  const observers = [];
  window.ResizeObserver = class {
    constructor(callback) {
      this.callback = callback;
      this.targets = [];
      observers.push(this);
    }

    observe(el) {
      this.targets.push(el);
    }

    disconnect() {
      this.targets = [];
    }
  };
  return observers;
};

test('the menu opens on the start style with its star and previews nothing', () => {
  mount('eva');
  expect(screenEl().dataset.mode).toBe('menu');
  expect(texts().slice(0, 3)).toEqual([
    '', '  Choose a style for this terminal', '  Up/Down to preview, Enter to keep, Esc to cancel']);
  expect(highlighted().map((r) => r.dataset.index)).toEqual(['1']);
  expect(highlighted()[0].textContent.startsWith('   > eva')).toBe(true);
  expect(texts().filter((t) => t.includes('*'))).toEqual([highlighted()[0].textContent]);
  // Unmeasured (no layout) means every style shows, with no "more" rows.
  expect(items()).toEqual(['0', '1', '2']);
  expect(texts().some((t) => t.includes('more'))).toBe(false);
  expect(calls.onPreview).not.toHaveBeenCalled();
});

test('a start style the list does not have highlights the first, with no star', () => {
  mount('tokyonight');
  expect(highlighted().map((r) => r.textContent.slice(0, 14))).toEqual(['   > christmas']);
  expect(texts().some((t) => t.includes('*'))).toBe(false);
});

test('swatch cells take their colour as a background', () => {
  mount('tokyonight');
  const cells = [...rowEls()[5].querySelectorAll('span')].filter((s) => s.style.background);
  expect(cells.map((s) => [s.textContent, s.style.background])).toEqual([
    ['    ', 'rgb(5, 10, 22)'], ['    ', 'rgb(230, 237, 243)']]);
});

test('keys that arrive before the menu has been up for a macrotask are dropped', () => {
  mount('tokyonight');
  press('Enter');
  press('ArrowDown');
  press('Escape');
  expect(calls.onKeep).not.toHaveBeenCalled();
  expect(calls.onPreview).not.toHaveBeenCalled();
  expect(calls.onCancel).not.toHaveBeenCalled();
  expect(screenEl().dataset.mode).toBe('menu');
  settle();
  press('ArrowDown');
  expect(calls.onPreview).toHaveBeenCalledWith('eva');
});

test('arrows move one row, stop at the ends and preview only a change', () => {
  mount('tokyonight');
  settle();
  press('ArrowUp');
  expect(calls.onPreview).not.toHaveBeenCalled();
  press('ArrowDown');
  press('ArrowDown');
  press('ArrowDown');
  expect(calls.onPreview.mock.calls).toEqual([['eva'], ['marquee']]);
  expect(highlighted().map((r) => r.dataset.index)).toEqual(['2']);
  press('ArrowUp');
  expect(calls.onPreview).toHaveBeenLastCalledWith('eva');
});

test('two arrows that arrive before React re-renders still move two rows', () => {
  mount('tokyonight');
  settle();
  act(() => {
    keydown('ArrowDown');
    keydown('ArrowDown');
  });
  expect(calls.onPreview.mock.calls).toEqual([['eva'], ['marquee']]);
});

test('only arrows, Enter and Escape act; a held Enter or Escape and a mouse click do nothing', () => {
  mount('tokyonight');
  settle();
  for (const key of ['j', 'k', ' ', 'Tab', 'PageDown', 'q']) press(key);
  press('Enter', { repeat: true });
  press('Escape', { repeat: true });
  act(() => {
    rowEls()[6].dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
  expect(calls.onPreview).not.toHaveBeenCalled();
  expect(calls.onKeep).not.toHaveBeenCalled();
  expect(calls.onCancel).not.toHaveBeenCalled();
  expect(screenEl().dataset.mode).toBe('menu');
  press('Escape');
  expect(calls.onCancel).toHaveBeenCalledTimes(1);
});

test('Enter keeps the highlighted style and shows its banner, prompt and cursor', () => {
  mount('tokyonight');
  settle();
  press('ArrowDown');
  press('Enter');
  expect(calls.onKeep.mock.calls).toEqual([['eva']]);
  expect(screenEl().dataset.mode).toBe('applied');
  expect(texts()).toEqual(['', '  Style applied: eva', '', '', 'NERV // EVA-02', '[PILOT [LOC: ~]', '> ', CONTINUE_LINE]);
  const rows = rowEls();
  expect(rows.map((r) => r.dataset.kind)).toEqual(
    ['blank', 'applied', 'blank', 'banner', 'banner', 'prompt', 'prompt', 'continue']);
  expect(rows[4].firstChild.style.color).toBe('rgb(255, 232, 232)');
  const cursors = host.querySelectorAll('.tstyles-cursor');
  expect(cursors).toHaveLength(1);
  expect(cursors[0].className).toBe('tstyles-cursor tstyles-cursor--filledBox');
  expect(cursors[0].getAttribute('aria-hidden')).toBe('true');
  expect(cursors[0].parentElement).toBe(rows[6]);
  expect(cursors[0]).toBe(rows[6].lastChild);
});

test('the applied screen waits a macrotask, then ignores held and modifier-only keys', () => {
  mount('tokyonight');
  settle();
  press('Enter');
  press('a');
  expect(calls.onDone).not.toHaveBeenCalled();
  settle();
  press('Enter', { repeat: true });
  for (const key of ['Shift', 'Control', 'Alt', 'Meta', 'CapsLock']) press(key);
  expect(calls.onDone).not.toHaveBeenCalled();
  expect(screenEl().dataset.mode).toBe('applied');
  press('a');
  expect(calls.onDone).toHaveBeenCalledTimes(1);
  expect(calls.onKeep).toHaveBeenCalledTimes(1);
});

test('a key right after Enter, before React re-renders, cannot skip the applied screen', () => {
  mount('tokyonight');
  settle();
  act(() => {
    keydown('Enter');
    keydown('a');
  });
  expect(calls.onKeep).toHaveBeenCalledTimes(1);
  expect(calls.onDone).not.toHaveBeenCalled();
  expect(screenEl().dataset.mode).toBe('applied');
});

test("':' on the applied screen ends it and asks for the command line, as Neovim does there", () => {
  toApplied();
  const e = pressEvent(':', { shiftKey: true });
  expect(calls.onDone.mock.calls).toEqual([[{ command: true }]]);
  // The command line takes the focus as this key lands: it must not type a second ':' there.
  expect(e.defaultPrevented).toBe(true);
});

test.each([
  ['Ctrl+P', { ctrlKey: true }],
  ['Cmd+P', { metaKey: true }],
])('%s on the applied screen only ends it: the browser does not get to print', (_, mods) => {
  toApplied();
  const e = pressEvent('p', mods);
  expect(calls.onDone).toHaveBeenCalledTimes(1);
  expect(calls.onDone).not.toHaveBeenCalledWith({ command: true });
  expect(e.defaultPrevented).toBe(true);
});

test('any other key ends the applied screen as before, leaving the key to the browser', () => {
  toApplied();
  const e = pressEvent('a');
  expect(calls.onDone).toHaveBeenCalledTimes(1);
  expect(calls.onDone).not.toHaveBeenCalledWith({ command: true });
  expect(e.defaultPrevented).toBe(false);
});

// The editor itself only opens the command line on a bare ':' (Shift aside).
test.each([['Ctrl', { ctrlKey: true }], ['Cmd', { metaKey: true }], ['Alt', { altKey: true }]])(
  "a ':' with %s ends the applied screen like any other key",
  (_, mods) => {
    toApplied();
    const e = pressEvent(':', mods);
    expect(calls.onDone).toHaveBeenCalledTimes(1);
    expect(calls.onDone).not.toHaveBeenCalledWith({ command: true });
    expect(e.defaultPrevented).toBe(false);
  },
);

test("the cursor takes the kept style's shape and stops blinking under reduced motion", () => {
  window.matchMedia = jest.fn(() => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
  mount('marquee');
  settle();
  press('Enter');
  expect(host.querySelector('.tstyles-cursor').className)
    .toBe('tstyles-cursor tstyles-cursor--vintage tstyles-cursor--still');
});

test('rows and columns come from measuring the screen and a probe cell, and a resize recomputes them', () => {
  // A cell of 8 x 20: ten zeros are 80 wide.
  const sizes = { screen: { width: 800, height: 200 }, probe: { width: 80, height: 20 } };
  layout(sizes);
  const observers = fakeResizeObserver();
  mount('tokyonight');
  // 10 rows: 10 - 9 chrome - 1 leaves no room, so one style shows.
  expect(items()).toEqual(['0']);
  expect(texts()).toContain('     ... 2 more below');
  expect(texts()).toContain('  A halftone Christmas tree with twinkling lights.');
  expect(observers).toHaveLength(1);
  expect(observers[0].targets).toEqual([screenEl(), host.querySelector('.tstyles-screen-probe')]);

  // 20 rows and 30 columns: every style fits, and the description is cut to 30 - 4.
  sizes.screen = { width: 240, height: 400 };
  act(() => observers[0].callback([]));
  expect(items()).toEqual(['0', '1', '2']);
  expect(texts().some((t) => t.includes('more'))).toBe(false);
  expect(texts()).toContain('  A halftone Christmas tree…');
});

test('padding is not room for text: rows and columns come from the content box', () => {
  padding = document.createElement('style');
  padding.textContent = '.tstyles-screen { padding: 0 8px 8px; }';
  document.head.appendChild(padding);
  // A cell of 8 x 20 and a content box of 240 x 76: 30 columns and 3 rows. Counting the
  // padding (16 across, 8 down) would make it 32 columns and 4 rows.
  layout({ screen: { width: 256, height: 84 }, probe: { width: 80, height: 20 } });
  mount('tokyonight');
  expect(texts()).toContain('  A halftone Christmas tree…');
  settle();
  press('ArrowDown');
  press('Enter');
  // The continue line takes the last of the 3 rows, after the prompt and its cursor.
  expect(texts()).toEqual(['[PILOT [LOC: ~]', '> ', CONTINUE_LINE]);
  expect(host.querySelector('.tstyles-cursor').parentElement).toBe(rowEls()[1]);
});

test('a short applied screen keeps the prompt and the continue line on screen', () => {
  layout({ screen: { width: 800, height: 80 }, probe: { width: 80, height: 20 } });
  mount('eva');
  settle();
  press('Enter');
  // 4 rows: the last 3 of the applied rows, then the continue line.
  expect(texts()).toEqual(['NERV // EVA-02', '[PILOT [LOC: ~]', '> ', CONTINUE_LINE]);
  expect(host.querySelector('.tstyles-cursor').parentElement).toBe(rowEls()[2]);
});

test('unmounting leaves no timer or observer behind', () => {
  const observers = fakeResizeObserver();
  mount('tokyonight');
  expect(jest.getTimerCount()).toBe(1);
  unmount();
  expect(jest.getTimerCount()).toBe(0);
  expect(observers[0].targets).toEqual([]);
});

// jsdom 16 has no PointerEvent: build one with the pointerType React copies.
const pointerUp = (el, pointerType = 'touch') => act(() => {
  const e = new MouseEvent('pointerup', { bubbles: true, cancelable: true });
  Object.defineProperty(e, 'pointerType', { value: pointerType });
  el.dispatchEvent(e);
});
const rowOf = (kind, index) => rowEls().find((r) => r.dataset.kind === kind
  && (index === undefined || r.dataset.index === String(index)));
const clickBody = () => {
  const seen = jest.fn();
  document.addEventListener('click', seen);
  const result = document.body.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  document.removeEventListener('click', seen);
  return { result, reached: seen.mock.calls.length > 0 };
};

test('a touch tap on another style moves the highlight and previews it', () => {
  mount('tokyonight');
  settle();
  pointerUp(rowOf('item', 2));
  expect(calls.onPreview.mock.calls).toEqual([['marquee']]);
  expect(highlighted().map((r) => r.dataset.index)).toEqual(['2']);
  expect(calls.onKeep).not.toHaveBeenCalled();
});

test('a touch tap on the highlighted style keeps it and leaves the applied screen up', () => {
  mount('tokyonight');
  settle();
  pointerUp(rowOf('item', 0));
  expect(calls.onKeep.mock.calls).toEqual([['christmas']]);
  expect(screenEl().dataset.mode).toBe('applied');
  expect(calls.onDone).not.toHaveBeenCalled();
});

test('on the applied screen a tap ends it, once the phase has been up for a macrotask', () => {
  mount('tokyonight');
  settle();
  pointerUp(rowOf('item', 0));
  pointerUp(screenEl());
  expect(calls.onDone).not.toHaveBeenCalled();
  settle();
  pointerUp(rowOf('applied'));
  expect(calls.onDone).toHaveBeenCalledTimes(1);
  pointerUp(screenEl());
  expect(calls.onDone).toHaveBeenCalledTimes(1);
});

test('a touch tap on the keys row cancels', () => {
  mount('tokyonight');
  settle();
  pointerUp(rowOf('keys'));
  expect(calls.onCancel).toHaveBeenCalledTimes(1);
  pointerUp(rowOf('keys'));
  expect(calls.onCancel).toHaveBeenCalledTimes(1);
});

test('taps before the menu is ready, and mouse pointerups, do nothing', () => {
  mount('tokyonight');
  pointerUp(rowOf('item', 2));
  pointerUp(rowOf('item', 2), 'pen');
  settle();
  pointerUp(rowOf('item', 2), 'mouse');
  pointerUp(rowOf('item', 0), 'mouse');
  pointerUp(rowOf('keys'), 'mouse');
  expect(calls.onPreview).not.toHaveBeenCalled();
  expect(calls.onKeep).not.toHaveBeenCalled();
  expect(calls.onCancel).not.toHaveBeenCalled();
  expect(texts()[2]).toBe(`  ${KEYS_LINE}`);
});

test('a pen taps like a finger: it previews, keeps, and its closing tap swallows the click', () => {
  mount('tokyonight');
  settle();
  pointerUp(rowOf('item', 2), 'pen');
  expect(calls.onPreview.mock.calls).toEqual([['marquee']]);
  expect(texts()[2]).toBe(`  ${TOUCH_KEYS_LINE}`);
  pointerUp(rowOf('item', 2), 'pen');
  expect(calls.onKeep.mock.calls).toEqual([['marquee']]);
  settle();
  pointerUp(rowOf('applied'), 'pen');
  expect(calls.onDone).toHaveBeenCalledTimes(1);
  unmount();
  expect(clickBody()).toEqual({ result: false, reached: false });
});

test('a tap on any other row only switches the keys row to the tap instructions', () => {
  mount('tokyonight');
  settle();
  pointerUp(rowOf('header'));
  expect(texts()[2]).toBe(`  ${TOUCH_KEYS_LINE}`);
  expect(calls.onPreview).not.toHaveBeenCalled();
  expect(calls.onKeep).not.toHaveBeenCalled();
  expect(calls.onCancel).not.toHaveBeenCalled();
});

test('the keys row shows the tap line from the start when opened by a tap, else after the first tap', () => {
  mount('tokyonight', { touchStart: true });
  expect(texts()[2]).toBe(`  ${TOUCH_KEYS_LINE}`);
  unmount();
  root = createRoot(host);
  mount('tokyonight', { touchStart: false });
  expect(texts()[2]).toBe(`  ${KEYS_LINE}`);
  settle();
  pointerUp(rowOf('item', 1));
  expect(texts()[2]).toBe(`  ${TOUCH_KEYS_LINE}`);
});

test('a tap that closes the picker swallows the click the browser sends after it', () => {
  mount('tokyonight');
  settle();
  pointerUp(rowOf('keys'));
  unmount();
  expect(clickBody()).toEqual({ result: false, reached: false });
  expect(clickBody()).toEqual({ result: true, reached: true });
});

test('a tap that ends the applied screen swallows the click the browser sends after it', () => {
  mount('tokyonight');
  settle();
  pointerUp(rowOf('item', 0));
  settle();
  pointerUp(rowOf('applied'));
  expect(calls.onDone).toHaveBeenCalledTimes(1);
  unmount();
  expect(clickBody()).toEqual({ result: false, reached: false });
  expect(clickBody()).toEqual({ result: true, reached: true });
});

test('the swallowed click is released by the next pointerdown or after a second', () => {
  mount('tokyonight');
  settle();
  pointerUp(rowOf('item', 0));
  settle();
  pointerUp(rowOf('applied'));
  unmount();
  expect(jest.getTimerCount()).toBe(1);
  act(() => {
    window.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
  });
  expect(jest.getTimerCount()).toBe(0);
  expect(clickBody().result).toBe(true);

  root = createRoot(host);
  mount('tokyonight');
  settle();
  pointerUp(rowOf('keys'));
  unmount();
  act(() => jest.advanceTimersByTime(999));
  expect(jest.getTimerCount()).toBe(1);
  act(() => jest.advanceTimersByTime(1));
  expect(clickBody().result).toBe(true);
});

test('keys never install the click guard', () => {
  mount('tokyonight');
  settle();
  press('Escape');
  expect(clickBody().result).toBe(true);
});
