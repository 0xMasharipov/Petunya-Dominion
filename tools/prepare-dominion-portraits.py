# SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
# SPDX-FileCopyrightText: 2026 0xMasharipov
"""Prepare UI art from verified local renders of the supplied runtime models."""
from pathlib import Path
from PIL import Image
import json,hashlib
public=Path('apps/web/public');out=public/'assets/dominion-models/v2';artifacts=Path('artifacts/dominion-runtime');(out/'portraits').mkdir(exist_ok=True);(out/'textures').mkdir(exist_ok=True)
manifest=json.loads((out/'manifest.json').read_text());images=[]
for model in [*manifest['models'],{'id':'bazaar-square'}]:
 im=Image.open(artifacts/(model['id']+'.png')).convert('RGBA');bounds=im.getbbox();im=im.crop(bounds) if bounds else im;im.thumbnail((360,360),Image.Resampling.LANCZOS);canvas=Image.new('RGBA',(384,384));canvas.alpha_composite(im,((384-im.width)//2,(384-im.height)//2));asset='/assets/dominion-models/v2/portraits/'+model['id']+'.webp';canvas.save(public/asset.lstrip('/'),'WEBP',quality=90,method=6);data=(public/asset.lstrip('/')).read_bytes();images.append(dict(id=model['id']+'-portrait',path=asset,sha256=hashlib.sha256(data).hexdigest(),canvas=[384,384],alpha=True,source='Local render of supplied runtime model '+model['id']+'; model fingerprints in /assets/dominion-models/v2/manifest.json'))
Image.open(artifacts/'cobblestone-albedo.png').convert('RGB').save(out/'textures/cobblestone.webp','WEBP',quality=92,method=6);data=(out/'textures/cobblestone.webp').read_bytes();images.append(dict(id='cobblestone-albedo',path='/assets/dominion-models/v2/textures/cobblestone.webp',sha256=hashlib.sha256(data).hexdigest(),canvas=[1024,1024],source='Orthographic albedo render of the central cobblestones of supplied model #47.'))
manifest['images']=images;manifest['rendererVerification']=json.loads((artifacts/'verification.json').read_text());(out/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
rp=Path('apps/web/src/campaign/assets/dominion-models.json');registry=json.loads(rp.read_text());registry['portraits']={'residence':['/assets/dominion-models/v2/portraits/'+registry['residences'][str(level)][0]+'.webp' for level in [1,2,3]],'town_hall':['/assets/campaign-polish/v1/construction/town_hall.webp','/assets/dominion-models/v2/portraits/historic-town-hall.webp','/assets/dominion-models/v2/portraits/historic-town-hall.webp']};rp.write_text(json.dumps(registry,indent=2)+'\n')
choices={kind:levels.get('default',levels.get('1')) for kind,levels in registry['buildings'].items()};choices={k:v for k,v in choices.items() if v};choices.update(residence=registry['residences']['1'][0],bazaar_square='bazaar-square',cobblestone_road='cobblestone-street-with-sidewalks')
mp=public/'assets/campaign-polish/v1/manifest.json';art=json.loads(mp.read_text());cp=Path('apps/web/src/campaign/assets/construction-art.json');mapping=json.loads(cp.read_text())
for kind,asset in choices.items():
 data=(out/'portraits'/(asset+'.webp')).read_bytes();dest='/assets/campaign-polish/v1/construction/'+kind+'.webp';(public/dest.lstrip('/')).write_bytes(data);mapping[kind]=dest;record=dict(id=kind,kind='building',path=dest,canvas=[384,384],sha256=hashlib.sha256(data).hexdigest(),source='Rendered from supplied model '+asset+'; provenance in /assets/dominion-models/v2/manifest.json');old=next((row for row in art if row['id']==kind),None)
 if old:old.update(record)
 else:art.append(record)
mp.write_text(json.dumps(art,indent=2)+'\n');cp.write_text(json.dumps(mapping,indent=2,sort_keys=True)+'\n');print(json.dumps(dict(images=len(images),constructionAndUI=len(art))))
