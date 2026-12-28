// Pure logic for the TerminalStyles picker and the "Style applied" screen.
// Ports Get-PickerViewport and Get-PickerFramePlan (TerminalStyles lib/picker.ps1).

export const CHROME_ROWS = 9;
export const TARGET_LABEL = 'this terminal';
export const KEYS_LINE = 'Up/Down to preview, Enter to keep, Esc to cancel';
export const TOUCH_KEYS_LINE = 'Tap to preview, tap again to keep, tap here to cancel';
export const CONTINUE_LINE = 'Press ENTER or type command to continue';

const MODIFIER_KEYS = ['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'];

export function pickerViewport(total, selected, available) {
  if (total <= 0) return { first: 0, count: 0, more: false };
  const visible = Math.max(1, Math.min(total, available));
  if (visible >= total) return { first: 0, count: total, more: false };
  let first = selected - Math.floor(visible / 2);
  if (first < 0) first = 0;
  if (first + visible > total) first = total - visible;
  return { first, count: visible, more: true };
}

export function framePlan(total, selected, windowRows) {
  // One row is reserved so ending the last line cannot scroll the window.
  const available = windowRows > 0 ? windowRows - CHROME_ROWS - 1 : total;
  const vp = pickerViewport(total, selected, available);
  const frameRows = CHROME_ROWS + vp.count;
  return {
    chromeRows: CHROME_ROWS,
    available,
    first: vp.first,
    count: vp.count,
    more: vp.more,
    frameRows,
    fits: windowRows <= 0 || frameRows < windowRows,
  };
}

export function stepIndex(index, delta, total) {
  return Math.max(0, Math.min(total - 1, index + delta));
}

export function truncate(text, room) {
  if (!text) return '';
  if (text.length <= room) return text;
  if (room <= 1) return '';
  return text.slice(0, room - 1) + '…';
}

export function isContinueKey(event) {
  return !event.repeat && !MODIFIER_KEYS.includes(event.key);
}

export function menuAction(event) {
  switch (event.key) {
    case 'ArrowUp': return 'up';
    case 'ArrowDown': return 'down';
    case 'Enter': return event.repeat ? null : 'keep';
    case 'Escape': return event.repeat ? null : 'cancel';
    default: return null;
  }
}

const hint = (text) => [{ text, role: 'hint' }];

export function menuRows({ themes, index, activeIndex, windowRows, columns, touch }) {
  const plan = framePlan(themes.length, index, windowRows);
  const room = columns > 20 ? columns - 4 : 76;
  const rows = [
    { kind: 'blank', segs: [] },
    {
      kind: 'header',
      segs: [{ text: '  Choose a style for ', role: 'plain' }, { text: TARGET_LABEL, role: 'target' }],
    },
    { kind: 'keys', segs: hint('  ' + (touch ? TOUCH_KEYS_LINE : KEYS_LINE)) },
    { kind: 'blank', segs: [] },
    { kind: 'above', segs: plan.first > 0 ? hint(`     ... ${plan.first} more above`) : [] },
  ];
  for (let i = plan.first; i < plan.first + plan.count; i += 1) {
    const { id, swatch } = themes[i];
    const segs = [{
      text: (i === index ? '   > ' : '     ') + id.padEnd(16) + ' ' + (i === activeIndex ? '*' : ' ') + ' ',
      role: i === index ? 'selected' : 'item',
    }];
    for (const bg of swatch) {
      segs.push({ text: '    ', role: 'swatch', bg });
      segs.push({ text: ' ', role: 'plain' });
    }
    rows.push({ kind: 'item', index: i, segs });
  }
  const below = themes.length - plan.first - plan.count;
  rows.push({ kind: 'below', segs: below > 0 ? hint(`     ... ${below} more below`) : [] });
  const current = themes[index] || {};
  rows.push({ kind: 'description', segs: hint('  ' + truncate(current.description, room)) });
  rows.push({
    kind: 'quote',
    segs: hint('  ' + (current.quote ? '"' + truncate(current.quote, room) + '"' : '')),
  });
  return rows;
}

export function appliedRows(theme, windowRows = 0) {
  const rows = [
    { kind: 'blank', segs: [] },
    {
      kind: 'applied',
      segs: [{ text: '  Style applied: ', role: 'plain' }, { text: theme.id, role: 'green' }],
    },
    { kind: 'blank', segs: [] },
  ];
  const toSegs = (line) => line.map(([text, color]) => ({ text, color }));
  theme.banner.forEach((line) => rows.push({ kind: 'banner', segs: toSegs(line) }));
  theme.prompt.forEach((line, i) => {
    const row = { kind: 'prompt', segs: toSegs(line) };
    if (i === theme.prompt.length - 1) row.cursor = true;
    rows.push(row);
  });
  if (windowRows > 1 && rows.length > windowRows - 1) return rows.slice(rows.length - (windowRows - 1));
  return rows;
}
