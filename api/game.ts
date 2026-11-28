import type {IncomingMessage,ServerResponse} from 'node:http';
import {RedisStore} from '../apps/server/src/atomic-store.ts';
import {createServerlessApi} from '../apps/server/src/serverless.ts';

const handle=createServerlessApi(new RedisStore());
export default async function handler(req:IncomingMessage&{body?:unknown},res:ServerResponse){
 res.setHeader('content-type','application/json; charset=utf-8');
 res.setHeader('cache-control','no-store');res.setHeader('x-content-type-options','nosniff');
 try{
  // Vercel parses JSON bodies before invoking the function. Enforce the same limit on parsed and streamed requests.
  let body=req.body;
  if(body===undefined){let raw='';for await(const chunk of req){raw+=chunk;if(Buffer.byteLength(raw)>32768){res.statusCode=413;res.end(JSON.stringify({key:'error.command'}));return}}body=raw?JSON.parse(raw):{}}
  else if(typeof body==='string')body=JSON.parse(body);
  if(Buffer.byteLength(JSON.stringify(body))>32768){res.statusCode=413;res.end(JSON.stringify({key:'error.command'}));return}
  const headers=Object.fromEntries(Object.entries(req.headers).map(([key,value])=>[key,Array.isArray(value)?value[0]:value]));
  const origin=process.env.PUBLIC_ORIGIN??'https://'+req.headers.host;
  const url=new URL(req.url??'/',origin),path=url.searchParams.has('route')?'/api/'+url.searchParams.get('route'):url.pathname;
  const result=await handle({method:req.method??'GET',path,origin,headers,body,ip:headers['x-vercel-forwarded-for']??headers['x-forwarded-for']??req.socket.remoteAddress});
  res.statusCode=result.status;if(result.cookies)res.setHeader('set-cookie',result.cookies);res.end(JSON.stringify(result.data));
 }catch{res.statusCode=400;res.end(JSON.stringify({key:'error.command'}))}
}
