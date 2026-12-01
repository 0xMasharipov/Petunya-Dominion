// Full-page review captures of the built download site, with every lazy image loaded. Release data is mocked.
// Usage: npm run website:build && node tools/capture-website.mjs [outDir=artifacts/website]
import {readFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
import {chromium} from '@playwright/test';
const out=process.argv[2]??'artifacts/website',root=path.resolve('apps/web/dist-website'),repo='https://github.com/0xMasharipov/Petunya-Dominion';
const release={tag_name:'v0.3.0',html_url:repo+'/releases/tag/v0.3.0',published_at:'2026-12-01T00:00:00Z',body:'',assets:['Petunya-Dominion-0.3.0-Windows-x64-Setup.exe','Petunya-Dominion-0.3.0-Linux-x86_64.AppImage'].map(name=>({name,size:3e8,browser_download_url:repo+'/releases/download/v0.3.0/'+name}))};
const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.json':'application/json','.ico':'image/x-icon'};
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM??'/usr/bin/chromium',args:['--no-sandbox']});
try{
 await mkdir(out,{recursive:true});
 for(const [name,width,height,theme] of [['review-desktop',1440,900,'dark'],['review-light',1440,900,'light'],['review-mobile',390,844,'dark']]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'}),missing=[];page.setDefaultTimeout(30000);
  await page.route('**/*',async route=>{const url=new URL(route.request().url());if(url.hostname==='api.github.com')return route.fulfill({json:release});const file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':decodeURIComponent(url.pathname)));try{await route.fulfill({body:await readFile(file),contentType:types[path.extname(file)]??'application/octet-stream'})}catch{missing.push(url.pathname);await route.fulfill({status:404,body:'missing'})}});
  await page.addInitScript(theme=>localStorage.setItem('petunya-website-theme',theme),theme);
  await page.goto('https://petunya.test/');await page.getByRole('link',{name:'Download .exe',exact:true}).waitFor();
  const total=await page.evaluate(()=>document.documentElement.scrollHeight);for(let y=0;y<total;y+=height*.8){await page.evaluate(y=>scrollTo(0,y),y);await page.waitForTimeout(160)}
  await page.waitForFunction(()=>[...document.images].every(image=>image.complete),null,{timeout:15000}).catch(()=>console.log(name,'some images did not finish loading'));await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(300);
  await page.screenshot({path:`${out}/${name}.png`,fullPage:true});
  console.log(name,'height',total,'overflow',await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),'missing',missing);await page.close();
 }
}finally{await browser.close()}
