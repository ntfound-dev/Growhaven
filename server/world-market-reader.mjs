// Read-only World full page gateway. Not used by the legacy World UI.
// Each page is one authoritative qeval, not a scan or a separate call per row.
// Never submit transactions or accept arbitrary RPC expressions.
import {GNO_RPC,GNO_CHAIN_ID,validAddress} from "../gno3d/chain/gno-rpc.mjs";
export const WORLD_FULL_REALM="gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/world_full";
export const TRADE_ITEMS=Object.freeze(["wheat","corn","eggs","milk","fertilizer","wood","breakfast","tool","fence","vegetables","bread","soup","parts","furniture","tomato","cabbage","carrot","lettuce","bellPepper","pumpkin"]);
const MAX_ID=1000000000,PAGE_MAX=25;
function number(v,min,max){
 if(typeof v==="string"&&/^\d+$/.test(v))v=Number(v);
 if(!Number.isSafeInteger(v)||v<min||v>max)throw Error("Invalid market integer");return v;
}
function item(v){if(!TRADE_ITEMS.includes(v))throw Error("Invalid market item");return v;}
export function pageRequest({kind,start=1,limit=25,filter="",owner="",ledger=false}={}){
 if(!["orders","barters"].includes(kind))throw Error("Invalid market kind");
 start=number(start,1,MAX_ID);limit=number(limit,1,PAGE_MAX);
 if(owner!==""&&!validAddress(owner))throw Error("Invalid market owner");
 if(filter!=="")item(filter);
 if(typeof ledger!=="boolean"||(ledger&&(owner||filter))||(owner&&filter))throw Error("Invalid market scope");
 const method=ledger?(kind==="orders"?"OrderLedgerPage":"BarterLedgerPage"):owner?(kind==="orders"?"OwnerOrders":"OwnerBarters"):(kind==="orders"?"MarketOrders":"MarketBarters");
 const args=ledger?[start,limit]:owner?[JSON.stringify(owner),start,limit]:[start,limit,JSON.stringify(filter)];
 return {kind,start,limit,filter,owner,ledger,expression:WORLD_FULL_REALM+"."+method+"("+args.join(",")+")"};
}
export function parseMarketPage(raw,request){
 const {kind,start,limit,filter,owner,ledger}=pageRequest(request);
 const match=/^\("([^"\\]*)" string\)$/.exec(raw.trim());
 if(!match)throw Error("Invalid market page");
 const p=match[1].split("|");if(p[0]!=="v1"||p.length<2||p.length>limit+2)throw Error("Invalid market page");
 const next=number(p[1],0,MAX_ID);if(next!==0&&next!==start+limit)throw Error("Invalid market cursor");
 let previous=start-1;
 const rows=p.slice(2).map(row=>{
  const v=row.split(","),order=kind==="orders";if(v.length!==(order?8:9))throw Error("Invalid market row");
  const [id,status,first,second]=v;
  const n=number(id,start,Math.min(MAX_ID,start+limit-1));if(n<=previous)throw Error("Unordered market IDs");previous=n;
  const statuses=order?["OPEN","ACCEPTED","COMPLETED","CANCELLED","EXPIRED"]:["OPEN","COMPLETED","CANCELLED","EXPIRED"];
  if(!statuses.includes(status)||!validAddress(first)||(second!==""&&!validAddress(second))||first===second||(["ACCEPTED","COMPLETED"].includes(status)&&!second)||(status==="OPEN"&&second))throw Error("Invalid market participants");
  if(!ledger&&(owner?(owner!==first&&owner!==second):status!=="OPEN"))throw Error("Unexpected market row");
  if(order){const goods=item(v[4]);if(filter&&goods!==filter)throw Error("Unexpected market filter");return {id:n,status,buyer:first,seller:second,item:goods,quantity:number(v[5],1,100),reward:number(v[6],1,100000),deadline:number(v[7],1,Number.MAX_SAFE_INTEGER)};}
  const give=item(v[4]),want=item(v[6]);if(give===want||(filter&&give!==filter&&want!==filter))throw Error("Unexpected barter filter");
  return {id:n,status,maker:first,taker:second,give,giveQty:number(v[5],1,100),want,wantQty:number(v[7],1,100),deadline:number(v[8],1,Number.MAX_SAFE_INTEGER)};
 });
 if(ledger&&(rows.some((r,i)=>r.id!==start+i)||(next!==0&&rows.length!==limit)))throw Error("Noncontiguous ledger page");
 return {next,rows};
}
// Cache is bounded per process, not a durable indexer. Reads are coalesced,
// errors are never cached, and the chain remains the only settlement authority.
export function createMarketReader({fetcher=fetch,clock=Date.now,ttl=3000,maxEntries=128,maxPending=16}={}){
 ttl=number(ttl,1,10000);maxEntries=number(maxEntries,1,1024);maxPending=number(maxPending,1,64);
 const cache=new Map(),pending=new Map();let networkUntil=0,networkPending=null;
 async function rpc(method,params={}){
  const url=new URL(GNO_RPC+"/"+method);for(const [key,value] of Object.entries(params))url.searchParams.set(key,value);
  const response=await fetcher(url,{cache:"no-store",signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Error("Onyx market RPC unavailable");const body=await response.json();if(body.error||!body.result)throw Error("Onyx market RPC failed");return body.result;
 }
 async function checkNetwork(){
  if(networkUntil>clock())return;
  if(!networkPending)networkPending=(async()=>{const s=await rpc("status");if(s.node_info?.network!==GNO_CHAIN_ID||s.sync_info?.catching_up!==false)throw Error("Wrong or unsynced Onyx network");networkUntil=clock()+ttl;})().finally(()=>{networkPending=null;});
  await networkPending;
 }
 async function read(input){
  const request=pageRequest(input),key=request.expression,entry=cache.get(key);
  if(entry&&entry.until>clock()){cache.delete(key);cache.set(key,entry);return structuredClone(entry.value);}
  if(entry)cache.delete(key);
  if(pending.has(key))return structuredClone(await pending.get(key));
  if(pending.size>=maxPending)throw Error("Market reader busy");
  const task=(async()=>{
   await checkNetwork();
   const data="0x"+Buffer.from(key).toString("hex");
   const result=await rpc("abci_query",{path:JSON.stringify("vm/qeval"),data}),base=result.response?.ResponseBase;
   if(!base||base.Error!==null||typeof base.Data!=="string")throw Error("World full market query failed");
   const raw=new TextDecoder("utf-8",{fatal:true}).decode(Buffer.from(base.Data,"base64"));
   const value=parseMarketPage(raw,request);
   cache.set(key,{until:clock()+ttl,value});while(cache.size>maxEntries)cache.delete(cache.keys().next().value);
   return value;
  })();pending.set(key,task);
  try{return structuredClone(await task);}finally{pending.delete(key);}
 }
 return Object.freeze({read});
}
