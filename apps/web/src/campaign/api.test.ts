import test from 'node:test';
import assert from 'node:assert/strict';
import {api} from './api.ts';

test('campaign API reports a useful key for HTML, malformed JSON and network failures',async()=>{
 const original=globalThis.fetch;
 try{
  for(const response of [new Response('<html>Missing function</html>',{status:404,headers:{'content-type':'text/html'}}),new Response('not json',{headers:{'content-type':'application/json'}})]){
   globalThis.fetch=async()=>response;await assert.rejects(()=>api('campaigns'),{message:'serverUnavailable'});
  }
  globalThis.fetch=async()=>{throw new TypeError('network diagnostic')};await assert.rejects(()=>api('session'),{message:'serverUnavailable'});
  globalThis.fetch=async()=>Response.json(null);assert.equal(await api('session'),null);
  globalThis.fetch=async()=>Response.json({key:'error.owner'},{status:403});await assert.rejects(()=>api('session'),{message:'error.owner'});
 }finally{globalThis.fetch=original}
});
