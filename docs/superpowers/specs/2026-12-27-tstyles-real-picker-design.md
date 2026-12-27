# `:tstyles` as the real TerminalStyles picker: design

Date: 2026-12-27
Repo: `~/MyPortfolio` (github.com/fcreme/MyPortfolio), branch `feat/tstyles-real-picker`
Source of truth for the styles: `~/TerminalStyles` (github.com/fcreme/TerminalStyles), `origin/main` at `81dc10d`, backgrounds on `origin/gifs`

## Why

The Projects page offers a live TerminalStyles demo. Today it is a clickable
`tryIt` line that opens a floating panel with coloured dots and buttons: it reads
as a website widget, not as the tool. The owner wants a visitor to feel they are
using TerminalStyles itself: type the command, get the real menu, watch the
terminal restyle while arrowing, keep a style and see it take over, exactly the
way the PowerShell module behaves in a real terminal.

## What the visitor experiences

1. projects.tsx shows `tryIt: "run :tstyles right here",` as plain text. A mouse
   or the keyboard cannot activate it. (On touch screens a finger tap opens the
   picker, see "Phones and touch".)
2. Typing `:tstyles` in the Neovim command line hides the Neovim UI (file tree,
   tabs, buffer, status line, command line) and shows a full-window "shell
   screen" inside the site's terminal window. The fake title bar stays: it is the
   terminal window, and Neovim has handed that window to a program, like
   `:!tstyles`. The real picker frame is drawn there as monospace text over the
   current look. Opening it changes nothing else: as in the app
   (`Invoke-PickerLoop` draws at the start index and previews nothing until a
   key), the look stays as it was until the first arrow press.
