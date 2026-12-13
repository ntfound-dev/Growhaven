// Probe explicitly reviewed Onyx endpoints, including the operator-selected Onbloc RPC. Never send keys or txs.
import {pathToFileURL} from "node:url";
import {ONYX_ENDPOINTS} from "./read-onyx-rpc.mjs";
export async function selectOnyxEndpoint({fetchFn=globalThis.fetch}={}){
 const results=await Promise.all(ONYX_ENDPOINTS.map(async endpoint=>{
  try{
   const res=await fetchFn(endpoint,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method:"status",params:{}}),signal:AbortSignal.timeout(12000)});
   if(!res.ok)throw Error("HTTP "+res.status);
   const body=await res.json(),s=body.result;
   if(body.error||s?.node_info?.network!=="onyx-1"||s?.sync_info?.catching_up!==false||!/^[1-9][0-9]*$/.test(String(s.sync_info.latest_block_height)))throw Error("Wrong chain, unsynced or invalid height");
   return {endpoint,height:BigInt(s.sync_info.latest_block_height)};
  }catch(e){console.error("Onyx probe failed:",endpoint,e.message);return null;}
 }));
 const healthy=results.filter(Boolean).sort((a,b)=>a.height>b.height?-1:a.height<b.height?1:0);
 if(!healthy.length)throw Error("No approved endpoint returned a synced onyx-1 status; no signing or broadcast");
 console.error("Selected Onyx endpoint:",healthy[0].endpoint,"height",String(healthy[0].height));
 return healthy[0].endpoint;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)console.log(await selectOnyxEndpoint());
