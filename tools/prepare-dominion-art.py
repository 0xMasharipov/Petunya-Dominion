"""Derive runtime sprites from the approved Dominion masters. Originals remain in new_assets."""
from pathlib import Path
from collections import deque
from PIL import Image, ImageDraw
import json, hashlib, sys
root=Path(__file__).resolve().parents[1]
out=root/'apps/web/public/assets/dominion';out.mkdir(parents=True,exist_ok=True)
registry=[]
def save(name,im,source,insets=None):
 if 'ui_elements' in source:
  im=im.convert('RGBA');pixels=im.load()
  for y in range(im.height):
   for x in range(im.width):
    r,g,b,a=pixels[x,y]
    if (r>165 and r>g*1.8 and r>b*1.8) or (r>205 and g>190 and b<60):pixels[x,y]=(0,0,0,0)
 im.save(out/(name+'.png'),optimize=True)
 registry.append(dict(id=name,path='/assets/dominion/'+name+'.png',canvas=list(im.size),format='png',runtime=list(im.size),usage=name,alpha=True,anchor='center',nineSlice=insets,states=['default','hover','focus','pressed','selected','disabled','loading','locked'],version=1,source=source,sha256=hashlib.sha256((out/(name+'.png')).read_bytes()).hexdigest()))
def cutout(path):
 im=Image.open(path).convert('RGBA');w,h=im.size;p=im.load();seen=set();q=deque()
 def bg(x,y):
  r,g,b,a=p[x,y];return min(r,g,b)>205 and max(r,g,b)-min(r,g,b)<30
 for x in range(w):
  for y in (0,h-1):
   if bg(x,y):q.append((x,y));seen.add((x,y))
 for y in range(h):
  for x in (0,w-1):
   if bg(x,y):q.append((x,y));seen.add((x,y))
 while q:
  x,y=q.popleft();p[x,y]=(0,0,0,0)
  for a,b in ((x-1,y),(x+1,y),(x,y-1),(x,y+1)):
   if 0<=a<w and 0<=b<h and (a,b) not in seen and bg(a,b):seen.add((a,b));q.append((a,b))
 # The wordmark contains enclosed counters. Remove neutral-white interiors too,
 # while retaining coloured ivory/gold highlights.
 for y in range(h):
  for x in range(w):
   r,g,b,a=p[x,y]
   if a and min(r,g,b)>240 and max(r,g,b)-min(r,g,b)<9:p[x,y]=(0,0,0,0)
 bbox=im.getbbox();return im.crop(bbox)
for name,source in [('wordmark','Petunya Dominion Gold Emblem(1).png'),('seal','petunya_dominion_seal.png'),('heraldic','Petunya Dominion Heraldic Emblem.png')]:
 path=root/'new_assets/logo_and_seal'/source;im=cutout(path);im.thumbnail((1200,500),Image.Resampling.LANCZOS);save(name,im,'new_assets/logo_and_seal/'+source)
source='new_assets/ui_elements/ChatGPT Image Nov 29, 2026, 11_54_57 AM-1.png'
im=Image.open(root/source).convert('RGBA')
# Coordinates are in a 1000x750 inspection preview, scaled back to master pixels.
def sprite(box):
 crop=im.crop(tuple(round(v*1.448) for v in box));p=crop.load()
 for y in range(crop.height):
  for x in range(crop.width):
   r,g,b,a=p[x,y]
   if r>165 and r>g*1.8 and r>b*1.8:p[x,y]=(0,0,0,0)
 return crop
for name,box in [('button-primary',(20,8,560,179)),('button-secondary',(580,45,970,132)),('button-hover',(580,140,970,233)),('button-disabled',(20,494,560,626))]:
 crop=sprite(box);save(name,crop,source,[40,95,40,95])
# Reusable separate surface and frame: preserve corners through CSS nine-slice.
frame=sprite((580,45,970,132));draw=ImageDraw.Draw(frame);draw.rectangle((82,34,frame.width-83,frame.height-34),fill=(0,0,0,0));save('button-frame',frame,source,[40,95,40,95])
surface=im.crop((970,105,1280,150));save('navy-surface',surface,source)
source2='new_assets/ui_elements/ChatGPT Image Nov 29, 2026, 11_54_57 AM-2.png';atlas=Image.open(root/source2)
# Gold divider and reusable panel, from the separate components master.
save('divider',atlas.crop(tuple(round(v*1.448) for v in (247,513,754,583))),source2)
save('panel-frame',atlas.crop(tuple(round(v*1.448) for v in (318,290,496,487))),source2,[60,46,46,46])
# Generate responsive environment files only when a generated master is supplied.
master=Path(sys.argv[1]) if len(sys.argv)>1 else root/'docs/art-source/dominion-harbor-master.png'
if master.exists():
 bg=Image.open(master).convert('RGB')
 for width in (1280,1920):
  copy=bg.copy();copy.thumbnail((width,width*9//16),Image.Resampling.LANCZOS);copy.save(out/f'harbor-{width}.webp','WEBP',quality=90,method=6)
  registry.append(dict(id=f'harbor-{width}',path=f'/assets/dominion/harbor-{width}.webp',canvas=list(copy.size),format='webp',runtime=list(copy.size),usage='Cinematic menu environment',sha256=hashlib.sha256((out/f'harbor-{width}.webp').read_bytes()).hexdigest(),alpha=False,anchor='center',version=1,source='Built-in imagegen; clean environment derived from new_assets/new_menu_look_reference/Petunya 1801_ Harbor of Progress.png'))
(out/'manifest.json').write_text(json.dumps(registry,indent=2)+'\n')
print('Prepared',len(registry),'Dominion assets')