3. Up/Down moves the highlight and restyles the whole site live, the way the app
   splits it: the palette, font weight, CRT glow and titles change on every key
   press (the app's instant OSC retint); the backdrop changes once the highlight
   has rested for about 200 ms (the app's debounced settings write).
4. Enter keeps the highlighted style. The menu is replaced by the app's
   `Style applied: <name>` line, then that style's startup banner (if it has
   one) and prompt, the way the app prints them when it reloads the shell, then
   Neovim's `Press ENTER or type command to continue`. Any key returns to the
   editor, now in the kept style.
5. Esc returns to the editor with exactly the look that was active when
   `:tstyles` was typed, editor colourschemes included. Previews are never saved.

### The menu frame

Ported from `tstyles.ps1` (about lines 2195-2293 at `81dc10d`). Every row is
always painted, blank when it has nothing to say, so the frame height never
changes while arrowing. Top to bottom:

- blank
- `  Choose a style for ` followed by `this terminal` in cyan. "this terminal" is
  what the app prints for a terminal it does not recognise
  (`Get-TerminalDisplayName`, `terminals.ps1`).
- `  Up/Down to preview, Enter to keep, Esc to cancel` in the hint colour
- blank
- `     ... N more above` in the hint colour, or blank
- one row per visible style: prefix `   > ` on the highlighted row, five spaces
  otherwise; the name left-aligned in 16 columns; a space; `*` on the style that
  was active when the picker opened, otherwise a space; a space; the style's
  swatch. The highlighted row is yellow, the others gray.
- `     ... N more below` in the hint colour, or blank
- `  ` + the highlighted style's description (`meta.json`), truncated to the
  screen width minus 4 with `…`, in the hint colour
- `  "quote"` (`meta.json` quote), or blank, in the hint colour

Left out on purpose: the `Tip: run 'tstyles help' for all commands` row (that
command does not exist here), the unreadable-styles note, the capability note,
and `...fetching background`.

Colours: the app writes console colours, and the terminal maps them through the
active scheme. Yellow is the scheme's `brightYellow`, Gray its `white`, Cyan its
`brightCyan` (PowerShell emits SGR 93, 37 and 96 for these; confirm). The hint
colour is `Get-SchemeHintColor` (`lib/color.ps1`), falling back to
`$script:PickerHintFallback` when it returns nothing. The site restyles live, so
all of these come from the highlighted style's scheme.

Swatch: port `Get-SchemeSwatch` (`lib/color.ps1`, from line 47): up to five
background-coloured cells picked in its candidate order, rendered with the same
cell width and spacing as the app, so consecutive rows line up into the solid
vertical bars visible in `picker-demo.gif`.

Scrolling: port `Get-PickerViewport` and `Get-PickerFramePlan`
(`lib/picker.ps1`). Rows available for styles = text rows that fit in the shell
screen − 9 rows of chrome (there is no tip row) − 1. The highlight is centred,
then clamped so the list never runs past either end; the "more above/below" rows
appear only when the list does not fit. Recompute on window resize.

Keys: exactly the app's (`Invoke-PickerLoop`, `lib/picker.ps1`). Up and Down
move one row and stop at the ends (no wrap-around). Enter keeps, Escape cancels.
No j/k, no Ctrl-N/P, no mouse on desktop.

Start position: the highlight starts on the active style when it is one of the
20, otherwise on the first, christmas (`tstyles.ps1` around line 1774). Neither
case previews anything: from tokyonight, the menu opens over tokyonight with the
highlight on christmas and no `*` anywhere.

### After Enter: the shell-reload screen

- As the app does after Enter (`tstyles.ps1` around lines 2625-2636): a blank
  line, `  Style applied: ` followed by the style's name in green (the scheme's
  `brightGreen`, PowerShell's Green), a blank line. Then what the style's shell
  profile prints on reload: its banner lines in their colours, if it has a
  banner (8 of the 20 do: eva, ex-machina, lain, marquee, neon-rain, rain,
  tombraider, umbrella), then its prompt, then a blinking cursor in the style's
  cursor shape. On the last row,
  `Press ENTER or type command to continue` in the colour Neovim uses for it (its
  Question/MoreMsg highlight, which is green in the default scheme; use the
  scheme's green).
- Prompt placeholders: `{CWD}` and `{LEAF}` (the folder's own name; koholint,
  phosphor, skyline and sober use it) are both `~`, `{USER}` is `felipe`,
  `{HOST}` is `portfolio`, `{GITBRANCH}` is ` (main)` in the colours gitbash's
  `prompt.sh` gives it, `{NL}` is a line break.
- Any key, or a tap, returns to the editor in the kept style. The kept style is
  saved the way `:colorscheme` saves it today (localStorage `nvim-theme`).
- The banner and prompt come from each style's `styles/<name>/prompt.sh` at
  `81dc10d`, converted to data by the generator (see Constraints). The
  conversion fails loudly on any shell construct it does not understand rather
  than guessing.

## What a style carries on the site

- **Palette:** as today, the generator maps the 20-colour `scheme.json` to the
  site's CSS variables. Refreshed from `81dc10d`. gitbash is the one light
  style (white background), and today's `readable()` only ever lifts a colour
  toward white, which turns gitbash's text white on white (the reason
  `db05d7e` left it out). On a light background the mapping must darken
  instead.
- **Font:** Cascadia Code, already bundled through Fontsource. Weight 600 for
  `semi-bold`, 400 for `normal` (`theme.json` font.weight). Every real style uses
  Cascadia Code.
- **Background:** the style's image from `origin/gifs` at the `theme.json`
  `backgroundImageOpacity`, always covering the window. The app's `uniform` and
  `none` stretch modes are deliberately not copied: the owner reads letterbox
  bars as broken. Positioned by `theme.json` `backgroundImageAlignment` where it
  is set (skyline is anchored bottom-right).
- **Cursor shape** (`theme.json` cursorShape): `filledBox` is a full block;
  `vintage` is a short block along the bottom of the cell, about a quarter of its
  height (Windows Terminal's vintage cursor); `bar` is a thin vertical bar. It
  shows on the shell-reload screen, after the prompt, which is where the app
  itself shows a cursor. The editor has no text cursor today (the `.nvim-cursor`
  rule in `NeovimTerminal.css` is unused), and adding one to every view is not
  part of this work.
- **CRT glow** for styles with `experimental.retroTerminalEffect: true` (kitty
  and phosphor): a text glow plus faint static scan lines over the page, in the
  style's colours. No animation.
- **Window title:** `theme.json` tabTitle while the style is active, previewed
  or kept, for example `EVA // NERV`, in both the browser tab and the site's
  fake title bar (in a real terminal it is the window's title; the app sets it
  while previewing and the profile sets it on load). The editor colourschemes
  keep the site's normal titles (`felipe@portfolio:~/felipe-portfolio — nvim .`
  in the title bar). On page load both follow the stored theme.
- **Not carried:** kitty's 80% opacity and acrylic (there is nothing behind a
  web page), padding, font size, tab colour, PSReadLine colours.

