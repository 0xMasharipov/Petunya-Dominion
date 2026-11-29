"""Prepare runtime HUD/building art and tiling materials from local authoring masters.
Source records and original images remain in ignored .local-authoring/.
"""
from pathlib import Path
from PIL import Image
import hashlib,json,shutil
root=Path(__file__).resolve().parents[1]
author=root/'.local-authoring/hud-world-release'
masters=author/'masters';masters.mkdir(parents=True,exist_ok=True)
out=root/'apps/web/public/assets/realm/v1';out.mkdir(parents=True,exist_ok=True)
registry=[]
buildings={'lighthouse','granary','carpentry-workshop','charcoal-kiln','observatory','public-bathhouse','gold-mine','gem-mine'}
for name,file in json.loads((author/'sources.json').read_text()).items():
 source=masters/(name+'.png')
 if not source.exists():shutil.copy2(file,source)
 im=Image.open(source)
 if name.startswith('texture-'):
  im=im.convert('RGB').resize((512,512),Image.Resampling.LANCZOS);target=out/(name+'.webp');im.save(target,'WEBP',quality=90,method=6)
 else:
  im=im.convert('RGBA');bbox=im.getbbox();im=im.crop(bbox)
  if name=='command-frame':
   im.thumbnail((960,256),Image.Resampling.LANCZOS)
  else:
   side=384 if name in buildings else 512 if name=='minimap-frame' else 192
   im.thumbnail((side-12,side-12),Image.Resampling.LANCZOS);canvas=Image.new('RGBA',(side,side));canvas.alpha_composite(im,((side-im.width)//2,(side-im.height)//2));im=canvas
  target=out/(name+'.png');im.save(target,optimize=True)
 registry.append(dict(id=name,path='/assets/realm/v1/'+target.name,canvas=list(im.size),format=target.suffix[1:],alpha=im.mode=='RGBA',sha256=hashlib.sha256(target.read_bytes()).hexdigest(),source='Original built-in image generation; local authoring masters retained privately'))
 if name=='gems':
  small=im.resize((128,128),Image.Resampling.LANCZOS);g=root/'apps/web/public/assets/campaign/goods/gems.png';small.save(g,optimize=True)
  registry.append(dict(id='gems-commodity',path='/assets/campaign/goods/gems.png',canvas=[128,128],format='png',alpha=True,sha256=hashlib.sha256(g.read_bytes()).hexdigest(),source='Prepared from the original gemstone illustration'))
(out/'manifest.json').write_text(json.dumps(registry,indent=2)+'\n')
print('Prepared',len(registry),'runtime files; source records remain private')
