import importlib.util, json, os, unittest

HERE = os.path.dirname(os.path.abspath(__file__))

def load(modname, filename):
    spec = importlib.util.spec_from_file_location(modname, os.path.join(HERE, filename))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod

imp = load('import_tstyles', 'import-tstyles.py')

class ImportTests(unittest.TestCase):
    REPO = os.path.expanduser('~/TerminalStyles')

    def setUp(self):
        if not os.path.isdir(self.REPO):
            self.skipTest('TerminalStyles checkout not found')

    def test_lists_the_twenty_styles_in_app_order(self):
        self.assertEqual(imp.list_styles(self.REPO, '81dc10d'), [
            'christmas', 'eva', 'ex-machina', 'forest', 'garden-rain', 'gitbash',
            'golden-forest', 'kitty', 'koholint', 'lain', 'marquee', 'neon-rain',
            'octopus', 'phosphor', 'rain', 'skyline', 'snowday', 'sober',
            'tombraider', 'umbrella'])

    def test_reads_eva(self):
        s = imp.read_style(self.REPO, '81dc10d', 'eva')
        self.assertEqual(s['name'], 'eva')
        self.assertEqual(s['quote'], 'Anta baka?')
        self.assertEqual(s['theme'], {
            'weight': 'semi-bold', 'cursorShape': 'filledBox', 'retro': False,
            'tabTitle': 'EVA // NERV', 'backgroundImageOpacity': 0.35,
            'backgroundImageAlignment': 'center'})
        self.assertEqual(s['scheme']['background'], '#0a0006')
        self.assertNotIn('name', s['scheme'])
        self.assertTrue(s['promptSh'].startswith('# EVA prompt'))

    def test_reads_kitty_retro_and_skyline_alignment(self):
        self.assertTrue(imp.read_style(self.REPO, '81dc10d', 'kitty')['theme']['retro'])
        self.assertEqual(imp.read_style(self.REPO, '81dc10d', 'skyline')['theme']['backgroundImageAlignment'], 'bottomRight')

gen = load('generate_tstyles_themes', 'generate-tstyles-themes.py')

EVA = r'''# EVA prompt -- zsh and bash.
_ts_R=$(ts_raw '255;61;90')        _ts_pR=$(ts_c '255;61;90')
_ts_W=$(ts_raw '255;232;232')      _ts_pW=$(ts_c '255;232;232')
_ts_X=$(ts_rawx)                   _ts_pX=$(ts_x)
_ts_Y=$(ts_raw '232;197;71')       _ts_pY=$(ts_c '232;197;71')

ts_title 'EVA // NERV'
printf '%s\n' ""
printf '%s\n' "${_ts_R}+---+${_ts_X}"
printf '%s\n' "${_ts_R}|  ${_ts_W}SYNC: ${_ts_Y}89%${_ts_W} ${_ts_R}|${_ts_X}"
ts_prompt_apply "$(ts_prompt_expand "${_ts_pR}[PILOT${_ts_pY} // EVA-02${_ts_pR}]${_ts_pX} ${_ts_pR}[LOC: ${_ts_pW}{CWD}${_ts_pR}]${_ts_pX}{NL}${_ts_pR}>${_ts_pX} ")"
'''

KOHOLINT = r'''_ts_kSky=$(ts_c '136;152;248')
_ts_kSea=$(ts_c '120;208;240')
_ts_kHat=$(ts_c '240;248;72')
_ts_kDim=$(ts_c '168;168;208')
_ts_kX=$(ts_x)
ts_title 'KOHOLINT'
ts_prompt_apply "$(ts_prompt_expand "${_ts_kDim}~~~~${_ts_kX} ${_ts_kSea}{LEAF}${_ts_kX}
${_ts_kSky}>${_ts_kX}${_ts_kHat}>${_ts_kX} ")"
'''

GITBASH = r'''_ts_pGreen=$(ts_c '0;128;0')
_ts_pYellow=$(ts_c '155;150;29')
_ts_pCyan=$(ts_c '0;119;119')
_ts_pGray=$(ts_c '56;56;56')
_ts_pX=$(ts_x)
_ts_git_open=$(ts_cs '187;0;187')   # same magenta, substitution-safe
_ts_git_close=$(ts_xs)
ts_title 'GITBASH // MINGW64'
ts_prompt_apply "$(ts_prompt_expand "${_ts_pGreen}{USER}@{HOST}${_ts_pX} ${_ts_pYellow}MINGW64${_ts_pX} ${_ts_pCyan}{CWD}${_ts_pX}{GITBRANCH}{NL}${_ts_pGray}\$${_ts_pX} ")"
'''

