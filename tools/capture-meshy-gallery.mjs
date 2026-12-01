import {readFile,writeFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {chromium} from '@playwright/test';
const root=process.cwd(),dir=path.join(root,'.local-authoring/meshy/gallery'),mode=process.argv[2]??'models';await mkdir(dir,{recursive:true});
let items=[];
if(mode==='references'){const manifest=JSON.parse(await readFile('.local-authoring/meshy/references/manifest.json','utf8'));let corrections={references:[]};try{corrections=JSON.parse(await readFile('.local-authoring/meshy/references/corrections.json','utf8'))}catch{}items=manifest.references.map(r=>({id:r.id,image:(corrections.references.find(c=>c.id===r.id)??r).path}))}
else for(const file of ['manifest.json','units-manifest.json']){try{const manifest=JSON.parse(await readFile('apps/web/public/assets/meshy/v1/'+file,'utf8'));items.push(...manifest.models.filter(m=>m.preview).map(m=>({id:m.id,image:m.preview})))}catch(error){if(error.code!=='ENOENT')throw error}}
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const browser=await chromium.launch({headless:true,executablePath:process.env.PETUNYA_CHROMIUM??'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
try{const page=await browser.newPage({viewport:{width:1440,height:920},deviceScaleFactor:1});
 for(let start=0;start<items.length;start+=8){const index=Math.floor(start/8)+1,html=path.join(dir,`${mode}-${index}.html`),screenshot=path.join(dir,`${mode}-${index}.png`);
  await writeFile(html,`<!doctype html><meta charset="utf-8"><title>Petunya ${esc(mode)}</title><style>body{margin:0;padding:18px;background:#e9e3d8;color:#19333a;font:16px system-ui}h1{margin:0 0 12px;font-size:22px}main{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}figure{margin:0;background:white;border:1px solid #b9b0a0;border-radius:6px;overflow:hidden}img{display:block;width:100%;height:374px;object-fit:contain;background:#fff}figcaption{padding:8px 12px;border-top:1px solid #ddd;font-weight:600}</style><h1>Petunya · ${esc(mode)} · ${index}</h1><main>${items.slice(start,start+8).map(item=>`<figure><img src="${esc(pathToFileURL(path.resolve(root,item.image)).href)}"><figcaption>${esc(item.id)}</figcaption></figure>`).join('')}</main>`);
  await page.goto(pathToFileURL(html).href);await page.locator('img').evaluateAll(images=>Promise.all(images.map(image=>image.decode())));await page.screenshot({path:screenshot,fullPage:true});console.log(screenshot);
 }
}finally{await browser.close()}
