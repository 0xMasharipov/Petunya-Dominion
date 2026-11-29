"""Prepare generated heraldic cutouts and compose the repository banner from preserved masters.
Requires Pillow. Run from any directory: python3 tools/prepare-heraldry-art.py.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps
import hashlib, json
root=Path(__file__).resolve().parents[1]
masters=root/'docs/art-source/heraldry'
out=root/'apps/web/public/assets/heraldry';out.mkdir(parents=True,exist_ok=True)
entries=[]
for name in ['imperial-eagle','rampant-lion','white-stag','royal-caravel']:
 source=masters/(name+'.png');im=Image.open(source).convert('RGBA');im=im.crop(im.getbbox());im.thumbnail((464,464),Image.Resampling.LANCZOS)
 canvas=Image.new('RGBA',(512,512));canvas.alpha_composite(im,((512-im.width)//2,(512-im.height)//2));target=out/(name+'.png');canvas.save(target,optimize=True)
 entries.append(dict(id=name,path='/assets/heraldry/'+name+'.png',canvas=[512,512],alpha=True,sha256=hashlib.sha256(target.read_bytes()).hexdigest(),source='Built-in imagegen; preserved original in docs/art-source/heraldry/'+name+'.png',usage='National flag charge; metallic original or embroidery tint'))
(out/'manifest.json').write_text(json.dumps(entries,indent=2)+'\n')
images=root/'docs/images';images.mkdir(parents=True,exist_ok=True)
bg=ImageOps.fit(Image.open(masters/'banner-background.png').convert('RGBA'),(1600,640),method=Image.Resampling.LANCZOS)
# Compose the supplied, approved wordmark over the generated empty left-hand field.
word=Image.open(root/'apps/web/public/assets/dominion/wordmark.png').convert('RGBA');word.thumbnail((610,210),Image.Resampling.LANCZOS)
bg.alpha_composite(word,(55+(610-word.width)//2,180))
font=ImageFont.load_default(size=20)
draw=ImageDraw.Draw(bg);draw.line((110,430,600,430),fill='#b89557',width=1)
for text,y in [('BUILD YOUR NATION. COMMAND THE SEAS.',457),('SOLO & MULTIPLAYER STRATEGY',495)]:
 box=draw.textbbox((0,0),text,font=font);draw.text((355-(box[2]-box[0])/2,y),text,fill='#e2d2ac',font=font)
bg.convert('RGB').save(images/'petunya-dominion-banner.png',optimize=True)
ImageOps.fit(bg.convert('RGB'),(1280,640),method=Image.Resampling.LANCZOS,centering=(0,0.5)).save(images/'github-social-preview.png',optimize=True)
print('Prepared four transparent 512px charges and repository banners')
