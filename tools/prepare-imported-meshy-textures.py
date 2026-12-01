"""Mechanically export embedded JPEG textures at runtime resolutions."""
from pathlib import Path
from PIL import Image
import argparse,io,json,struct
parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('source',type=Path);parser.add_argument('output',type=Path);parser.add_argument('--size',type=int,default=2048);args=parser.parse_args()
data=args.source.read_bytes();length=struct.unpack_from('<I',data,12)[0];gltf=json.loads(data[20:20+length]);start=20+length+8;args.output.mkdir(parents=True,exist_ok=True)
for index,record in enumerate(gltf.get('images',[])):
 view=gltf['bufferViews'][record['bufferView']];offset=start+view.get('byteOffset',0);image=Image.open(io.BytesIO(data[offset:offset+view['byteLength']])).convert('RGB');image.thumbnail((args.size,args.size),Image.Resampling.LANCZOS);image.save(args.output/f'{index}.jpg','JPEG',quality=88,optimize=True,subsampling=0)
print(json.dumps({'textures':len(gltf.get('images',[])),'maximumSide':args.size}))
