import {
  framePlan, pickerViewport, stepIndex, truncate, isContinueKey, menuAction, menuRows, appliedRows,
} from './picker';

const text = (row) => row.segs.map((s) => s.text).join('');
const THREE = [
  { id: 'christmas', description: 'A tree.', quote: '', swatch: ['#000000', '#111111', '#222222', '#333333', '#444444'] },
  { id: 'eva', description: 'Evangelion / Asuka body-scan.', quote: 'Anta baka?', swatch: ['#0a0006', '#ffe8e8', '#ff3d5a', '#d4ddf0', '#4a0a14'] },
  { id: 'ex-machina', description: 'Bluebook.', quote: '', swatch: ['#000000', '#111111', '#222222', '#333333', '#444444'] },
];
const TWENTY = Array.from({ length: 20 }, (_, i) => ({ id: `s${i}`, description: '', quote: '', swatch: [] }));

test('frame when everything fits', () => {
  const rows = menuRows({ themes: THREE, index: 1, activeIndex: 1, windowRows: 40, columns: 100, touch: false });
  expect(rows.map((r) => r.kind)).toEqual(
    ['blank', 'header', 'keys', 'blank', 'above', 'item', 'item', 'item', 'below', 'description', 'quote']);
  expect(rows.map(text).slice(0, 5)).toEqual(
    ['', '  Choose a style for this terminal', '  Up/Down to preview, Enter to keep, Esc to cancel', '', '']);
  expect(rows[1].segs).toEqual([{ text: '  Choose a style for ', role: 'plain' }, { text: 'this terminal', role: 'target' }]);
  expect(rows[5].segs[0]).toEqual({ text: '     ' + 'christmas'.padEnd(16) + '   ', role: 'item' });
  expect(rows[6].segs[0]).toEqual({ text: '   > ' + 'eva'.padEnd(16) + ' * ', role: 'selected' });
  expect(rows[6].index).toBe(1);
  expect(rows[6].segs.slice(1, 3)).toEqual([{ text: '    ', role: 'swatch', bg: '#0a0006' }, { text: ' ', role: 'plain' }]);
  expect(rows[6].segs).toHaveLength(11);
  expect(text(rows[8])).toBe('');
  expect(text(rows[9])).toBe('  Evangelion / Asuka body-scan.');
  expect(text(rows[10])).toBe('  "Anta baka?"');
});

test('scrolling keeps the highlight centred and clamped', () => {
  const at = (index) => menuRows({ themes: TWENTY, index, activeIndex: -1, windowRows: 15, columns: 100, touch: false });
  const ids = (rows) => rows.filter((r) => r.kind === 'item').map((r) => r.index);
  const r0 = at(0);
  expect(ids(r0)).toEqual([0, 1, 2, 3, 4]);
  expect(text(r0.find((r) => r.kind === 'above'))).toBe('');
  expect(text(r0.find((r) => r.kind === 'below'))).toBe('     ... 15 more below');
  const r10 = at(10);
  expect(ids(r10)).toEqual([8, 9, 10, 11, 12]);
  expect(text(r10.find((r) => r.kind === 'above'))).toBe('     ... 8 more above');
  expect(text(r10.find((r) => r.kind === 'below'))).toBe('     ... 7 more below');
  const r19 = at(19);
  expect(ids(r19)).toEqual([15, 16, 17, 18, 19]);
  expect(text(r19.find((r) => r.kind === 'above'))).toBe('     ... 15 more above');
  expect(text(r19.find((r) => r.kind === 'below'))).toBe('');
});

test('frame plan edges', () => {
  expect(framePlan(20, 0, 0)).toEqual({ chromeRows: 9, available: 20, first: 0, count: 20, more: false, frameRows: 29, fits: true });
  expect(framePlan(20, 5, 5)).toEqual({ chromeRows: 9, available: -5, first: 5, count: 1, more: true, frameRows: 10, fits: false });
  expect(framePlan(3, 1, 40)).toEqual({ chromeRows: 9, available: 30, first: 0, count: 3, more: false, frameRows: 12, fits: true });
  expect(pickerViewport(0, 0, 10)).toEqual({ first: 0, count: 0, more: false });
});

