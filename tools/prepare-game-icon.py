"""Export the supplied Petunya seal as browser and Windows icons."""
from pathlib import Path
from PIL import Image, ImageOps
import base64
import argparse
import hashlib
import json
import shutil

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('source', nargs='?', type=Path, default=Path('apps/web/public/assets/dominion/seal.png'), help='Approved seal PNG')
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
out = root / 'apps/web/public/assets/brand/v4'
out.mkdir(parents=True, exist_ok=True)
master = root / '.local-authoring/branding-mill-flags-v4/seal-master.png'
master.parent.mkdir(parents=True, exist_ok=True)
source = args.source.resolve()
if source != master:
    shutil.copy2(source, master)
image = Image.open(master).convert('RGBA')
def square(size):
    seal = ImageOps.contain(image, (size, size), Image.Resampling.LANCZOS)
    canvas = Image.new('RGBA', (size, size))
    canvas.alpha_composite(seal, ((size-seal.width)//2, (size-seal.height)//2))
    return canvas
exports = [(f'icon-{size}.png', size) for size in [1024, 512, 256, 192]]
exports += [('apple-touch-icon.png', 180), ('favicon-32.png', 32), ('favicon-16.png', 16)]
assets = []
for name, size in exports:
    target = out / name
    square(size).save(target, optimize=True)
    assets.append(dict(id='petunya-brand-v4-' + target.stem,
                       path=target.relative_to(root).as_posix(), type='application-icon',
                       tool='built-in image_gen.imagegen', dimensions=[size, size],
                       sha256=hashlib.sha256(target.read_bytes()).hexdigest(), revision=4,
                       provenance='User-approved original circular petunia seal, including ribbons; centered and mechanically resized with original transparency.'))
ico = root / 'apps/web/public/favicon.ico'
square(256).save(ico, format='ICO', sizes=[(s, s) for s in [16, 32, 48, 64, 128, 256]])
svg = root / 'apps/web/public/favicon.svg'
embedded = base64.b64encode((out/'icon-256.png').read_bytes()).decode('ascii')
svg.write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><title>Petunya Dominion seal</title><image width="256" height="256" href="data:image/png;base64,' + embedded + '"/></svg>\n')
inventory_path = root / 'docs/assets.json'
inventory = json.loads(inventory_path.read_text())
inventory['assets'] = [a for a in inventory['assets'] if not a['id'].startswith('petunya-brand-v4-')] + assets
inventory_path.write_text(json.dumps(inventory, indent=2) + '\n')
manifest = dict(version=4, provider='User-approved existing seal',
                sourceSha256=hashlib.sha256(master.read_bytes()).hexdigest(),
                assets=[dict(path='/' + a['path'].removeprefix('apps/web/public/'),
                             dimensions=a['dimensions'], sha256=a['sha256']) for a in assets],
                svgIcon=dict(path='/favicon.svg', content='Self-contained SVG embedding the approved seal PNG to preserve its painted details', sha256=hashlib.sha256(svg.read_bytes()).hexdigest()),
                windowsIcon=dict(path='/favicon.ico', sizes=[16, 32, 48, 64, 128, 256],
                                 sha256=hashlib.sha256(ico.read_bytes()).hexdigest()))
(out / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')
print(json.dumps(dict(exports=len(assets), master=str(master), windowsIcon=str(ico))))
