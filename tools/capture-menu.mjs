// Captures the main menu and the campaign-creation form from the built web client.
// Usage: npm run build -w apps/web && node tools/capture-menu.mjs [outDir]
import {readFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
import {chromium} from '@playwright/test';
const out=process.argv[2]??'artifacts/imperial',root=path.resolve('apps/web/dist');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.woff':'font/woff','.json':'application/json','.svg':'image/svg+xml'};
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM??'/usr/bin/chromium',args:['--no-sandbox']});
try{
 await mkdir(out,{recursive:true});
 for(const [name,width,height] of [['menu',1440,900],['menu-short',1366,700],['menu-wide',1920,1080],['menu-phone',390,844]]){
  const page=await browser.newPage({viewport:{width,height}});
  await page.route('**/*',async route=>{const url=new URL(route.request().url());if(url.pathname.startsWith('/api/'))return route.fulfill({json:[]});const file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':decodeURIComponent(url.pathname)));try{return route.fulfill({body:await readFile(file),contentType:types[path.extname(file)]??'application/octet-stream'})}catch{return route.fulfill({status:404,body:'Missing asset'})}});
  await page.goto('https://petunya.test/');await page.locator('.pd-main-navigation').waitFor();await page.waitForTimeout(1200);
  await page.screenshot({path:`${out}/${name}.png`});
  await page.locator('.pd-button-primary').hover();await page.waitForTimeout(300);await page.locator('.pd-main-navigation').screenshot({path:`${out}/${name}-nav-hover.png`});
  await page.locator('.pd-button-primary').click();await page.waitForTimeout(800);
  await page.locator('.mp-button-row').last().scrollIntoViewIfNeeded();await page.waitForTimeout(300);await page.screenshot({path:`${out}/${name}-create.png`});
  await page.close();
 }
}finally{await browser.close()}