## Styles list

- The picker lists exactly the 20 TerminalStyles styles, in the app's order:
  christmas, eva, ex-machina, forest, garden-rain, gitbash, golden-forest, kitty,
  koholint, lain, marquee, neon-rain, octopus, phosphor, rain, skyline, snowday,
  sober, tombraider, umbrella.
- New on the site: christmas, gitbash, koholint, octopus, phosphor, skyline.
- Removed: halo, which the app dropped: its palette entry, generated CSS,
  `src/assets/themes/halo.gif`, and any other reference. A visitor with
  `nvim-theme=halo` stored falls back to the default.
- tokyonight, gruvbox and catppuccin leave the picker but stay as editor
  colourschemes: tokyonight is still the default, all three still work with
  `:colorscheme`, and Esc still restores whichever was active.
- The 14 styles already on the site are refreshed to `81dc10d` too (palette,
  description, quote, weight): the site's copy is stale.
- The text that counts styles changes from 15 to 20: the TerminalStyles
  description in `ProjectsView.js` ("Arrow through 15 bundled styles") and the
  `:tstyles` line in `HelpView.js` ("Plus 15 styles from TerminalStyles").

## Backgrounds

- Source: `origin/gifs` in TerminalStyles. New files and sizes: christmas.gif
  777 KB, koholint.gif 340 KB, octopus.gif 1.88 MB, skyline.gif 2.5 MB,
  gitbash.png 900 B (solid), phosphor.png 756 B (solid `#020d02`).
- Slim them the way commit `1cfdfa4` did (gifsicle is installed at
  `/opt/homebrew/bin/gifsicle`): spend palette and lossy budget before dropping
  frames, keep dimensions, keep the animation and the infinite loop. Target: no
  backdrop over about 1 MB.
- Loading without a dark frame. Today the backdrop is a CSS variable, so a
  style change drops the old picture at once and shows black plus the colour
  wash until the new file arrives: a blink on the first preview of every style.
  Instead, a backdrop starts loading only once the highlight has rested on its
  style (about 200 ms, as above), so arrowing quickly downloads nothing it
  passes; the previous backdrop stays up until the new one has loaded and then
  swaps without a dark frame; Esc, or moving on, cancels a pending swap. The
  same applies when the editor returns to a kept style or Esc restores one.
- Provenance: christmas and octopus are rendered by TerminalStyles scripts from
  the ascii-magic-art pieces, credited in their style READMEs. Credit them the
  same way in the README's "Theme artwork" section. koholint (Zelda-themed) and
  skyline have no stated source. Inspect each new image for signatures and
  logos. Crop an artist's signature only together with a credit; never remove a
  company's copyright mark. If a source cannot be found, the README's existing
  general statement covers it, and the PR says so.
- The generator only looks for `<name>.gif` today; it must accept `.png` as
  well.

## Phones and touch

- Tapping the `tryIt` line with a finger opens the picker. A mouse click still
  does nothing (for example, act only on pointer events whose `pointerType` is
  `touch`). The line keeps no underline or hover look.
- In the picker on touch screens: tap a row to highlight and preview it, tap the
  highlighted row again to keep it (Enter). The keys line reads
  `  Tap to preview, tap again to keep, tap here to cancel`, and tapping it
  cancels (Esc).
- On the shell-reload screen, a tap anywhere returns to the editor.
- The frame fits narrow screens without horizontal scrolling. The widest rows
  are the touch keys line (55 columns) and the style rows (49), which do not fit
  a 360-375 px phone at the site's 12 px phone font, so the shell screen's font
  shrinks until 55 columns fit. The description is truncated, as in the app.

## Goals, non-goals, anti-goals

Goals: everything above.

Non-goals:
- Keeping the site in step with TerminalStyles automatically. This is a one-time
  refresh from `81dc10d`, recorded in the generated files.
