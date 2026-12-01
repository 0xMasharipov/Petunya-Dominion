"""Prepare compact runtime illustrations from private generation records; no prompts are published."""
from pathlib import Path
from PIL import Image, ImageOps
import hashlib,json,shutil
root=Path(__file__).resolve().parents[1];author=root/'.local-authoring/campaign-polish';masters=author/'masters';masters.mkdir(parents=True,exist_ok=True)
out=root/'apps/web/public/assets/campaign-polish/v1';(out/'construction').mkdir(parents=True,exist_ok=True)
assets=[];portraits={}
previous={a['id']:a for a in json.loads((out/'manifest.json').read_text())} if (out/'manifest.json').exists() else {}
for record in sorted((author/'results').glob('*.json')):
 entry=json.loads(record.read_text());name,kind=entry['id'],entry['kind'];source=masters/(name+'.png')
 if not source.exists():shutil.copy2(entry['path'],source)
 if name in previous and (root/'apps/web/public'/previous[name]['path'].lstrip('/')).exists():
  asset=previous[name];assets.append(asset)
  if kind=='building':portraits[name]=asset['path']
  continue
 im=Image.open(source)
 if kind=='background':im=ImageOps.fit(im.convert('RGB'),(1280,720),method=Image.Resampling.LANCZOS)
 else:
  im=im.convert('RGBA');im=im.crop(im.getbbox())
  if kind=='ui':im.thumbnail((1200,240),Image.Resampling.LANCZOS)
  else:
   side=384 if kind=='building' else 192;im.thumbnail((side-16,side-16),Image.Resampling.LANCZOS);canvas=Image.new('RGBA',(side,side));canvas.alpha_composite(im,((side-im.width)//2,(side-im.height)//2));im=canvas
 target=(out/'construction' if kind=='building' else out)/(name+'.webp');im.save(target,'WEBP',quality=86,method=6)
 path='/assets/campaign-polish/v1/'+('construction/' if kind=='building' else '')+target.name
 if kind=='building':portraits[name]=path
 assets.append(dict(id=name,kind=kind,path=path,canvas=list(im.size),format='webp',alpha=im.mode=='RGBA',sha256=hashlib.sha256(target.read_bytes()).hexdigest(),source=entry.get('source','Original built-in image generation; authoring records remain private')))
(out/'manifest.json').write_text(json.dumps(assets,indent=2)+'\n');(root/'apps/web/src/campaign/assets/construction-art.json').write_text(json.dumps(portraits,indent=2)+'\n')
print('Prepared',len(assets),'runtime illustrations, including',len(portraits),'distinct construction portraits')
