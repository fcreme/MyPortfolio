#!/usr/bin/env python3
"""
Turn the TerminalStyles colour schemes into site themes.

`tstyles-palettes.json` is lifted straight from github.com/fcreme/TerminalStyles
(scheme, theme, description, quote and prompt.sh per style). Each scheme is a
20-colour ANSI palette; the site wants 54 semantic CSS variables. The mapping
below is read off the three hand-written themes already in NeovimTerminal.css:
the translucent variables are the theme's own foreground at low alpha, not
white, which is what keeps a warm palette warm.

Regenerate with:  python3 scripts/generate-tstyles-themes.py
"""
import json, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

def rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))

def hexs(c):
    return '#%02x%02x%02x' % tuple(max(0, min(255, round(x))) for x in c)

def mix(a, b, t):
    """t=0 -> a, t=1 -> b"""
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))

def rgba(c, a):
    r, g, b = (round(x) for x in c)
    return f'rgba({r}, {g}, {b}, {a})'

def luminance(c):
    def ch(v):
        v /= 255
        return v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4
    r, g, b = (ch(x) for x in c)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b

def contrast(a, b):
    la, lb = luminance(a), luminance(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)

def readable(c, bg, target):
    """Move a colour away from bg's side (toward white on dark, black on light) until it clears `target`."""
    if contrast(c, bg) >= target:
        return c
    end = (0, 0, 0) if luminance(bg) > 0.5 else (255, 255, 255)
    for t in [i / 40 for i in range(1, 41)]:
        moved = mix(c, end, t)
        if contrast(moved, bg) >= target:
            return moved
    return end

SWATCH_SLOTS = ['background', 'foreground', 'cursorColor', 'brightRed', 'brightCyan',
                'selectionBackground', 'brightPurple', 'brightYellow', 'brightGreen', 'brightBlue',
                'black', 'red', 'green', 'yellow', 'blue', 'purple', 'cyan', 'white',
                'brightBlack', 'brightWhite']

def normal_hex(value):
    """Port of ConvertTo-NormalHex: '#rgb', '#rrggbb' or '#rrggbbaa' (the '#' optional) -> '#rrggbb', else None."""
    if not isinstance(value, str):
        return None
    h = value.strip().lstrip('#')
    if not re.fullmatch(r'[0-9a-fA-F]+', h):
        return None
    if len(h) == 3:
        h = ''.join(ch * 2 for ch in h)
    elif len(h) in (6, 8):
        h = h[:6]
    else:
        return None
    return '#' + h.lower()

def scheme_swatch(scheme):
    """Port of Get-SchemeSwatch: the first five distinct colours from SWATCH_SLOTS."""
    picks = []
    for slot in SWATCH_SLOTS:
        if len(picks) >= 5:
            break
        h = normal_hex(scheme.get(slot))
        if h and h not in picks:
            picks.append(h)
    return picks

def scheme_hint_color(scheme):
    """Port of Get-SchemeHintColor: foreground blended toward background, dimmest that still reads."""
    fg, bg = normal_hex(scheme.get('foreground')), normal_hex(scheme.get('background'))
    if not fg or not bg:
        return '#a0a0a0'
    for w in (0.65, 0.55, 0.45, 0.35, 0.25, 0.15):
        blend = hexs(mix(rgb(fg), rgb(bg), w))
        if contrast(rgb(blend), rgb(bg)) >= 4.5:
            return blend
    return fg

def menu_colors(scheme):
    """The colours the picker's console names land on: Yellow, Gray, Cyan and Green."""
    bg = rgb(scheme['background'])
    slots = {'yellow': 'brightYellow', 'gray': 'white', 'cyan': 'brightCyan', 'green': 'brightGreen'}
    return {k: hexs(readable(rgb(scheme[v]), bg, 3.0)) for k, v in slots.items()}

def backdrop_file(name):
    """The one .gif or .png a style ships in src/assets/themes."""
    for ext in ('gif', 'png'):
        if os.path.isfile(os.path.join(ROOT, 'src/assets/themes', f'{name}.{ext}')):
            return f'{name}.{ext}'
    raise ValueError(f'{name}: no backdrop in src/assets/themes')

