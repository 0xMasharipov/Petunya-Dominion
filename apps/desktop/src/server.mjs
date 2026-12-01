import {createServer} from 'node:http';
import {createReadStream} from 'node:fs';
import {stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.ico':'image/x-icon','.woff2':'font/woff2','.glb':'model/gltf-binary','.gltf':'model/gltf+json','.bin':'application/octet-stream','.fbx':'application/octet-stream','.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg'};
export const DESKTOP_PORT=43437;
export const DEFAULT_SERVER='https://petunya.online';
/** Only local assets are served here. Campaign authority remains on the shared online server. */
export async function startDesktopServer({assets,upstream=DEFAULT_SERVER,port=DESKTOP_PORT,fetcher=fetch}={}){
 const root=resolve(assets),remote=new URL(upstream);
 if(remote.protocol!=='https:'&&remote.hostname!=='127.0.0.1')throw new Error('The multiplayer server must use HTTPS');
 let origin;
 const server=createServer(async(req,res)=>{
  const fail=(status,key)=>{res.writeHead(status,{'content-type':'application/json','cache-control':'no-store'});res.end(JSON.stringify({key}))};
  try{
   if(req.headers.host!==new URL(origin).host)return fail(403,'error.origin');
   const url=new URL(req.url,origin);
   if(url.pathname.startsWith('/api/')){
    if(req.method!=='GET'&&req.method!=='POST')return fail(405,'error.command');
    if(req.method==='POST'&&req.headers.origin!==origin)return fail(403,'error.origin');
    const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>2_000_000)return fail(413,'error.command');chunks.push(chunk)}
    const headers={accept:req.headers.accept??'application/json',origin:remote.origin};
    for(const key of ['cookie','content-type'])if(req.headers[key])headers[key]=req.headers[key];
    const response=await fetcher(new URL(url.pathname+url.search,remote),{method:req.method,headers,body:req.method==='POST'?Buffer.concat(chunks):undefined,redirect:'error',signal:AbortSignal.timeout(30_000)});
    res.statusCode=response.status;res.setHeader('content-type',response.headers.get('content-type')??'application/json');res.setHeader('cache-control','no-store');
    // Remote cookies stay HttpOnly and SameSite=Strict; Secure is removed only for this HTTP loopback origin.
    const cookies=response.headers.getSetCookie();if(cookies.length)res.setHeader('set-cookie',cookies.map(cookie=>cookie.replace(/;\s*Secure\b/ig,'').replace(/;\s*Domain=[^;]+/ig,'')));
    res.end(Buffer.from(await response.arrayBuffer()));return;
   }
   if(!['GET','HEAD'].includes(req.method))return fail(405,'error.command');
   let file=resolve(root,'.'+decodeURIComponent(url.pathname));if(file!==root&&!file.startsWith(root+sep))return fail(403,'error.origin');
   if(!extname(file))file=resolve(root,'index.html');
   const info=await stat(file);if(!info.isFile())return fail(404,'error.asset');
   res.setHeader('content-type',TYPES[extname(file)]??'application/octet-stream');res.setHeader('content-length',info.size);res.setHeader('x-content-type-options','nosniff');
   // GLTFLoader decodes embedded GLB images with ImageBitmapLoader.fetch(blobURL).
   // img-src alone does not permit that fetch; connect-src must allow local blobs too.
   res.setHeader('content-security-policy',"default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; font-src 'self' data:; connect-src 'self' blob: ws:; media-src 'self' blob:; worker-src 'self' blob:; object-src 'none'; frame-src 'none'; base-uri 'self'; form-action 'self'");
   if(req.method==='HEAD')res.end();else createReadStream(file).on('error',()=>res.destroy()).pipe(res);
  }catch(error){if(!res.headersSent)fail(error?.code==='ENOENT'?404:502,'serverUnavailable');else res.destroy()}
 });
 await new Promise((done,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',done)});origin=`http://127.0.0.1:${server.address().port}`;
 return {server,origin,close:()=>new Promise(done=>{server.closeAllConnections();server.close(done)})};
}
