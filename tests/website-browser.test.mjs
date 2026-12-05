import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {chromium} from '@playwright/test';
import {releaseDownloads,platformFromAgent,RELEASE_API} from '../apps/web/src/website/releases.ts';
import {SCREENSHOTS,UNIT_PORTRAITS} from '../apps/web/src/website/showcase.ts';
const repo='https://github.com/0xMasharipov/Petunya-Dominion',release={tag_name:'v0.4.7',html_url:repo+'/releases/tag/v0.4.7',published_at:'2026-12-04T00:00:00Z',body:'Website test fixture',assets:['Petunya-Dominion-0.4.7-Windows-x64-Setup.exe','Petunya-Dominion-0.4.7-Linux-x64.AppImage','Petunya-Dominion-0.4.7-macOS-universal.dmg'].map(name=>({name,size:300000000,browser_download_url:repo+'/releases/download/v0.4.7/'+name}))};
test('download selection checks actual release assets and detects desktop platforms',()=>{
 const selected=releaseDownloads(release);for(const platform of ['windows','linux','macos'])assert.ok(selected[platform]);
 assert.equal(releaseDownloads({...release,assets:release.assets.slice(0,2)}).macos,undefined);
 for(const platform of ['windows','linux','macos'])assert.equal(releaseDownloads({...release,assets:release.assets.map(a=>({...a,browser_download_url:'https://evil.test/'+a.name}))})[platform],undefined);
 assert.equal(platformFromAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'),'macos');assert.equal(platformFromAgent('Mozilla/5.0 (X11; Linux x86_64)'),'linux');assert.equal(platformFromAgent('Mozilla/5.0 (Windows NT 10.0)'),'windows');assert.equal(platformFromAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)'),'windows');
});
test('cinematic storefront supports downloads, developer attribution, a single theme and bilingual keyboard galleries',{timeout:180000},async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.PETUNYA_CHROMIUM??'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});const errors=[],requested=[],missing=[];await mkdir('artifacts/website',{recursive:true});
 try{
 const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce',userAgent:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36'}),page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requested.push(r.url()));let unavailable=false,macAvailable=true;
 await page.route('**/*',async route=>{const url=new URL(route.request().url());if(url.href===RELEASE_API)return route.fulfill({status:unavailable?503:200,json:unavailable?{}:{...release,assets:macAvailable?release.assets:release.assets.slice(0,2)}});const root=path.resolve('apps/web/dist-website'),file=path.resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));assert.ok(file.startsWith(root+path.sep));try{await route.fulfill({body:await readFile(file),contentType:({'.html':'text/html','.css':'text/css','.js':'text/javascript','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.woff':'font/woff','.json':'application/json','.txt':'text/plain'}[path.extname(file)]??'application/octet-stream')})}catch{missing.push(url.pathname);await route.fulfill({status:404,body:'missing'})}});
 await page.addInitScript(()=>localStorage.setItem('petunya-website-theme','light'));await page.goto('https://petunya.test/');await page.getByRole('link',{name:'Download .exe',exact:true}).waitFor();await page.locator('.hero-art img').evaluate(img=>img.decode());await page.evaluate(()=>document.fonts.ready);
 assert.equal(await page.getByRole('link',{name:'Play free',exact:true}).getAttribute('href'),release.assets[2].browser_download_url);assert.equal(await page.getByRole('link',{name:'Download .dmg',exact:true}).getAttribute('href'),release.assets[2].browser_download_url);assert.equal(await page.getByRole('link',{name:'Download AppImage',exact:true}).getAttribute('href'),release.assets[1].browser_download_url);assert.equal(await page.locator('.mac-download img').getAttribute('src'),'/assets/website/platform-macos.webp');
 const supportLinks=page.getByRole('link',{name:'Support development',exact:true});assert.equal(await supportLinks.count(),2);
 for(const anchor of await supportLinks.all()){assert.equal(await anchor.getAttribute('href'),'https://www.buymeacoffee.com/0xmasharipov');assert.equal(await anchor.getAttribute('target'),'_blank');assert.match(await anchor.getAttribute('rel'),/noopener/)}
 await supportLinks.first().focus();assert.equal(await supportLinks.first().evaluate(node=>node===document.activeElement),true);
 for(const shot of SCREENSHOTS){await page.getByRole('button',{name:shot.title.en,exact:true}).click();assert.equal(await page.locator('.showcase-frame img').getAttribute('alt'),shot.alt.en);await page.locator('.showcase-frame img').evaluate(i=>i.decode())}
 const picker=page.locator('.military-showcase');assert.equal(await page.getByRole('region',{name:'Armies and fleets',exact:true}).count(),1);await picker.scrollIntoViewIfNeeded();await picker.getByRole('button',{name:'Field gun battery',exact:true}).click();assert.equal(await picker.getByRole('heading',{name:'Field gun battery',exact:true}).count(),1);await picker.getByRole('button',{name:'Next unit',exact:true}).click();await picker.getByRole('heading',{name:'Siege battery',exact:true}).waitFor();await picker.getByRole('button',{name:'Previous unit',exact:true}).click();await picker.getByRole('button',{name:'Field gun battery',exact:true}).focus();await page.keyboard.press('ArrowRight');await picker.getByRole('heading',{name:'Siege battery',exact:true}).waitFor();
 for(const unit of UNIT_PORTRAITS){await picker.getByRole('button',{name:unit.name.en,exact:true}).click();await picker.locator('.unit-stage img').evaluate(i=>i.decode())}
 await page.screenshot({path:'artifacts/website/military-slider.png'});
 // Decode every lazy asset before the full-page review captures.
 await page.locator('img').evaluateAll(images=>Promise.all(images.map(async i=>{i.loading='eager';await i.decode()})));
 assert.equal(await page.locator('html').getAttribute('data-theme'),null);
 assert.equal(await page.evaluate(()=>localStorage.getItem('petunya-website-theme')),null);
 assert.equal(await page.getByRole('button',{name:/colour theme|Renk teması/i}).count(),0);
 for(const colorScheme of ['light','dark']){await page.emulateMedia({colorScheme});assert.equal(await page.evaluate(()=>getComputedStyle(document.body).backgroundColor),'rgb(10, 25, 23)')}
 assert.equal(await page.locator('.portfolio-link').getAttribute('href'),'https://masharipov.com');
 assert.equal(await page.getByRole('heading',{name:'DEVELOPMENT',exact:true}).count(),1);assert.equal(await page.locator('.developer-name').innerText(),'Zinurbek Masharipov');assert.ok(await page.locator('.developer-name').evaluate(node=>parseFloat(getComputedStyle(node).fontSize)<=18));assert.equal(await page.locator('nav,.site-header').count(),0);assert.equal(await page.locator('.hero-wordmark').count(),1);assert.equal(await page.locator('.hero-copy').evaluate(node=>getComputedStyle(node).textAlign),'center');
 assert.ok((await page.locator('#developer').innerText()).includes('active development'));
 assert.equal(await page.getByRole('link',{name:'For agents',exact:true}).getAttribute('href'),'/llms.txt');
 assert.equal(await page.getByRole('heading',{name:'System requirements',exact:true}).count(),1);assert.ok((await page.locator('#requirements').innerText()).includes('macOS 13+'));const requirements=await page.evaluate(async()=>await(await fetch('/requirements.json')).json());assert.equal(requirements.hardwareBenchmarksComplete,false);assert.equal(requirements.minimumTarget.memoryGB,8);const agentData=await page.evaluate(async()=>await(await fetch('/agents.json')).json());assert.equal(agentData.developer.name,'Zinurbek Masharipov');
 const agentText=await page.evaluate(async()=>await(await fetch('/llms.txt')).text());assert.match(agentText,/Zinurbek Masharipov/);assert.match(agentText,/0xMasharipov/);assert.match(agentText,/masharipov.com/);assert.match(agentText,/active development/);
 const schema=JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
 assert.equal(schema['@graph'].find(item=>item['@type']==='VideoGame').creativeWorkStatus,'In development');
 assert.equal(schema['@graph'].find(item=>item['@type']==='Person').name,'Zinurbek Masharipov');
 assert.doesNotMatch(await page.locator('body').innerText(),/Buy me a coffee|—|–/);
 await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:'artifacts/website/desktop.png',fullPage:true});
 await page.locator('#developer').screenshot({path:'artifacts/website/developer.png'});
 await page.locator('#requirements').screenshot({path:'artifacts/website/requirements.png'});
 await page.locator('#support').screenshot({path:'artifacts/website/support.png'});
 for(const width of [1920,1280,900,768,700,390,320]){await page.setViewportSize({width,height:900});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'No overflow at '+width);assert.ok(await page.locator('h1').evaluate(node=>node.getBoundingClientRect().height<=parseFloat(getComputedStyle(node).lineHeight)*2.1),'Hero title fits two lines at '+width)}
 await page.setViewportSize({width:390,height:844});await picker.scrollIntoViewIfNeeded();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:'artifacts/website/mobile-military.png'});await page.screenshot({path:'artifacts/website/mobile.png',fullPage:true});
 await page.locator('#requirements').screenshot({path:'artifacts/website/requirements-mobile.png'});
 await page.getByRole('button',{name:'Switch to Turkish'}).click();await page.getByRole('link',{name:'.dmg indir',exact:true}).waitFor();assert.equal(await page.evaluate(()=>document.documentElement.lang),'tr');await picker.getByRole('button',{name:'Sahra topu bataryası',exact:true}).click();await picker.getByRole('heading',{name:'Sahra topu bataryası',exact:true}).waitFor();
 assert.equal(await page.getByRole('link',{name:'Geliştirmeye destek ol',exact:true}).count(),2);
 await page.setViewportSize({width:320,height:740});await page.locator('#support').scrollIntoViewIfNeeded();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.locator('#support').screenshot({path:'artifacts/website/support-mobile-tr.png'});await page.locator('.site-tools').screenshot({path:'artifacts/website/support-header-mobile-tr.png'});
 macAvailable=false;await page.reload();await page.getByText('Yükleyici henüz yayımlanmadı',{exact:true}).waitFor();assert.equal(await page.getByRole('link',{name:'.dmg indir',exact:true}).count(),0);assert.equal(await page.locator('.mac-download a').getAttribute('href'),repo+'/releases/latest');assert.equal(await page.locator('.hero-play').getAttribute('href'),'#download');
 unavailable=true;await page.reload();await page.getByRole('status').filter({hasText:'GitHub'}).waitFor();assert.equal(await page.locator('.download-list article a').first().getAttribute('href'),repo+'/releases/latest');assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);assert.ok(!requested.some(url=>/\.glb($|\?)/.test(url)));
 await writeFile('artifacts/website/verification.json',JSON.stringify({ok:true,errors,missing,modelsRequested:0,screenshots:SCREENSHOTS.length,units:UNIT_PORTRAITS.length,mobileOverflow:false,theme:'fixed maritime',systemColorSchemes:['light','dark'],languages:['en','tr'],macDownload:true,unpublishedMacFallback:true,releaseFallback:true,keyboardSlider:true,supportLinks:true,developerAttribution:true,agentMetadata:true,centeredWordmark:true,noNavbar:true,requirements:true},null,2)+'\n');
 }finally{await browser.close()}
});

