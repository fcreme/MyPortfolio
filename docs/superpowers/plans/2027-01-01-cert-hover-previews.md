# Certificate Hover Previews Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Hovering a Claude certification on experience.md previews the real certificate, and clicking it opens Anthropic Academy's verification page in a new tab.

**Architecture:** Each certification title on experience.md is wrapped in the existing `LinkPreview` (`src/components/ui/link-preview.jsx`), the way the TerminalStyles description link in `ProjectsView.js` already is. It stays `disabled` until its `SpecialText` reports `onComplete`. The pictures are static WebP files in `public/certs/`, rendered from the official certificate PDFs.

**Tech Stack:** React 18 (Create React App), Radix HoverCard via LinkPreview, Jest with jsdom (React's `createRoot` + `act`, no Testing Library), macOS `qlmanage` and headless Chrome for the pictures.

**Spec:** `docs/superpowers/specs/2027-01-01-cert-hover-previews-design.md`

## Global Constraints

- The titles, dates and verification URLs are exactly as in the spec's table, in that order: Introduction to subagents (Jun 2026), Model Context Protocol: Advanced Topics (Feb 2026), Introduction to Model Context Protocol (Feb 2026), Claude Code in Action (Jan 2026), Claude 101 (Feb 2026). The issuer text stays ` — Anthropic, <date>`.
- The card is 240 × 185 px, the certificate's 792 × 612 pt page scaled down. Each picture is a 480 × 371 WebP, under 40 KB.
- The link uses the theme's `syn-link` class, so it follows all 20 styles. Image paths are prefixed with `process.env.PUBLIC_URL`.
- Before its title has finished typing in, a certification takes no hover or click, and shows no underline.
- Don't touch the generated `src/components/tstyles-themes.css` or `src/components/terminal/tstylesThemes.js`.
- Commits and the PR body carry no AI attribution. Open a PR; don't merge it.

## Review Focus

1. A visitor hovers or clicks a title while it is still typing in: nothing opens. (Task 2 test: pointer events stay off until typed in.)
2. The typing animation starts from blank spaces, so an underline would sit under nothing. It must stay invisible until the title is complete, then fade in. (Task 2 test: the ready class; Task 3 browser check: the computed underline colour.)
3. With reduced motion, the titles appear at once and work immediately. (Task 2 test.)
4. The last certification sits at the bottom of the page, in a window as narrow as 1024 px: its card must stay fully on screen. (Task 3 browser check.)
5. On a touch screen, a tap opens the verification page and leaves no card stuck open. (Task 3 browser check with touch emulation.)

---

### Task 1: Certificate pictures

**Files:**
- Create: `public/certs/introduction-to-subagents.webp`, `public/certs/mcp-advanced-topics.webp`, `public/certs/introduction-to-mcp.webp`, `public/certs/claude-code-in-action.webp`, `public/certs/claude-101.webp`
- Test: `src/components/terminal/views/ExperienceView.test.js` (new)

**Interfaces:**
- Produces: the five files above. Task 2 refers to each by its name without the extension (`introduction-to-subagents`, …).

Source PDFs (downloaded from the verification pages, in `/private/tmp/claude-501/s/953069019111/scratchpad/certs-dl/`): `d6ia5bnsxvs4.pdf` → introduction-to-subagents, `xjqpnkw35afc.pdf` → mcp-advanced-topics, `x9dv4ys6mrhk.pdf` → introduction-to-mcp, `w54pnzj343bu.pdf` → claude-code-in-action, `bxmty8hsg3q7.pdf` → claude-101.

- [ ] **Step 1: Write the failing test**

In `describe('certificate pictures')`, `test('each is a 480x371 WebP under 40 KB')`, for each of the five names read `public/certs/<name>.webp` with `fs` (path from `__dirname`: `../../../../public/certs`) and assert:
- bytes 0–3 are `RIFF` and 8–11 are `WEBP`;
- width 480 and height 371, read from the first chunk: `VP8 ` (14-bit little-endian values at offsets 26 and 28) or `VP8X` (24-bit little-endian value + 1 at offsets 24 and 27);
- `byteLength < 40 * 1024`.

- [ ] **Step 2: Run it and watch it fail**

Run: `CI=true npx react-scripts test --watchAll=false ExperienceView`
Expected: FAIL with ENOENT for `introduction-to-subagents.webp`.

- [ ] **Step 3: Render the pictures**

- For each PDF, `qlmanage -t -s 960 -o <scratch dir> <pdf>` writes `<id>.pdf.png` at 960 px wide.
- In headless Chrome (the same binary and flags as `scripts/cv/build.sh`, plus `--virtual-time-budget=3000 --dump-dom`), load a scratch page that embeds the PNG as a data URL. It draws the PNG onto a 480 × 371 canvas created with `{ alpha: false }`, with `imageSmoothingQuality = 'high'`, and writes `canvas.toDataURL('image/webp', 0.8)` into a `<pre id="out">`.
- Decode that into `public/certs/<name>.webp`. Keep the scratch scripts out of the repo.
- Then look at each picture: it shows the course its name says, and nothing beyond the name, course and Anthropic branding.

- [ ] **Step 4: Run the test and watch it pass**

Run: `CI=true npx react-scripts test --watchAll=false ExperienceView`
Expected: PASS.

- [ ] **Step 5: Commit** the five pictures and the test. The message records the recipe: qlmanage at 960 px, then a Chrome canvas at 480 × 371, WebP quality 0.8.

### Task 2: Certification links on experience.md

**Files:**
- Modify: `src/components/terminal/views/ExperienceView.js` (the `# Certifications` block at the end, currently four hard-coded lines)
- Modify: `src/components/NeovimTerminal.css` (right after `.syn-link:hover`)
- Test: `src/components/terminal/views/ExperienceView.test.js`

**Interfaces:**
- Consumes: the Task 1 picture names; `LinkPreview({ url, imageSrc, width, height, newTab, disabled, className, children })`; `SpecialText`'s `onComplete`.

- [ ] **Step 1: Write the failing tests**

Set up as `Backdrop.test.js` does: `window.IS_REACT_ACT_ENVIRONMENT = true`, `createRoot` on a div in `document.body`, and `jest.useFakeTimers()`. Stub `window.IntersectionObserver` with a no-op class, and `window.matchMedia` returning `{ matches: <reduced?>, addEventListener() {}, removeEventListener() {} }`. Restore both afterwards.

Define `certLinks = () => [...host.querySelectorAll('a[href^="https://verify.skilljar.com/"]')]`, and "typed in" as `act(() => jest.runAllTimers())`.

- `test('lists the five certifications newest first, each opening its verification page in a new tab')`: after typing in,
  - the links' `textContent` values are the five titles in spec order, and their `href`s are the five spec URLs in order;
  - every link has `target === '_blank'` and `rel === 'noopener noreferrer'`;
  - each link's line (`closest('.nvim-line')`) contains ` — Anthropic, <date>`.
- `test('a certification ignores the pointer and shows no underline until its title has typed in')`:
  - right after mount, all five links have `style.pointerEvents === 'none'` and no `is-ready` class;
  - after typing in, `style.pointerEvents === ''` and `classList.contains('is-ready')`.
- `test('with reduced motion every certification is ready at once')`: with `matches: true`, after mount and without running timers, all five links have `is-ready` and no `pointerEvents` of `none`.
- `test('each certification warms its own certificate picture')`: the page's `img` `src`s include `/certs/<name>.webp` for all five names.

- [ ] **Step 2: Run them and watch them fail**

Run: `CI=true npx react-scripts test --watchAll=false ExperienceView`
Expected: the four new tests FAIL, because there are no verify links yet. The picture test still passes.

- [ ] **Step 3: Implement**

In `ExperienceView.js`:
- Define a module-level `CERTIFICATIONS` array with `{ title, date, url, image }` entries, in spec order. Comment that each picture is the certificate PDF from its verification page, rendered at twice the card size.
- Add `const [certReady, setCertReady] = useState({})`.
- Render one `Line` per certification:
  - the `- ` list-marker `SpecialText` as now;
  - then `LinkPreview` with `url`, `newTab`, `imageSrc={`${process.env.PUBLIC_URL}/certs/${image}.webp`}`, `width={240}` `height={185}`, `className` `'syn-link cert-link'` plus `' is-ready'` once ready, and `disabled={!certReady[i]}`. It wraps a `SpecialText` of the title whose `onComplete` sets `certReady[i]`. Drop the old `syn-bold`: the link colour replaces it;
  - then the ` — Anthropic, <date>` comment `SpecialText` as now.
- Keep the same `speed` and `next()` steps as the current lines.

In `NeovimTerminal.css`, after `.syn-link:hover`, with a comment on why (the animation starts from blank spaces, and an underline under them is a line with nothing on it):
- `.syn-link.cert-link { text-decoration-color: transparent; transition: color 0.15s, text-decoration-color 0.15s; }`
- `.syn-link.cert-link.is-ready { text-decoration-color: currentColor; }`

- [ ] **Step 4: Run the tests and watch them pass**

Run: `CI=true npx react-scripts test --watchAll=false`
Expected: every suite passes, the four earlier files included.

- [ ] **Step 5: Commit** the view, the CSS and the tests.

### Task 3: Production check, then PR

- [ ] **Step 1: Build.** Run `CI=true npm run build`. Expected: "Compiled successfully", with no warnings.
- [ ] **Step 2: Check it in a browser.** Serve `build/` locally (`python3 -m http.server --directory build <port>`, stopped by its PID afterwards) and open it in the DevTools Chrome at 1440 × 900. Open experience.md.
  - While the titles are typing in: each certification link has pointer events `none`, and its computed `text-decoration-color` is transparent.
  - Afterwards: the underline is showing. Hovering each of the five opens a card whose `img` src is that certification's picture. Screenshot one card.
  - At 1024 × 768, the card for Claude 101 (the last line) is fully inside the viewport.
  - With touch emulation, tapping a title opens a new tab at its verification URL, and no card stays open.
  - The console shows no errors.
- [ ] **Step 3: Open the PR.** Push `feat/cert-previews` and open a PR to `main`, with no AI attribution in the body. Poll `gh pr checks` until build, Vercel and Vercel Preview Comments pass. Report the preview URL. Don't merge.