- Mouse support in the picker on desktop.
- Changes to the `:terminal` pane, Telescope or the other views, beyond removing
  the `tryIt` button code.
- Changing the default theme or the default backdrop (`residentevil.webp`).

Anti-goals (a failure even if everything else works):
- It reads as a web widget: a panel, buttons, dots, cards.
- A blink, flash or layout jump when entering or leaving the picker or the
  shell-reload screen. The owner has flagged blinks before (PR #17).
- Esc not restoring exactly the previous look, or a preview being saved.
- A backdrop over about 1 MB, a backdrop downloading for a style the highlight
  only passed over, or a dark frame while a backdrop loads.
- A company's copyright mark removed from artwork, or an artist's signature
  removed without a credit.
- Console errors, or a warning that fails CI.

## Constraints

- React 18, Create React App, Tailwind 3. CI runs `CI=true npm run build`, so a
  lint warning fails the build.
- `src/components/tstyles-themes.css` and `src/components/terminal/tstylesThemes.js`
  are generated by `scripts/generate-tstyles-themes.py` from
  `scripts/tstyles-palettes.json`. Never hand-edit generated files. All new
  per-style data (banner, prompt, swatch, hint colour, cursor shape, CRT flag,
  tab title, alignment) is produced by the generator as well, with the
  TerminalStyles commit it was read from written into the output.
- Reduced motion is handled in JavaScript (`usePrefersReducedMotion`). The new
  screens add no motion; the cursor blink stops under reduced motion.
- The `tryIt` button code from PR #20 (`tryReady`, `.try-command` styles, role,
  tabIndex, title, key handler) becomes obsolete and is removed.
- Work on the branch; open a PR; the owner reviews and asks for the merge. No AI
  attribution lines in commits or PR descriptions.

## Approaches considered

1. **Full window (chosen).** The picker takes over the terminal window the way
   the real app does with Clear-Host. The menu is drawn as text over the style's
   background, and Enter shows the banner and prompt before returning to the
   editor. Most faithful to the app; needs a new full-window mode in the site.
2. **Terminal pane.** `:tstyles` opens the bottom `felipe@portfolio:~$` pane and
   runs the menu there; Enter prints the banner and the pane's prompt becomes the
   style's. Feels like a shell, but the pane is 200 px (about 10 lines), all of
   which the menu's chrome uses, so it would have to grow while the picker is
   open.
3. **Restyle today's floating panel.** Least work, but still a widget over the
   editor, which is what the owner wants gone.

The owner chose 1.

## Decided with the owner (2026-12-27)

Full window. Plain-text `tryIt` line. Only the 20 app styles in the picker; the
editor colourschemes stay reachable with `:colorscheme` and Esc. Keyboard only in
the menu, as in the app. Banner, prompt and Neovim's continue line after Enter.
Cursor shape, CRT glow and tab title per style. No kitty transparency. Add the
six styles and drop halo, with each background's source checked and credited.
Touch: tap the line to open, tap to preview, tap again to keep, "tap here to
cancel".

## Calls made after review (not yet confirmed by the owner)

A reviewer read this design as its builder. These came out of that and are my
decisions, each one following the app or the owner's stated wishes:

- The cursor shape shows only on the shell-reload screen, because the editor has
  no text cursor today. (The earlier playback said "each style brings its cursor
  shape" without knowing that.)
- Opening `:tstyles` changes nothing until the first arrow press, as in the app.
- The palette changes on every key press, the backdrop once the highlight
  rests, and the old backdrop stays up until the new one has loaded, so no style
  change ever shows a dark frame.
- After Enter, the screen starts with the app's `Style applied: <name>` line.
  12 of the 20 styles print no banner, so without it their screen would be just
  a prompt.
- The fake title bar shows the style's title too, not only the browser tab.

## Left to the builder

- Component structure and state (for example closed, picker, reload screen,
  closed again), and how the Neovim UI is hidden while the title bar stays.
- How `prompt.sh` is converted (or `profile.ps1`, if that is simpler), as long
  as anything unrecognised fails the generator.
- Exact cursor and CRT CSS, exact slimming settings within the size target, and
  the touch-detection method.
- Whether returning to the editor after a keep also echoes
  `:colorscheme <name>` in the command line.
