"""Prepare the v0.4 lobby and native NSIS artwork from the retained generated master."""
from pathlib import Path
from PIL import Image, ImageOps
import json, hashlib
root=Path(__file__).resolve().parents[1]
source=root/'docs/art-source/release-v040/harbor-lobby.png'
im=Image.open(source).convert('RGB')
outputs={}
for scale in [1,2,3]:
 suffix='' if scale==1 else '@'+str(scale)+'x'
 outputs['packaging/windows/assets/installerSidebar'+suffix+'.bmp']=((164*scale,314*scale),(.32,.55))
 outputs['packaging/windows/assets/installerHeader'+suffix+'.bmp']=((150*scale,57*scale),(.5,.5))
outputs.update({'packaging/windows/assets/uninstallerSidebar.bmp':((164,314),(.32,.55)),'packaging/windows/assets/sidebar.png':((492,942),(.32,.55)),'packaging/windows/assets/header.png':((600,228),(.5,.5)),'packaging/windows/assets/background.png':((1920,1080),(.5,.5)),'packaging/windows/assets/splash.png':((960,540),(.5,.5)),'apps/web/public/assets/campaign/lobby/harbor-room.webp':((1536,1024),(.5,.5))})
records=[]
for relative,(size,center) in outputs.items():
 target=root/relative;target.parent.mkdir(parents=True,exist_ok=True)
 ImageOps.fit(im,size,method=Image.Resampling.LANCZOS,centering=center).save(target,**({'quality':88} if target.suffix=='.webp' else {'optimize':True} if target.suffix=='.png' else {}))
 records.append({'path':relative,'dimensions':list(size),'bytes':target.stat().st_size,'sha256':hashlib.sha256(target.read_bytes()).hexdigest(),'source':source.relative_to(root).as_posix()})
manifest=root/'packaging/windows/assets/manifest.json';data=json.loads(manifest.read_text());data['version']=2;data['status']='Native NSIS release artwork; executable validation is recorded by the desktop release workflow';data['masters']=[{'path':source.relative_to(root).as_posix(),'dimensions':list(im.size),'sha256':hashlib.sha256(source.read_bytes()).hexdigest()}];data['assets']=[r for r in data['assets'] if r['path'] not in outputs]+records;manifest.write_text(json.dumps(data,indent=2)+'\n')
registry=root/'docs/assets.json';data=json.loads(registry.read_text());data['assets']=[r for r in data['assets'] if r.get('id')!='harbor-lobby-v040'];data['assets'].append({'id':'harbor-lobby-v040','path':'apps/web/public/assets/campaign/lobby/harbor-room.webp','source':source.relative_to(root).as_posix(),'type':'lobby-and-installer-harbor-painting','tool':'built-in image_gen.imagegen','provenance':'Generated for this release with the built-in imagegen tool. Retained master: docs/art-source/release-v040/harbor-lobby.png; prepared with tools/prepare-release-art.py.','dimensions':list(im.size),'sha256':hashlib.sha256((root/'apps/web/public/assets/campaign/lobby/harbor-room.webp').read_bytes()).hexdigest(),'description':'Quiet eighteenth-century working harbor, limestone customs house, weathered piers, merchant ships; restrained oil painting with no baked text.','derived':records});registry.write_text(json.dumps(data,indent=2)+'\n')
