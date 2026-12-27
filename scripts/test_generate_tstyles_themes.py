import importlib.util, os, unittest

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

if __name__ == '__main__':
    unittest.main()
