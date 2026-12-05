# SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
# SPDX-FileCopyrightText: 2026 0xMasharipov
"""Optimize actual client PNG captures without changing scene content."""
import hashlib
import json
import sys
from pathlib import Path
from PIL import Image

source = Path(sys.argv[1] if len(sys.argv) > 1 else 'artifacts/cinematic-polish/final')
out = Path('apps/web/public/assets/website/captures-v4')
report = json.loads((source / 'verification.json').read_text())
if report['errors'] or report['missing']:
    raise ValueError('Only verified captures may be published')
out.mkdir(parents=True, exist_ok=True)
assets = []
for capture in report['captures']:
    name = capture['id']
    original = source / (name + '.png')
    source_hash = hashlib.sha256(original.read_bytes()).hexdigest()
    image = Image.open(original).convert('RGB')
    for width in [480, 960, 1920]:
        frame = image.resize((width, round(image.height * width / image.width)), Image.Resampling.LANCZOS)
        destination = out / f'{name}-{width}.webp'
        frame.save(destination, quality=89, method=6)
        data = destination.read_bytes()
        assets.append(dict(id=f'{name}-{width}', capture=name, path='/assets/website/captures-v4/'+destination.name,
                           width=frame.width, height=frame.height, bytes=len(data),
                           sha256=hashlib.sha256(data).hexdigest(), sourceSha256=source_hash))
manifest = dict(version=4, provider='Petunya Dominion development client / Three.js',
                kind='Actual in-engine screenshots; staged town and cinematic cameras',
                aiRetouched=False, source=report['source'], map=report['map'],
                viewport=report['viewport'], homes=report['homes'],
                captureTool='tools/capture-website-scenes.mjs', sceneTool='tools/website-scene.ts',
                captures=report['captures'], assets=assets)
(out / 'manifest.json').write_text(json.dumps(manifest, indent=2)+'\n')
print(f'Prepared {len(assets)} responsive images from {len(report["captures"])} verified captures')
