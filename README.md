# Felipe Cremerius — Portfolio

The portfolio of an AI engineer, built with React and styled as a fully interactive **Neovim terminal**. Features a file tree, tabbed buffers, a status line, Telescope fuzzy finder, and a dashboard — all rendered in the browser.

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white)
![Motion](https://img.shields.io/badge/Motion-12-FF0055?logo=framer&logoColor=white)

## Features

- **Neovim UI** — File tree, buffer tabs, status line, and line numbers that mimic a real Neovim session
- **Telescope Integration** — Fuzzy finder overlay for quick navigation between sections
- **Dashboard** — Start screen inspired by Neovim dashboard plugins
- **Deferred backdrops** — Each style's artwork is a CSS variable, so a visitor only downloads the GIF for the style they actually switch to
- **Boot screen** — A cosmetic `lazy.nvim` plugin-loading sequence, skipped outright for anyone who asks for reduced motion
- **Smooth Animations** — Transitions powered by Motion
- **Fully Responsive** — Optimized for desktop, tablet, and mobile
- **Contact Form** — Functional email form via EmailJS

## Theme artwork

The backdrops behind the `:tstyles` styles are the animated GIFs each style
pairs itself with, taken from the `gifs` branch of
[TerminalStyles](https://github.com/fcreme/TerminalStyles). Six are copied byte
for byte (christmas, garden-rain, kitty, koholint, lain, rain). golden-forest
and snowday are the originals from before TerminalStyles cropped the artist's
signature off them, so it still shows here. The rest were re-encoded smaller to
keep each backdrop to about 1 MB or under, at the same dimensions and still
looping forever, keeping every frame (forest, umbrella), every second frame
(marquee, tombraider, octopus) or every third (eva, ex-machina, neon-rain,
skyline). The gitbash, phosphor and sober styles have no artwork, only a plain
background colour. The backdrops are loaded only when their style is selected,
so the page's own background is all a visitor downloads unless they go looking.

The christmas and octopus backdrops are rendered by TerminalStyles' scripts from
the [ascii-magic-art](https://github.com/kailashsr38/ascii-magic-art) pieces by
ASCII Magic ([christmas-tree](https://www.ascii-magic.com/ascii/christmas-tree),
[octopus](https://www.ascii-magic.com/ascii/octopus)). The originals are under
the MIT License, Copyright (c) 2026 ASCII Magic (ascii-magic.com). The koholint
backdrop is the opening scene of Link's Awakening (Link on driftwood at sea), a
game still, and skyline is a pixel-art night city; neither carries a signature
or a stated source.

All of these backdrops are other people's work, used here as decoration:
most of the pixel-art pieces carry their artists' signatures (several are by
[anasabdin](https://anasabdin.itch.io/)), and the film and game stills remain
the property of their rights holders. Nothing here is claimed as original art.

The hover preview on the TerminalStyles project, `public/tstyles-demo.webp`, is
the middle of the picker demo from the same branch (`picker-demo.gif`, frames
9-48: the stretch where the picker previews each style), re-encoded smaller for
the card. It shows those same backdrops, and the same applies to it.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| UI Library | React 18 |
| Styling | Tailwind CSS 3 |
| Animations | Motion |
| Fonts | JetBrains Mono, Cascadia Code (OFL-1.1, via Fontsource) |
| Email | EmailJS |
| Build Tool | Create React App |

## Getting Started

### Prerequisites

- Node.js 16+
- npm or yarn

### Installation

```bash
# Clone the repository
git clone https://github.com/fcreme/MyPortfolio.git
cd MyPortfolio

# Install dependencies
npm install

# Start the dev server
npm start
```

The app will be available at `http://localhost:3000`.

### Production Build

```bash
npm run build
```

Output is generated in the `build/` directory, ready for static hosting.

## Project Structure

```
portfolio/
├── public/
│   └── index.html
├── src/
│   ├── components/
│   │   ├── NeovimTerminal.js      # Main terminal wrapper
│   │   ├── terminal/
│   │   │   ├── Dashboard.js       # Neovim start screen
│   │   │   ├── FileTree.js        # Side panel file explorer
│   │   │   ├── StatusLine.js      # Bottom status bar
│   │   │   ├── TitleBar.js        # Terminal title bar
│   │   │   ├── Line.js            # Line rendering with numbers
│   │   │   ├── Telescope.js       # Fuzzy finder overlay
│   │   │   ├── TerminalPanel.js   # Ctrl+` shell panel
│   │   │   ├── LazyLoader.js      # lazy.nvim style boot screen
│   │   │   ├── CursorContext.js   # Cursor state management
│   │   │   └── views/
│   │   │       ├── ReadmeView.js
│   │   │       ├── AboutView.js
│   │   │       ├── ExperienceView.js
│   │   │       ├── SkillsView.js
│   │   │       ├── ProjectsView.js
│   │   │       ├── ContactView.js
│   │   │       ├── PackageJsonView.js
│   │   │       └── HelpView.js
│   │   └── ui/
│   │       ├── special-text.jsx   # Scramble-in text effect
│   │       ├── link-preview.jsx   # Hover link previews
│   │       └── dither-shader.jsx  # WebGL dither effect
│   ├── lib/
│   │   └── utils.js
│   ├── App.js
│   └── index.js
├── tailwind.config.js
├── postcss.config.js
└── package.json
```

## Deployment

### Vercel

```bash
npm i -g vercel
vercel
```

### Netlify

Set the build command to `npm run build` and the publish directory to `build`.

### GitHub Pages

```bash
npm install --save-dev gh-pages
```

Add to `package.json`:

```json
"homepage": "https://fcreme.github.io/MyPortfolio",
"scripts": {
  "predeploy": "npm run build",
  "deploy": "gh-pages -d build"
}
```

Then run:

```bash
npm run deploy
```

## License

MIT — see [LICENSE](LICENSE). It covers the source code in this repository and
nothing else.

The backdrops in `src/assets/themes` and the demo in `public/tstyles-demo.webp`
are not covered and are not relicensed.
They are other people's work, used here as decoration, and the rights stay with
their artists and rights holders. See [Theme artwork](#theme-artwork) above.