class PromptTests(unittest.TestCase):
    def test_eva_title_and_banner(self):
        p = gen.parse_prompt_sh(EVA, 'eva')
        self.assertEqual(p['title'], 'EVA // NERV')
        self.assertEqual(p['banner'], [
            [],
            [['+---+', '#ff3d5a']],
            [['|  ', '#ff3d5a'], ['SYNC: ', '#ffe8e8'], ['89%', '#e8c547'], [' ', '#ffe8e8'], ['|', '#ff3d5a']],
        ])

    def test_eva_prompt_lines(self):
        p = gen.parse_prompt_sh(EVA, 'eva')
        self.assertEqual(gen.expand_prompt(p['prompt'], p['git_color']), [
            [['[PILOT', '#ff3d5a'], [' // EVA-02', '#e8c547'], [']', '#ff3d5a'], [' ', None],
             ['[LOC: ', '#ff3d5a'], ['~', '#ffe8e8'], [']', '#ff3d5a']],
            [['>', '#ff3d5a'], [' ', None]],
        ])

    def test_koholint_newline_inside_the_string_and_leaf(self):
        p = gen.parse_prompt_sh(KOHOLINT, 'koholint')
        self.assertEqual(p['banner'], [])
        self.assertEqual(gen.expand_prompt(p['prompt'], p['git_color']), [
            [['~~~~', '#a8a8d0'], [' ', None], ['~', '#78d0f0']],
            [['>', '#8898f8'], ['>', '#f0f848'], [' ', None]],
        ])

    def test_gitbash_user_host_branch_and_escaped_dollar(self):
        p = gen.parse_prompt_sh(GITBASH, 'gitbash')
        self.assertEqual(p['git_color'], '#bb00bb')
        self.assertEqual(gen.expand_prompt(p['prompt'], p['git_color']), [
            [['felipe@portfolio', '#008000'], [' ', None], ['MINGW64', '#9b961d'], [' ', None],
             ['~', '#007777'], [' ', None], ['(main)', '#bb00bb']],
            [['$', '#383838'], [' ', None]],
        ])

    def test_unsupported_line_fails(self):
        with self.assertRaisesRegex(ValueError, 'bad: unsupported prompt.sh line'):
            gen.parse_prompt_sh('if [ -n "$X" ]; then\n', 'bad')

    def test_unknown_colour_variable_fails(self):
        with self.assertRaises(ValueError):
            gen.parse_prompt_sh("printf '%s\\n' \"${_ts_Q}x\"\n", 'bad')

EVA_SCHEME = {'background': '#0a0006', 'foreground': '#ffe8e8', 'cursorColor': '#ff3d5a',
              'brightRed': '#ff3d5a', 'brightCyan': '#d4ddf0', 'selectionBackground': '#4a0a14',
              'brightPurple': '#ff85b8', 'brightYellow': '#f4d87a', 'brightGreen': '#9ec99e',
              'brightBlue': '#a8c5e8', 'white': '#ffe8e8'}
GITBASH_SCHEME = {'background': '#ffffff', 'foreground': '#383838', 'white': '#bbbbbb',
                  'brightYellow': '#ad9000', 'brightCyan': '#00a3a3', 'brightGreen': '#11a52b'}

class ColourTests(unittest.TestCase):
    def test_readable_lifts_on_dark(self):
        out = gen.readable(gen.rgb('#4a1a20'), gen.rgb('#0a0006'), 4.5)
        self.assertGreaterEqual(gen.contrast(out, gen.rgb('#0a0006')), 4.5)
        self.assertTrue(all(o >= i for o, i in zip(out, gen.rgb('#4a1a20'))))

    def test_readable_darkens_on_light(self):
        self.assertEqual(gen.hexs(gen.readable(gen.rgb('#bbbbbb'), (255, 255, 255), 3.0)), '#919191')

    def test_swatch_skips_duplicates(self):
        self.assertEqual(gen.scheme_swatch(EVA_SCHEME),
                         ['#0a0006', '#ffe8e8', '#ff3d5a', '#d4ddf0', '#4a0a14'])

    def test_hint_color(self):
        self.assertEqual(gen.scheme_hint_color(EVA_SCHEME), '#918082')

    def test_hint_fallback(self):
        self.assertEqual(gen.scheme_hint_color({'background': '#000000'}), '#a0a0a0')

    def test_menu_colors_on_gitbash(self):
        self.assertEqual(gen.menu_colors(GITBASH_SCHEME),
                         {'yellow': '#ad9000', 'gray': '#919191', 'cyan': '#00a3a3', 'green': '#11a52b'})

class BuildTests(unittest.TestCase):
    def test_every_style_keeps_text_readable(self):
        with open(os.path.join(HERE, 'tstyles-palettes.json'), encoding='utf-8') as f:
            data = json.load(f)
        floors = {'--nvim-fg': 7.0, '--nvim-comment': 4.5, '--nvim-string': 4.0, '--nvim-keyword': 4.0,
                  '--nvim-function': 4.0, '--nvim-type': 4.0, '--tstyles-gray': 3.0,
                  '--tstyles-yellow': 3.0, '--tstyles-cyan': 3.0, '--tstyles-green': 3.0}
        for style in data['styles']:
            css = gen.build(style)
            bg = gen.rgb(css['--nvim-bg'])
            for var, floor in floors.items():
                with self.subTest(style=style['name'], var=var):
                    # hexs() rounds after readable() has checked the unrounded colour
                    self.assertGreaterEqual(gen.contrast(gen.rgb(css[var]), bg), floor * 0.98)

if __name__ == '__main__':
    unittest.main()