test('website screenshots, military portraits and the existing generated Mac medallion retain source hashes',async()=>{
 const {createHash}=await import('node:crypto'),manifest=JSON.parse(await readFile('apps/web/public/assets/website/manifest.json','utf8'));assert.equal(manifest.newGeneration,false);assert.ok(manifest.assets.length>=3+UNIT_PORTRAITS.length);
 for(const record of manifest.assets){const bytes=await readFile('apps/web/public'+record.path);assert.equal(createHash('sha256').update(bytes).digest('hex'),record.sha256);assert.equal(bytes.length,record.bytes);assert.match(record.sourceSha256,/^[a-f0-9]{64}$/);assert.ok(record.source)}
 assert.ok(manifest.assets.some(a=>a.id==='platform-macos'));assert.ok(manifest.assets.some(a=>a.id==='festival-1920'));assert.ok(manifest.assets.some(a=>a.id==='unit-siege_battery'));
});

test('new gameplay gallery contains verified client captures and never generated imagery',async()=>{
 const {createHash}=await import('node:crypto'),manifest=JSON.parse(await readFile('apps/web/public/assets/website/captures-v4/manifest.json','utf8'));
 assert.equal(manifest.aiRetouched,false);assert.match(manifest.kind,/Actual in-engine screenshots/);assert.ok(manifest.homes>=60);assert.equal(manifest.assets.length,SCREENSHOTS.length*3);
 for(const shot of SCREENSHOTS){const capture=manifest.captures.find(c=>c.id===shot.id);assert.ok(capture);assert.equal(capture.pirates,6);assert.equal(capture.pirateRoutes.routes,6);for(const width of [480,960,1920]){const record=manifest.assets.find(a=>a.id===shot.id+'-'+width);assert.ok(record);const bytes=await readFile('apps/web/public'+record.path);assert.equal(bytes.length,record.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),record.sha256);assert.match(record.sourceSha256,/^[a-f0-9]{64}$/)}}
});

