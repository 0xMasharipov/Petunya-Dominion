export class ApiError extends Error {
 constructor(message:string,public status=0){super(message)}
}

// A missing function or an upstream outage may return HTML, including with HTTP 200.
// Never expose a JSON parser exception or a provider's error page to the player.
export async function api(path:string,data?:unknown,options:RequestInit={}){
 let response:Response;
 try{response=await fetch('/api/'+path,{...options,method:data===undefined?'GET':'POST',headers:{'accept':'application/json',...(data===undefined?{}:{'content-type':'application/json'})},body:data===undefined?undefined:JSON.stringify(data),cache:'no-store'});}catch{throw new ApiError('serverUnavailable')}
 let result:any;
 try{if(!response.headers.get('content-type')?.includes('application/json'))throw new Error();result=await response.json();}catch{throw new ApiError('serverUnavailable',response.status)}
 if(!response.ok)throw new ApiError(typeof result?.key==='string'?result.key:'serverUnavailable',response.status);
 return result;
}