def build(style):
    """One entry of tstyles-palettes.json's `styles` -> {CSS variable: value}."""
    scheme, name = style['scheme'], style['name']
    S = {k: rgb(v) for k, v in scheme.items() if isinstance(v, str) and v.startswith('#')}
    bg, fg = S['background'], S['foreground']
    fg = readable(fg, bg, 7.0)

    # Syntax colours must stay legible on this background.
    def syn(key, target=4.0):
        return hexs(readable(S[key], bg, target))

    darker = mix(bg, (0, 0, 0), 0.35)
    lighter = mix(bg, fg, 0.10)
    blue, green = S['brightBlue'], S['brightGreen']

    # theme.json carries these; the site had no way to express them until now.
    weight = '600' if style['theme'].get('weight') == 'semi-bold' else '400'
    # Every bundled style asks for Cascadia Code in its theme.json, so use it
    # and fall back to the site's own stack if the webfont has not arrived.
    face = "'Cascadia Code Variable', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace"
    bg_opacity = style['theme']['backgroundImageOpacity']
    # The artwork each style pairs itself with: the animated GIF (or PNG) it
    # ships -- a still frame is not what the style is.
    bg_image = f"url(../assets/themes/{backdrop_file(name)})"
    # A wash in the theme's own colours over the background image, so switching
    # style changes the whole page rather than only the text on top of it.
    accent = readable(blue, bg, 3.0)
    # Light: the style's own backgroundImageOpacity already dims the artwork,
    # and the artwork is chosen to match the palette. This only has to settle
    # the image behind the text, not hide it.
    tint = (f'linear-gradient(155deg, {rgba(bg, 0.28)} 0%, '
            f'{rgba(mix(bg, accent, 0.3), 0.34)} 55%, {rgba(bg, 0.5)} 100%)')

    menu = menu_colors(scheme)
    return {
        '--nvim-font': face,
        '--nvim-font-weight': weight,
        '--nvim-bg-image': bg_image,
        '--nvim-bg-image-opacity': f'{bg_opacity}',
        '--nvim-bg-tint': tint,
        '--nvim-bg': hexs(bg),
        '--nvim-bg-transparent': rgba(bg, 0.75),
        '--nvim-bg-sidebar': rgba(darker, 0.75),
        '--nvim-bg-titlebar': rgba(darker, 0.8),
        '--nvim-bg-overlay': rgba(darker, 0.88),
        '--nvim-bg-overlay-deep': rgba(darker, 0.95),
        '--nvim-bg-commandline': rgba(lighter, 0.85),
        '--nvim-bg-statusbar': rgba(mix(fg, bg, 0.18), 0.95),
        '--nvim-bg-telescope': rgba(bg, 0.96),
        '--nvim-bg-hover': rgba(fg, 0.06),
        '--nvim-bg-active': rgba(fg, 0.1),
        '--nvim-bg-cursor-line': rgba(fg, 0.05),
        '--nvim-bg-selected': rgba(readable(blue, bg, 3.0), 0.15),
        '--nvim-bg-selected-hover': rgba(readable(blue, bg, 3.0), 0.2),
        '--nvim-fg': hexs(fg),
        '--nvim-fg-dim': rgba(fg, 0.5),
        '--nvim-fg-dimmer': rgba(fg, 0.35),
        '--nvim-fg-dimmest': rgba(fg, 0.2),
        '--nvim-fg-faint': rgba(fg, 0.15),
        '--nvim-fg-ghost': rgba(fg, 0.06),
        '--nvim-fg-current': rgba(fg, 0.85),
        '--nvim-fg-bright': hexs(readable(S['brightWhite'], bg, 7.0)),
        '--nvim-fg-muted': hexs(mix(fg, bg, 0.3)),
        '--nvim-fg-subtle': rgba(fg, 0.45),
        '--nvim-fg-statusbar': hexs(bg),
        '--nvim-border': rgba(fg, 0.06),
        '--nvim-border-strong': rgba(fg, 0.1),
        '--nvim-border-stronger': rgba(fg, 0.18),
        '--nvim-keyword': syn('brightPurple'),
        '--nvim-string': syn('brightGreen'),
        '--nvim-function': syn('brightYellow'),
        '--nvim-type': syn('brightBlue'),
        # Comments carry the CV's asides, so they are body text: AA on the
        # background, not the whisper the terminal palettes use them for.
        '--nvim-comment': hexs(readable(S['brightBlack'], bg, 4.5)),
        '--nvim-tag': syn('brightRed'),
        '--nvim-heading': syn('brightBlue', 4.5),
        '--nvim-heading-marker': syn('blue', 3.0),
        '--nvim-link': syn('blue', 3.5),
        '--nvim-link-hover': syn('brightBlue', 4.5),
        '--nvim-bold': hexs(readable(S['brightWhite'], bg, 7.0)),
        '--nvim-italic': hexs(mix(fg, bg, 0.15)),
        '--nvim-netrw-comment': syn('yellow', 3.0),
        '--nvim-netrw-dir': syn('brightCyan'),
        '--nvim-tilde': hexs(mix(bg, readable(blue, bg, 3.0), 0.35)),
        '--nvim-cursor-bg': rgba(fg, 0.7),
        '--nvim-dot-red': syn('red', 2.5),
        '--nvim-dot-yellow': syn('yellow', 2.5),
        '--nvim-dot-green': syn('green', 2.5),
        '--nvim-mode-normal': syn('brightBlue', 4.0),
        '--nvim-mode-insert': syn('brightGreen', 4.0),
        '--nvim-error': syn('brightRed', 4.0),
        '--nvim-lazy-title': syn('brightPurple', 4.0),
        '--nvim-lazy-loading': syn('brightYellow', 4.0),
        '--nvim-submit-hover': syn('brightCyan', 4.5),
        '--tstyles-yellow': menu['yellow'],
        '--tstyles-gray': menu['gray'],
        '--tstyles-cyan': menu['cyan'],
        '--tstyles-green': menu['green'],
        '--tstyles-hint': scheme_hint_color(scheme),
        '--tstyles-cursor': hexs(rgb(scheme['cursorColor'])),
    }