test('requirements artwork keeps provider hashes and published hardware guidance is qualified',async()=>{
 const {createHash}=await import('node:crypto'),manifest=JSON.parse(await readFile('apps/web/public/assets/website/requirements-v1/manifest.json','utf8')),requirements=JSON.parse(await readFile('apps/web/public/requirements.json','utf8'));
 assert.equal(manifest.provider,'OpenAI built-in image generation');assert.match(manifest.kind,/not gameplay screenshots/);assert.equal(manifest.assets.length,4);
 for(const record of manifest.assets){const bytes=await readFile('apps/web/public'+record.path);assert.equal(bytes.length,record.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),record.sha256);assert.match(record.generationInputSha256,/^[a-f0-9]{64}$/)}
 assert.equal(requirements.hardwareBenchmarksComplete,false);assert.match(requirements.suggestedSetup.cpu,/4-core/);assert.ok(requirements.notes.some(n=>n.includes('not verified minimums')));
});


test('cinematic artwork keeps provider records and verified responsive files',async()=>{
 const {createHash}=await import('node:crypto'),manifest=JSON.parse(await readFile('apps/web/public/assets/website/cinematic-v2/manifest.json','utf8'));
 assert.equal(manifest.provider,'OpenAI built-in image generation');assert.match(manifest.kind,/not gameplay screenshots/);assert.equal(manifest.assets.length,6);
 for(const record of manifest.assets){const bytes=await readFile('apps/web/public'+record.path);assert.equal(createHash('sha256').update(bytes).digest('hex'),record.sha256);assert.equal(bytes.length,record.bytes);assert.match(record.sourceSha256,/^[a-f0-9]{64}$/)}
 assert.ok(manifest.assets.reduce((sum,a)=>sum+a.bytes,0)<2000000);
});


test('custom button frame keeps transparent responsive artwork and provider records',async()=>{
 const {createHash}=await import('node:crypto'),manifest=JSON.parse(await readFile('apps/web/public/assets/website/button-v3/manifest.json','utf8'));assert.equal(manifest.transparentBackground,true);assert.equal(manifest.assets.length,2);
 for(const record of manifest.assets){const bytes=await readFile('apps/web/public'+record.path);assert.equal(createHash('sha256').update(bytes).digest('hex'),record.sha256);assert.equal(bytes.length,record.bytes)}
});