test('touch keys line and description truncation', () => {
  const long = [{ ...THREE[0], description: 'Quiet alpine wilderness. Snow-tipped peaks at golden hour, mirror lake.' }];
  const rows = menuRows({ themes: long, index: 0, activeIndex: -1, windowRows: 40, columns: 30, touch: true });
  expect(text(rows[2])).toBe('  Tap to preview, tap again to keep, tap here to cancel');
  expect(text(rows.find((r) => r.kind === 'description'))).toBe('  Quiet alpine wilderness. …');
  expect(text(rows.find((r) => r.kind === 'quote'))).toBe('  ');
  expect(truncate('', 10)).toBe('');
  expect(truncate('abc', 1)).toBe('');
  expect(truncate('abc', 3)).toBe('abc');
});

test('arrows stop at the ends', () => {
  expect(stepIndex(0, -1, 20)).toBe(0);
  expect(stepIndex(19, 1, 20)).toBe(19);
  expect(stepIndex(5, 1, 20)).toBe(6);
  expect(stepIndex(5, -1, 20)).toBe(4);
});

test("menu keys are exactly the app's, and a held Enter or Esc does nothing", () => {
  expect(menuAction({ key: 'ArrowUp' })).toBe('up');
  expect(menuAction({ key: 'ArrowDown', repeat: true })).toBe('down');
  expect(menuAction({ key: 'Enter' })).toBe('keep');
  expect(menuAction({ key: 'Enter', repeat: true })).toBeNull();
  expect(menuAction({ key: 'Escape' })).toBe('cancel');
  expect(menuAction({ key: 'Escape', repeat: true })).toBeNull();
  for (const key of ['j', 'k', 'q', ' ', 'Tab', 'PageDown', 'Home']) expect(menuAction({ key })).toBeNull();
});

test('held or modifier-only keys do not dismiss the applied screen', () => {
  expect(isContinueKey({ key: 'Enter', repeat: true })).toBe(false);
  for (const key of ['Shift', 'Control', 'Alt', 'Meta', 'CapsLock']) expect(isContinueKey({ key })).toBe(false);
  expect(isContinueKey({ key: 'Enter', repeat: false })).toBe(true);
  expect(isContinueKey({ key: 'a' })).toBe(true);
  expect(isContinueKey({ key: 'Escape' })).toBe(true);
});

test('applied screen with and without a banner', () => {
  const eva = { id: 'eva', banner: [[], [['+---+', '#ff3d5a']]], prompt: [[['[PILOT', '#ff3d5a']], [['>', '#ff3d5a'], [' ', null]]] };
  const rows = appliedRows(eva);
  expect(rows.map((r) => r.kind)).toEqual(['blank', 'applied', 'blank', 'banner', 'banner', 'prompt', 'prompt']);
  expect(rows[1].segs).toEqual([{ text: '  Style applied: ', role: 'plain' }, { text: 'eva', role: 'green' }]);
  expect(rows[4].segs).toEqual([{ text: '+---+', color: '#ff3d5a' }]);
  expect(rows[6].cursor).toBe(true);
  expect(rows[5].cursor).toBeFalsy();
  const plain = appliedRows({ id: 'sober', banner: [], prompt: [[['> ', null]]] });
  expect(plain.map((r) => r.kind)).toEqual(['blank', 'applied', 'blank', 'prompt']);
  const short = appliedRows(eva, 4);
  expect(short.map((r) => r.kind)).toEqual(['banner', 'prompt', 'prompt']);
  expect(short[2].cursor).toBe(true);
  expect(appliedRows(eva, 40)).toHaveLength(7);
});
