import { THEMES, PICKER_THEMES, DEFAULT_THEME, isTheme, themeById } from './themes';

test('the picker lists exactly the 20 TerminalStyles styles in the app order', () => {
  expect(PICKER_THEMES.map((t) => t.id)).toEqual([
    'christmas', 'eva', 'ex-machina', 'forest', 'garden-rain', 'gitbash', 'golden-forest', 'kitty',
    'koholint', 'lain', 'marquee', 'neon-rain', 'octopus', 'phosphor', 'rain', 'skyline', 'snowday',
    'sober', 'tombraider', 'umbrella']);
});

test('editor colourschemes stay themes but leave the picker', () => {
  for (const id of ['tokyonight', 'gruvbox', 'catppuccin']) {
    expect(isTheme(id)).toBe(true);
    expect(PICKER_THEMES.some((t) => t.id === id)).toBe(false);
  }
});

test('a stored halo falls back to the default', () => {
  expect(isTheme('halo')).toBe(false);
  expect(themeById('halo').id).toBe(DEFAULT_THEME);
});

test('every theme carries what the site applies', () => {
  for (const t of THEMES) {
    expect(t.backdrop).toBeTruthy();
    expect(['filledBox', 'vintage', 'bar']).toContain(t.cursor);
    expect(typeof t.retro).toBe('boolean');
  }
  expect(themeById('eva').title).toBe('EVA // NERV');
  expect(themeById('tokyonight').title).toBeNull();
  expect(themeById('kitty').retro).toBe(true);
  expect(themeById('phosphor').retro).toBe(true);
  expect(themeById('gitbash').cursor).toBe('bar');
});
