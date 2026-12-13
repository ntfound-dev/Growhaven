import {GNO_RPC} from "../../../app/chain/gno-rpc.mjs";
export const ONBLOC_ONYX_RPC="https://onyx.rpc.onbloc.xyz";
export const ONYX_ENDPOINTS=Object.freeze([ONBLOC_ONYX_RPC,GNO_RPC,"https://rpc.latest.testnets.gno.land:443"]);
export function selectedOnyxRpc(){
 const endpoint=process.env.GROW_ONYX_READ_RPC??GNO_RPC;
 if(!ONYX_ENDPOINTS.includes(endpoint))throw Error("Unapproved Onyx RPC endpoint");
 return endpoint;
}
// Read-only retries: never use this transport for broadcast or signing.
export async function readOnyxRpc(method,params={},{
 fetchFn=globalThis.fetch,delay=ms=>new Promise(resolve=>setTimeout(resolve,ms)),timeoutMs=12000
}={}){
 if(!["status","abci_query","tx","block"].includes(method))throw Error("Onyx RPC is read-only");
 for(let attempt=0;attempt<2;attempt++){
  let response;
  try{
   response=await fetchFn(selectedOnyxRpc(),{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method,params}),signal:AbortSignal.timeout(timeoutMs)});
  }catch(error){
   if(attempt===0&&["TimeoutError","AbortError","TypeError"].includes(error.name)){await delay(600);continue;}
   throw error;
  }
  if(!response.ok){
   if(attempt===0&&[408,429,502,503,504].includes(response.status)){await delay(600);continue;}
   throw Error("RPC HTTP "+response.status);
  }
  const body=await response.json();
  if(body.error||!body.result)throw Error("RPC query failed: "+method);
  return body.result;
 }
 throw Error("RPC attempts exhausted");
}