# ---- prompt.sh -----------------------------------------------------------

_ASSIGN = re.compile(
    r"(\w+)=\$\((?:(ts_raw|ts_c|ts_cs) '(\d+);(\d+);(\d+)'|ts_rawx|ts_x|ts_xs)\)")
_PLACEHOLDER = re.compile(r'\{(CWD|LEAF|USER|HOST|GITBRANCH|NL)\}|\n')
_PLACEHOLDER_TEXT = {'CWD': '~', 'LEAF': '~', 'USER': 'felipe', 'HOST': 'portfolio'}

def _assignments(line, colors, name):
    """Read `NAME=$(ts_raw 'R;G;B') NAME=$(ts_x) ... # comment` into `colors`."""
    pos = 0
    while True:
        m = _ASSIGN.match(line, pos)
        if not m:
            raise ValueError(f"{name}: unsupported prompt.sh line: {line!r}")
        colors[m.group(1)] = hexs(tuple(int(m.group(i)) for i in (3, 4, 5))) if m.group(2) else None
        pos = m.end()
        rest = line[pos:]
        if not rest.strip() or rest.lstrip().startswith('#'):
            return
        if not rest[0].isspace():
            raise ValueError(f"{name}: unsupported prompt.sh line: {line!r}")
        pos += len(rest) - len(rest.lstrip())

def _segments(string, colors, name):
    """Split a quoted prompt.sh string into [text, color] segments."""
    segs, buf, color, i = [], [], None, 0
    def flush():
        if buf:
            segs.append([''.join(buf), color])
            buf.clear()
    while i < len(string):
        ch = string[i]
        if ch == '\\' and string[i + 1:i + 2] in ('$', '"', '\\'):
            buf.append(string[i + 1])
            i += 2
        elif ch == '$':
            m = re.match(r'\$\{(\w+)\}', string[i:])
            if not m or m.group(1) not in colors:
                raise ValueError(f"{name}: unsupported '$' in prompt string: {string[i:i + 20]!r}")
            flush()
            color = colors[m.group(1)]
            i += m.end()
        elif ch in '`\\':
            raise ValueError(f"{name}: unsupported {ch!r} in prompt string: {string!r}")
        else:
            buf.append(ch)
            i += 1
    flush()
    return segs

def parse_prompt_sh(text, name):
    """A style's prompt.sh -> {'title', 'banner', 'prompt', 'git_color'}.

    Only the shapes the bundled styles use are understood; anything else is an
    error rather than a guess.
    """
    colors, title, banner, prompt = {}, '', [], []
    lines = text.split('\n')
    i = 0
    while i < len(lines):
        line = lines[i]
        i += 1
        stripped = line.strip()
        if not stripped or stripped.startswith('#'):
            continue
        m = re.fullmatch(r"ts_title '(.*)'", stripped)
        if m:
            title = m.group(1)
            continue
        m = re.fullmatch(r"printf '%s\\n' \"(.*)\"", stripped)
        if m:
            banner.append([s for s in _segments(m.group(1), colors, name) if s[0]])
            continue
        opening = 'ts_prompt_apply "$(ts_prompt_expand "'
        if stripped.startswith(opening):
            body = stripped[len(opening):]
            while not body.endswith('")"'):
                if i >= len(lines):
                    raise ValueError(f"{name}: unterminated ts_prompt_apply")
                body += '\n' + lines[i]
                i += 1
                body = body.rstrip()
            prompt = [s for s in _segments(body[:-3], colors, name) if s[0]]
            continue
        _assignments(stripped, colors, name)
    return {'title': title, 'banner': banner, 'prompt': prompt,
            'git_color': colors.get('_ts_git_open')}

