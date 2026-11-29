import {decode} from '../packages/protocol/src/msgpack.ts';
import {chromium} from '@playwright/test';
import {mkdir} from 'node:fs/promises';
await mkdir('artifacts/dominion',{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.PETUNYA_CHROMIUM??'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
page.setDefaultTimeout(10000);page.on('pageerror',e=>{errors.push(e.message);console.log('PAGE ERROR',e.message)});
page.on('response',async r=>{if(r.url().endsWith('/api/campaigns')&&r.request().method()==='POST')console.log('Campaign creation HTTP',r.status())});
let lastStatus='';page.on('websocket',ws=>{ws.on('framereceived',f=>{if(typeof f.payload==='string')return;const m=decode(new Uint8Array(f.payload));if(m.type==='state'&&lastStatus!==m.view.status){lastStatus=m.view.status;console.log('STATE',m.view.status,m.view.config.mode,m.view.seats.filter(s=>s.human))}if(m.type==='error'||m.type==='result')console.log('PACKET',JSON.stringify(m))})});
try {
await page.goto('http://localhost:5173');await page.getByRole('button',{name:'Create campaign',exact:true}).waitFor();await page.screenshot({path:'artifacts/dominion/menu.png'});
await page.getByRole('button',{name:'Create campaign',exact:true}).click();await page.screenshot({path:'artifacts/dominion/maps-four.png',fullPage:true});
await page.getByRole('button',{name:/5 players/}).click();await page.screenshot({path:'artifacts/dominion/maps-five.png',fullPage:true});
await page.getByRole('textbox',{name:'Campaign name',exact:true}).fill('Dominion solo browser');await page.getByRole('button',{name:'Begin solo campaign'}).click();
await page.locator('.mp-world canvas').waitFor({timeout:20000});await page.getByRole('button',{name:'Found port here',exact:true}).waitFor({timeout:20000});await page.screenshot({path:'artifacts/dominion/solo-voyage.png'});
await page.getByRole('button',{name:'Found port here',exact:true}).click();await page.waitForTimeout(1000);await page.screenshot({path:'artifacts/dominion/founding.png'});
console.log(JSON.stringify({errors,title:await page.title(),worldCanvas:await page.locator('.mp-world canvas').count()}));
await page.setViewportSize({width:390,height:844});await page.goto('http://localhost:5173');await page.getByRole('button',{name:'Create campaign',exact:true}).waitFor();await page.screenshot({path:'artifacts/dominion/menu-mobile.png',fullPage:true});console.log('mobileOverflow',await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth));
}finally{await page.screenshot({path:'artifacts/dominion/last-state.png',fullPage:true}).catch(()=>{});console.log('VISIBLE',await page.locator('body').innerText().then(t=>t.slice(0,1000)).catch(()=>''));await browser.close();}
