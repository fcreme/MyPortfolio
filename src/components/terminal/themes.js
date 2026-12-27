import residentEvilBackdrop from '../../assets/themes/residentevil.webp';
import { TSTYLES_THEMES } from './tstylesThemes';

// What the site applies besides the colours: the TerminalStyles themes bring
// their own from the generator, the editor colourschemes share these.
const EDITOR_LOOK = {
  backdrop: residentEvilBackdrop,
  backdropOpacity: 1,
  backdropPosition: 'center center',
  title: null,
  cursor: 'filledBox',
  retro: false,
};

/**
 * The editor's own colourschemes, hand-written in NeovimTerminal.css.
 * Swatches are that theme's tag / function / type colours, so the dots in the
 * picker are the palette rather than a guess at it.
 */
export const EDITOR_THEMES = [
  { id: 'tokyonight', blurb: 'Cool blues & purples', swatch: ['#f87171', '#fbbf24', '#60a5fa'], ...EDITOR_LOOK },
  { id: 'gruvbox', blurb: 'Warm browns & oranges', swatch: ['#fb4934', '#b8bb26', '#fabd2f'], ...EDITOR_LOOK },
  { id: 'catppuccin', blurb: 'Soft pastels (mocha)', swatch: ['#f38ba8', '#f9e2af', '#89b4fa'], ...EDITOR_LOOK },
];

/** The styles the TerminalStyles picker lists, in the app's order. */
export const PICKER_THEMES = TSTYLES_THEMES;

/** Every theme the site can apply; `:colorscheme` can name any of them. */
export const THEMES = [...EDITOR_THEMES, ...TSTYLES_THEMES];

export const DEFAULT_THEME = 'tokyonight';

export const DEFAULT_WINDOW_TITLE = 'felipe@portfolio:~/felipe-portfolio — nvim .';

export const isTheme = (id) => THEMES.some((t) => t.id === id);

/** The theme named `id`, or the default theme when there is none. */
export const themeById = (id) =>
  THEMES.find((t) => t.id === id) ?? THEMES.find((t) => t.id === DEFAULT_THEME);

export const themeIndex = (id) => {
  const i = THEMES.findIndex((t) => t.id === id);
  return i === -1 ? 0 : i;
};
