import {subscribeRpcConnection} from "../chain/gno-rpc.mjs";

const labels={connected:"Connected",reconnecting:"Reconnecting…",unavailable:"RPC unavailable"};
export function mountRpcStatus(host,{onReconnect}={}){
 if(!host)return ()=>{};
 const doc=host.ownerDocument,indicator=doc.createElement("small");
 indicator.className="rpc-connection-status";indicator.setAttribute("role","status");
 host.append(indicator);
 let previous=null;
 const unsubscribe=subscribeRpcConnection(state=>{
  indicator.dataset.connection=state;
  indicator.textContent=labels[state]??labels.reconnecting;
  if(previous&&previous!=="connected"&&state==="connected"&&onReconnect)queueMicrotask(onReconnect);
  previous=state;
 });
 return ()=>{unsubscribe();indicator.remove();};
}