def expand_prompt(prompt, git_color):
    """Placeholders filled in, split into lines of merged [text, color] segments."""
    lines, cur = [], []
    def add(text, color):
        if not text:
            return
        if cur and cur[-1][1] == color:
            cur[-1][0] += text
        else:
            cur.append([text, color])
    for text, color in prompt:
        pos = 0
        for m in _PLACEHOLDER.finditer(text):
            add(text[pos:m.start()], color)
            pos = m.end()
            key = m.group(1)
            if key in (None, 'NL'):
                lines.append(cur[:])
                cur.clear()
            elif key == 'GITBRANCH':
                add(' ', None)
                add('(main)', git_color)
            else:
                add(_PLACEHOLDER_TEXT[key], color)
        add(text[pos:], color)
    lines.append(cur)
    return lines

POSITIONS = {None: 'center center', 'center': 'center center', 'top': 'center top',
             'bottom': 'center bottom', 'left': 'left center', 'right': 'right center',
             'topLeft': 'left top', 'topRight': 'right top',
             'bottomLeft': 'left bottom', 'bottomRight': 'right bottom'}

def backdrop_position(alignment):
    if alignment not in POSITIONS:
        raise ValueError(f'unknown backgroundImageAlignment: {alignment!r}')
    return POSITIONS[alignment]

def js_str(text):
    return "'" + text.replace('\\', '\\\\').replace("'", "\\'") + "'"

def camel(name):
    first, *rest = name.split('-')
    return first + ''.join(p.capitalize() for p in rest)

def main():
    DATA = json.load(open(os.path.join(HERE, 'tstyles-palettes.json')))
    src = f"{DATA['source']['repo']} at {DATA['source']['commit']}"
    css = [
        f'/* Generated by scripts/generate-tstyles-themes.py from {src} -- do not edit by hand.',
        ' *',
        ' * The colour schemes that ship with TerminalStyles, mapped onto the',
        " * editor's variables so `:tstyles` can preview them the way the real picker does.",
        ' */',
        '',
    ]
    imports, entries = [], []
    for style in DATA['styles']:
        name, theme = style['name'], style['theme']
        vars_ = build(style)
        css.append(f'[data-theme="{name}"] {{')
        for k, v in vars_.items():
            css.append(f'  {k}: {v};')
        css.append('}')
        css.append('')
        parsed = parse_prompt_sh(style['promptSh'], name)
        banner = parsed['banner']
        prompt = expand_prompt(parsed['prompt'], parsed['git_color'])
        ident = camel(name) + 'Backdrop'
        imports.append(f"import {ident} from '../../assets/themes/{backdrop_file(name)}';")
        sw = ', '.join(js_str(c) for c in scheme_swatch(style['scheme']))
        entries.append(
            f"  {{ id: {js_str(name)}, description: {js_str(style['description'])}, "
            f"quote: {js_str(style['quote'])}, title: {js_str(theme['tabTitle'])}, "
            f"cursor: {js_str(theme['cursorShape'])}, retro: {json.dumps(theme['retro'])}, "
            f"backdrop: {ident}, backdropOpacity: {theme['backgroundImageOpacity']}, "
            f"backdropPosition: {js_str(backdrop_position(theme['backgroundImageAlignment']))}, "
            f"swatch: [{sw}], banner: {json.dumps(banner)}, prompt: {json.dumps(prompt)} }},")

    open(os.path.join(ROOT, 'src/components/tstyles-themes.css'), 'w').write('\n'.join(css))

    js = [f'// Generated by scripts/generate-tstyles-themes.py from {src} -- do not edit by hand.']
    js += imports
    js += [f"export const TSTYLES_SOURCE = {js_str(DATA['source']['commit'])};",
           'export const TSTYLES_THEMES = [']
    js += entries
    js += ['];', '']
    open(os.path.join(ROOT, 'src/components/terminal/tstylesThemes.js'), 'w').write('\n'.join(js))
    print(f'wrote {len(entries)} themes')

if __name__ == '__main__':
    main()
