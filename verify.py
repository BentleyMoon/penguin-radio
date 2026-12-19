"""Build and exercise a clean source copy. Leave the working files untouched."""
import argparse
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parent
GENERATED = ['Penguin-Radio-Sandbox.html', 'index.html', 'agents/pip_hosted.py',
             'agents/dot_hosted.py', 'agents/miso_hosted.py']
# Only these files enter the development archive. Keep private notes, addresses,
# user receipts, environments and history out of it.
SOURCE = [
    '.gitattributes', '.gitignore', 'LICENSE', 'README.md', 'Rehearse.cmd', 'WRITEUP.md',
    'addresses.example.json', 'broadcasts.json', 'build.py', 'bridge.py', 'verify.py',
    'requirements.txt', 'fixtures.json', 'check-reference.cjs',
    'agents/__init__.py', 'agents/chat.tpl', 'agents/frequency.py', 'agents/handlers.py',
    'assets/fi.svg', 'assets/review.webp', 'assets/studio.webp',
    'docs/CAST.md', 'docs/AGENTS-SETUP.md', 'docs/ON-AIR.md',
    'src/crew.css', 'src/crew.json', 'src/desk.js', 'src/interface.html',
    'src/radio.js', 'src/station.js', 'src/checks.js',
    'tests/agent_checks.py', 'tests/package_checks.py',
    'tests/transport_checks.py', 'tests/browser.cjs',
]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--zip', type=Path, help='write a fresh source ZIP at this new path')
    args = parser.parse_args()
    with tempfile.TemporaryDirectory(prefix='penguin-radio-') as tmp:
        project = Path(tmp) / 'Penguin-Radio'
        for name in SOURCE:
            target = project / name
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(ROOT / name, target)
        commands = [[sys.executable, '-B', 'build.py', '--portable'],
                    ['node', 'check-reference.cjs'],
                    [sys.executable, '-B', 'tests/agent_checks.py'],
                    [sys.executable, '-B', 'tests/package_checks.py']]
        for cmd in commands:
            subprocess.run(cmd, cwd=project, check=True)
        for name in GENERATED:
            if (ROOT / name).read_bytes() != (project / name).read_bytes():
                raise SystemExit(f'{name} is stale. Run python build.py.')
        print(f'Clean build matches all {len(GENERATED)} generated files.')
        if args.zip:
            with zipfile.ZipFile(args.zip, 'x', zipfile.ZIP_DEFLATED) as archive:
                for name in SOURCE + GENERATED:
                    archive.write(project / name, 'Penguin-Radio/' + name)
            print(f'Wrote {args.zip}')


if __name__ == '__main__':
    main()
