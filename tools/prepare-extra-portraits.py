# SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
# SPDX-FileCopyrightText: 2026 0xMasharipov
"""Update construction portraits from local, verified supplied-model renders."""
from pathlib import Path
from PIL import Image
import json,hashlib,sys
public=Path('apps/web/public');folder=public/'assets/dominion-extras/v1';manifest=json.loads((folder/'manifest.json').read_text());catalog=public/'assets/campaign-polish/v1/manifest.json';records=json.loads(catalog.read_text())
choices={'well':'timber-stone-well','warehouse':'storage-shack','brick_kiln':'brick-factory','marketplace':'merchant-stall','bazaar_square':'bazaar-square','trading_harbor':'working-harbor-1'}
selected=next((a.split('=',1)[1].split(',') for a in sys.argv[1:] if a.startswith('--only=')),None)
if selected:
 assert set(selected)<=set(choices),'Unknown portrait selection'
 choices={kind:model for kind,model in choices.items() if kind in selected}
ids={kind+'-portrait' for kind in choices};manifest['images']=[i for i in manifest.get('images',[]) if i['id'] not in ids]
for kind,model in choices.items():
 im=Image.open(Path('artifacts/world-proportions')/(model+'.png')).convert('RGBA');bounds=im.getbbox();im=im.crop(bounds) if bounds else im;im.thumbnail((360,360),Image.Resampling.LANCZOS);canvas=Image.new('RGBA',(384,384));canvas.alpha_composite(im,((384-im.width)//2,(384-im.height)//2))
 asset='/assets/campaign-polish/v1/construction/'+kind+'.webp';dest=public/asset.lstrip('/');canvas.save(dest,'WEBP',quality=90,method=6);data=dest.read_bytes();sha=hashlib.sha256(data).hexdigest()
 record=dict(id=kind,kind='building',path=asset,canvas=[384,384],sha256=sha,source='Local render of supplied model '+model+'; fingerprints in /assets/dominion-extras/v1/manifest.json')
 next(row for row in records if row['id']==kind).update(record);manifest['images'].append(dict(id=kind+'-portrait',path=asset,sha256=sha,bytes=len(data),dimensions=[384,384],alpha=True,sourceModel=model,newGeneration=False))
 if kind=='bazaar_square':
  original=public/'assets/dominion-models/v2/manifest.json';dominion=json.loads(original.read_text());old=next(row for row in dominion['images'] if row['id']=='bazaar-square-portrait');(public/old['path'].lstrip('/')).write_bytes(data);old['sha256']=sha;old['source']='Local render of the combined supplied market square, five stalls and supplied cobblestone paving; current square verification in /assets/dominion-extras/v1/manifest.json'
  for report in dominion.get('rendererVerification',{}).get('reports',[]):
   if report['id']=='bazaar-square':report.update(next(r for r in manifest['rendererVerification']['reports'] if r['id']=='bazaar-square' and r['quality']==report['quality']))
  original.write_text(json.dumps(dominion,indent=2)+'\n')
catalog.write_text(json.dumps(records,indent=2)+'\n');(folder/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n');print(json.dumps(dict(portraits=list(choices))))

# Upgrade cards show their own locally rendered harbor stage.
if selected and 'trading_harbor' not in selected: sys.exit(0)
registry=public/'../src/campaign/assets/dominion-models.json';data=json.loads(registry.read_text());paths=[]
for level in (1,2,3):
 im=Image.open(Path('artifacts/world-proportions')/f'working-harbor-{level}.png').convert('RGBA');bounds=im.getbbox();im=im.crop(bounds) if bounds else im;im.thumbnail((360,360),Image.Resampling.LANCZOS);canvas=Image.new('RGBA',(384,384));canvas.alpha_composite(im,((384-im.width)//2,(384-im.height)//2))
 asset=f'/assets/dominion-extras/v1/harbor-level-{level}.webp';dest=public/asset.lstrip('/');canvas.save(dest,'WEBP',quality=90,method=6);paths.append(asset);raw=dest.read_bytes();key=f'harbor-level-{level}-portrait'
 manifest['images']=[i for i in manifest['images'] if i['id']!=key];manifest['images'].append(dict(id=key,path=asset,sha256=hashlib.sha256(raw).hexdigest(),bytes=len(raw),dimensions=[384,384],alpha=True,sourceModel=f'working-harbor-{level}',newGeneration=False))
data['portraits']['trading_harbor']=paths;registry.write_text(json.dumps(data,indent=2)+'\n');(folder/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
