#!/usr/bin/env python3
"""Copy each TerminalStyles style's source data into scripts/tstyles-palettes.json.

Reads the styles straight from a commit of the TerminalStyles git repo
(never touches its working tree).

    python3 scripts/import-tstyles.py --repo ~/TerminalStyles --commit 81dc10d
"""
import argparse
import json
import os
import subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'tstyles-palettes.json')
SOURCE_REPO = 'github.com/fcreme/TerminalStyles'


def git_show(repo, commit, path):
    return subprocess.run(['git', '-C', repo, 'show', f'{commit}:{path}'],
                          check=True, capture_output=True, text=True).stdout


def list_styles(repo, commit):
    out = subprocess.run(['git', '-C', repo, 'ls-tree', '--name-only', commit, 'styles/'],
                         check=True, capture_output=True, text=True).stdout
    return sorted(line[len('styles/'):] for line in out.splitlines() if line.strip())


def read_style(repo, commit, name):
    def show(filename):
        return git_show(repo, commit, f'styles/{name}/{filename}')

    meta = json.loads(show('meta.json'))
    scheme = json.loads(show('scheme.json'))
    theme = json.loads(show('theme.json'))
    scheme.pop('name', None)
    return {
        'name': name,
        'description': meta['description'],
        'quote': meta.get('quote', ''),
        'scheme': scheme,
        'theme': {
            'weight': theme.get('font', {}).get('weight', 'normal'),
            'cursorShape': theme['cursorShape'],
            'retro': theme.get('experimental.retroTerminalEffect', False),
            'tabTitle': theme['tabTitle'],
            'backgroundImageOpacity': theme['backgroundImageOpacity'],
            'backgroundImageAlignment': theme.get('backgroundImageAlignment'),
        },
        'promptSh': show('prompt.sh'),
    }


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument('--repo', required=True)
    ap.add_argument('--commit', required=True)
    args = ap.parse_args(argv)
    repo = os.path.expanduser(args.repo)
    styles = [read_style(repo, args.commit, n) for n in list_styles(repo, args.commit)]
    data = {'source': {'repo': SOURCE_REPO, 'commit': args.commit}, 'styles': styles}
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
        f.write('\n')
    print(f'wrote {len(styles)} styles to scripts/tstyles-palettes.json')


if __name__ == '__main__':
    main()
