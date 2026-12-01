"""Export an alpha-native generated wordmark without re-keying gold highlights."""
from pathlib import Path
from PIL import Image
import argparse,hashlib,json,shutil
root=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('source',nargs='?',type=Path,default=root/'docs/art-source/branding/v4/wordmark.png')
args=parser.parse_args();master=root/'docs/art-source/branding/v4/wordmark.png';master.parent.mkdir(parents=True,exist_ok=True)
if args.source.resolve()!=master:shutil.copy2(args.source,master)
im=Image.open(master).convert('RGBA')
# Use visible alpha only to choose the crop; keep original soft-edge alpha intact.
box=im.getchannel('A').point(lambda a:255 if a>32 else 0).getbbox()
if not box:raise ValueError('Wordmark has no visible artwork')
im=im.crop(box);im.thumbnail((1200,500),Image.Resampling.LANCZOS)
target=root/'apps/web/public/assets/dominion/wordmark.png';im.save(target,optimize=True)
versioned=target.with_name('wordmark-v4.png');shutil.copy2(target,versioned)
file=root/'apps/web/public/assets/dominion/manifest.json';manifest=json.loads(file.read_text());record=next(a for a in manifest if a['id']=='wordmark')
record.update(canvas=list(im.size),runtime=list(im.size),version=4,source=master.relative_to(root).as_posix(),alpha=True,sha256=hashlib.sha256(target.read_bytes()).hexdigest())
manifest=[asset for asset in manifest if asset['id']!='wordmark-v4'];manifest.append(dict(record,id='wordmark-v4',path='/assets/dominion/wordmark-v4.png',usage='Cache-safe current game wordmark'))
file.write_text(json.dumps(manifest,indent=2)+'\n');print(json.dumps(dict(path=str(target),dimensions=list(im.size),transparent=True)))
