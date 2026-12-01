"""Export generated Windows installer artwork; does not build or install the game."""
from pathlib import Path
from PIL import Image, ImageOps
import argparse
import hashlib
import json
import shutil
import struct
import zipfile

root = Path(__file__).resolve().parents[1]
sources = root / 'docs/art-source/windows-installer/v1'
out = root / 'packaging/windows/assets'
parser = argparse.ArgumentParser(description=__doc__)
for name in ['sidebar', 'hero', 'header']:
    parser.add_argument('--' + name, type=Path, help='Generated master PNG to preserve')
parser.add_argument('--archive', action='store_true', help='Create the shareable artwork ZIP in artifacts/windows-installer')
args = parser.parse_args()
sources.mkdir(parents=True, exist_ok=True)
out.mkdir(parents=True, exist_ok=True)
masters = {}
for name in ['sidebar', 'hero', 'header']:
    target = sources / (name + '.png')
    supplied = getattr(args, name)
    if supplied and supplied.resolve() != target:
        shutil.copy2(supplied, target)
    masters[name] = Image.open(target).convert('RGB')

assets = []
def record(target, source, usage):
    image = Image.open(target)
    entry = dict(path=target.relative_to(root).as_posix(), format=image.format.lower(),
                 dimensions=list(image.size), bytes=target.stat().st_size,
                 sha256=hashlib.sha256(target.read_bytes()).hexdigest(), source=source,
                 usage=usage)
    if image.format == 'BMP':
        entry['bitsPerPixel'] = struct.unpack_from('<H', target.read_bytes(), 28)[0]
        if entry['bitsPerPixel'] != 24:
            raise ValueError('Installer bitmaps must be 24-bit RGB')
    if image.format == 'ICO':
        entry['sizes'] = [list(size) for size in sorted(image.ico.sizes())]
    assets.append(entry)

def export(name, master, size, usage, centering=(.5, .5)):
    target = out / name
    image = ImageOps.fit(masters[master], size, method=Image.Resampling.LANCZOS, centering=centering)
    image.save(target, **({'optimize': True} if target.suffix == '.png' else {}))
    record(target, (sources / (master + '.png')).relative_to(root).as_posix(), usage)

for scale in [1, 2, 3]:
    suffix = '' if scale == 1 else '@' + str(scale) + 'x'
    export('installerSidebar' + suffix + '.bmp', 'sidebar', (164*scale, 314*scale), 'NSIS welcome and finish sidebar')
    export('installerHeader' + suffix + '.bmp', 'header', (150*scale, 57*scale), 'NSIS header', (.5, 0))
export('uninstallerSidebar.bmp', 'sidebar', (164, 314), 'NSIS uninstall welcome and finish sidebar')
export('sidebar.png', 'sidebar', (492, 942), 'Preview and custom-installer sidebar')
export('header.png', 'header', (600, 228), 'Preview and custom-installer header', (.5, 0))
export('background.png', 'hero', (1920, 1080), 'Cinematic installer background')
export('splash.png', 'hero', (960, 540), 'Bootstrap or launcher splash background')

reused = {
    'icon.png': 'apps/web/public/assets/brand/v4/icon-512.png',
    'icon.ico': 'apps/web/public/favicon.ico',
    'installerIcon.ico': 'apps/web/public/favicon.ico',
    'uninstallerIcon.ico': 'apps/web/public/favicon.ico',
    'wordmark.png': 'apps/web/public/assets/dominion/wordmark.png',
}
for name, source in reused.items():
    target = out / name
    shutil.copy2(root / source, target)
    record(target, source, 'Existing Petunya brand identity; reused without modification')

manifest = dict(version=1, provider='Built-in image generation',
                status='Artwork delivery; desktop installer executable is not built',
                masters=[dict(path=(sources/(name+'.png')).relative_to(root).as_posix(),
                              dimensions=list(image.size),
                              sha256=hashlib.sha256((sources/(name+'.png')).read_bytes()).hexdigest())
                         for name, image in masters.items()],
                assets=assets,
                specifications=['https://www.electron.build/docs/nsis/',
                                'https://www.electron.build/v26/docs/features/icons-and-images/'])
(out / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')
if args.archive:
    archive = root / 'artifacts/windows-installer/Petunya-Dominion-Windows-Installer-Art.zip'
    archive.parent.mkdir(parents=True, exist_ok=True)
    prefix = Path('Petunya-Dominion-Windows-Installer-Art')
    package = root / 'packaging/windows'
    with zipfile.ZipFile(archive, 'w', compression=zipfile.ZIP_DEFLATED) as bundle:
        for file in sorted(package.rglob('*')):
            if file.is_file():
                bundle.write(file, prefix / file.relative_to(package))
        for file in sorted(sources.glob('*.png')):
            bundle.write(file, prefix / 'masters' / file.name)
        overview = archive.parent / 'overview.png'
        if overview.exists():
            bundle.write(overview, prefix / 'preview/overview.png')
    print(json.dumps(dict(archive=str(archive), bytes=archive.stat().st_size)))
print(json.dumps(dict(assets=len(assets), generatedMasters=len(masters),
                     bytes=sum(asset['bytes'] for asset in assets), output=str(out))))
