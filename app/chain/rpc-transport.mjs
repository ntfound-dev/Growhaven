// Read-only transport, independent of wallet and scene UI.
const methods=new Set(["status","abci_query","tx","block"]);
export async function boundedRead(operation,ms){
 const controller=new AbortController();let timer;
 try{
  return await Promise.race([Promise.resolve().then(()=>operation(controller.signal)),new Promise((_,reject)=>{timer=setTimeout(()=>{reject(Error("RPC read timed out"));controller.abort();},ms);})]);
 }finally{clearTimeout(timer);}
}
export function createReadTransport({fetcher,primary,alternatives=[],chainId,timeout=15000,probeTimeout=5000,clock=Date.now}){
 const endpoints=[...new Set([primary,...alternatives])];let selected=primary,verified=false,cached=null,checkedAt=0;
 function invalidate(){cached=null;verified=false;}
 async function requestAt(endpoint,method,params={},ms=timeout){
  if(!methods.has(method))throw Error("Read-only RPC method required");
  const url=new URL(endpoint+"/"+method);for(const [k,v] of Object.entries(params))url.searchParams.set(k,v);
  let body;
  try{
   body=await boundedRead(async signal=>{const response=await fetcher(url,{cache:"no-store",signal});if(!response.ok)throw Error("Gno RPC HTTP "+response.status);return response.json();},ms);
  }catch(error){const failure=Error("Onyx RPC "+method+" request failed: "+String(error?.message??error),{cause:error});failure.code="RPC_READ_FAILED";failure.rpcMethod=method;throw failure;}
  if(body.error){const err=Error(String(body.error.message??"Gno RPC error"));err.notFound=method==="tx"&&body.error.code===-32603&&/Could not find tx result/.test(JSON.stringify(body.error));throw err;}
  if(!body.result)throw Error("Missing RPC result");
  return body.result;
 }
 async function checkStatus(){
  if(verified&&cached&&clock()-checkedAt<2000)return cached;
  let last;
  for(const endpoint of [selected,...endpoints.filter(x=>x!==selected)]){
   try{
    const result=await requestAt(endpoint,"status",{},endpoints.length>1?probeTimeout:timeout);
    if(result.node_info?.network!==chainId||result.sync_info?.catching_up!==false)throw Error("Wrong or unsynced Gno network");
    const height=Number(result.sync_info.latest_block_height);if(!Number.isSafeInteger(height)||height<1)throw Error("Invalid block height");
    selected=endpoint;verified=true;checkedAt=clock();cached={chainId,height};return cached;
   }catch(error){last=error;invalidate();}
  }
  throw last;
 }
 async function request(method,params){
  // Alternative RPCs are never used for data until their chain is verified.
  if(!methods.has(method))throw Error("Read-only RPC method required");
  if(endpoints.length>1&&!verified)await checkStatus();
  const endpoint=selected;
  try{return await requestAt(endpoint,method,params);}catch(error){if(error.code==="RPC_READ_FAILED"&&selected===endpoint){invalidate();if(endpoints.length>1)selected=endpoints[(endpoints.indexOf(endpoint)+1)%endpoints.length];}throw error;}
 }
 return {request,checkStatus,invalidate};
}
