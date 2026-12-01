import {chromium} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
const output=path.resolve('artifacts/windows-installer');await mkdir(output,{recursive:true});const errors=[],missing=[];
const browser=await chromium.launch({headless:true,executablePath:process.env.PETUNYA_CHROMIUM??'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 const page=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'reduce'});page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>missing.push(r.url()));
 await page.goto(pathToFileURL(path.resolve('packaging/windows/preview/index.html')).href);await page.locator('img').evaluateAll(images=>Promise.all(images.map(img=>img.decode())));
 const frame=await page.locator('.installer').boundingBox(),logo=await page.locator('.window-brand').boundingBox();assert.ok(frame&&logo);assert.ok(Math.abs(logo.x+logo.width/2-frame.x-frame.width/2)<1,'wordmark is centered on the installer window');
 await page.locator('.installer').screenshot({path:path.join(output,'welcome.png')});
 await page.getByRole('button',{name:'Continue',exact:true}).click();await page.getByRole('heading',{name:'Make room for your dominion.'}).waitFor();await page.getByLabel('Installation folder').fill('D:\\Games\\Petunya Dominion');await page.locator('.installer').screenshot({path:path.join(output,'location.png')});
 await page.getByRole('button',{name:'Install',exact:true}).click();assert.equal(await page.getByRole('button',{name:'Continue',exact:true}).isDisabled(),true);await page.locator('.installer').screenshot({path:path.join(output,'installing.png')});
 await page.getByRole('slider',{name:'Preview progress'}).press('End');assert.equal(await page.getByRole('progressbar').getAttribute('aria-valuenow'),'100');await page.getByRole('button',{name:'Continue',exact:true}).click();await page.getByRole('heading',{name:'The horizon is yours.'}).waitFor();await page.locator('.installer').screenshot({path:path.join(output,'finish.png')});
 await page.locator('.wizard-footer').getByRole('button',{name:'Finish',exact:true}).click();assert.match(await page.getByRole('status').innerText(),/Preview complete/);
 await page.getByRole('button',{name:'Cancel',exact:true}).click();await page.getByRole('heading',{name:'A new voyage begins.'}).waitFor();assert.match(await page.getByRole('status').innerText(),/No files were changed/);
 await page.setViewportSize({width:390,height:844});assert.ok(await page.locator('body').evaluate(body=>body.scrollWidth<=innerWidth));await page.screenshot({path:path.join(output,'phone.png'),fullPage:true});
 await page.setViewportSize({width:2160,height:1480});await page.setContent(`<!doctype html><style>body{margin:0;padding:26px;background:#080f19;color:#e6d4af;font:16px Arial}h1{font:400 27px Georgia;margin:0 0 9px}p{margin:0 0 24px;color:#8196a3;font-size:13px}main{display:grid;grid-template-columns:1fr 1fr;gap:20px}figure{margin:0}figcaption{font-size:12px;letter-spacing:.15em;color:#bd9b63;padding:0 0 12px}img{width:100%;height:auto;display:block}</style><h1>Petunya Dominion · Windows installer</h1><p>Interactive interface concept · artwork pack · no executable installer is built</p><main>${['welcome','location','installing','finish'].map((name,i)=>`<figure><figcaption>0${i+1} / ${name.toUpperCase()}</figcaption><img src="${pathToFileURL(path.join(output,name+'.png')).href}"></figure>`).join('')}</main>`);await page.locator('img').evaluateAll(images=>Promise.all(images.map(img=>img.decode())));await page.screenshot({path:path.join(output,'overview.png'),fullPage:true});
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);const report={valid:true,screens:['welcome','location','installing','finish'],progressGatesFinish:true,previewOnly:true,phoneOverflow:false,errors,missing};await writeFile(path.join(output,'verification.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
}finally{await browser.close()}
