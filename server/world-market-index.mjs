// Persistent read-side index. The chain is the sole settlement authority.
// One bounded sync step; no user-triggered scan or signing. Each kind has a
// separate checkpoint and CAS revision. All keys share a Redis Cluster tag.
import {validAddress} from "../gno3d/chain/gno-rpc.mjs";
import {pageRequest,parseMarketPage,TRADE_ITEMS} from "./world-market-reader.mjs";
const MAX_ID=1000000000, PAGE=25, REFRESH=4;
// Revalidate stored and incoming rows at the trust boundary using the same
// strict schema as the chain reader. Reject unexpected fields and types.
function validatedRow(kind,row,id){
 if(!row||typeof row!=="object"||Array.isArray(row)||row.id!==id)throw Error("Invalid index row");
 const fields=kind==="orders"?["id","status","buyer","seller","item","quantity","reward","deadline"]:["id","status","maker","taker","give","giveQty","want","wantQty","deadline"];
 if(Object.keys(row).length!==fields.length||fields.some(k=>!Object.hasOwn(row,k)||!["string","number"].includes(typeof row[k])||/[|,\\\"\r\n]/.test(String(row[k]))))throw Error("Invalid index row fields");
 const checked=parseMarketPage('("v1|0|'+fields.map(k=>row[k]).join(",")+'" string)',{kind,start:id,limit:1,ledger:true}).rows[0];
 if(fields.some(k=>checked[k]!==row[k]))throw Error("Invalid index row types");return checked;
}
const integer=(v,min,max)=>{if(typeof v==="string"&&/^\d+$/.test(v))v=Number(v);if(!Number.isSafeInteger(v)||v<min||v>max)throw Error("Invalid index integer");return v;};
function keys(namespace,kind){
 if(!/^[a-zA-Z0-9:_-]{1,100}$/.test(namespace)||!["orders","barters"].includes(kind))throw Error("Invalid index namespace");
 const root=namespace+":{"+kind+"}";
 return ["meta","rows","open","due","owners","items"].map(k=>root+":"+k);
}
const APPLY=`
-- Redis scripts are isolated, but a runtime error does not undo writes.
-- Check every key type and decode every old row before first mutation.
local types={"hash","hash","zset","zset","zset","zset"}
for i=1,6 do
 local typ=redis.call("TYPE",KEYS[i]).ok
 if typ~="none" and typ~=types[i] then return -1 end
end
local revision=tonumber(redis.call("HGET",KEYS[1],"revision") or "0")
local cursor=tonumber(redis.call("HGET",KEYS[1],"cursor") or "1")
if revision~=tonumber(ARGV[1]) or cursor~=tonumber(ARGV[2]) then return 0 end
local nextCursor=tonumber(ARGV[3])
local now=tonumber(ARGV[4])
local rows=cjson.decode(ARGV[5])
local kind=ARGV[6]
local function padded(id) return string.format("%010d",id) end
local function members(row)
 local people={};local items={}
 if kind=="orders" then
  people={row.buyer,row.seller};items={row.item}
 else
  people={row.maker,row.taker};items={row.give,row.want}
 end
 return people,items
end
local oldRows={}
for i,row in ipairs(rows) do
 local old=redis.call("HGET",KEYS[2],tostring(row.id))
 if old then
  local ok,decoded=pcall(cjson.decode,old)
  if not ok or type(decoded)~="table" or decoded.id~=row.id then return -1 end
  local p,it=members(decoded)
  local n=kind=="orders" and 1 or 2
  for j=1,2 do if type(p[j])~="string" then return -1 end end
  for j=1,n do if type(it[j])~="string" then return -1 end end
  oldRows[i]=decoded
 end
end
for i,row in ipairs(rows) do
 local id=tostring(row.id)
 local suffix=":"..padded(row.id)
 local old=oldRows[i]
 if old then
  local p,it=members(old)
  for _,a in ipairs(p) do if a~="" then redis.call("ZREM",KEYS[5],a..suffix) end end
  for _,v in ipairs(it) do redis.call("ZREM",KEYS[6],v..suffix) end
 end
 redis.call("HSET",KEYS[2],id,cjson.encode(row))
 local p,it=members(row)
 for _,a in ipairs(p) do if a~="" then redis.call("ZADD",KEYS[5],0,a..suffix) end end
 redis.call("ZREM",KEYS[3],id)
 redis.call("ZREM",KEYS[4],padded(row.id))
 if row.status=="OPEN" and row.deadline>math.floor(now/1000) then
  redis.call("ZADD",KEYS[3],row.id,id)
  for _,v in ipairs(it) do redis.call("ZADD",KEYS[6],0,v..suffix) end
 end
 if row.status=="OPEN" or row.status=="ACCEPTED" then
  redis.call("ZADD",KEYS[4],now+30000,padded(row.id))
 end
end
redis.call("HSET",KEYS[1],"revision",revision+1,"cursor",nextCursor,"updatedAt",now)
return 1
`;
// No global scan. Cursor is the next unseen ID even at the current tail.
// CAS rejects competing workers and prevents checkpoint regression.
export function createMarketIndex({redis,reader,namespace="growhaven:onyx:world_full:index:v1",clock=Date.now}={}){
 if(typeof redis!=="function"||typeof reader?.read!=="function")throw Error("Missing market index dependencies");
 async function checkpoint(kind){
  const k=keys(namespace,kind),v=await redis(["HMGET",k[0],"revision","cursor","updatedAt"]);
  if(!Array.isArray(v)||v.length!==3)throw Error("Invalid index checkpoint");
  if(v.every(x=>x===null))return {revision:0,cursor:1,updatedAt:0};
  return {revision:integer(v[0],0,Number.MAX_SAFE_INTEGER-1),cursor:integer(v[1],1,MAX_ID+1),updatedAt:integer(v[2],0,Number.MAX_SAFE_INTEGER)};
 }
 async function sync(kind){
  const k=keys(namespace,kind),c=await checkpoint(kind),now=integer(clock(),0,Number.MAX_SAFE_INTEGER);
  const due=await redis(["ZRANGEBYSCORE",k[3],"-inf",now,"LIMIT",0,REFRESH]);
  if(!Array.isArray(due)||due.length>REFRESH)throw Error("Invalid refresh queue");
  const ids=due.map(x=>integer(x,1,MAX_ID));if(new Set(ids).size!==ids.length||ids.some(x=>x>=c.cursor))throw Error("Invalid indexed ID");
  const page=c.cursor>MAX_ID?{next:0,rows:[]}:await reader.read(pageRequest({kind,start:c.cursor,limit:PAGE,ledger:true}));
  if(!Array.isArray(page.rows)||page.rows.length>PAGE||page.rows.some((r,i)=>r.id!==c.cursor+i)||page.next!==0&&(page.next!==c.cursor+PAGE||page.rows.length!==PAGE))throw Error("Invalid new ledger page");
  const refresh=await Promise.all(ids.map(async id=>{const p=await reader.read(pageRequest({kind,start:id,limit:1,ledger:true}));if(p.rows.length!==1||p.rows[0].id!==id)throw Error("Indexed record missing on chain");return p.rows[0];}));
  const rows=[...page.rows,...refresh].map(r=>validatedRow(kind,r,r?.id)),next=c.cursor+page.rows.length;
  if(next>MAX_ID+1)throw Error("Invalid checkpoint advance");
  if(!rows.length)return {applied:false,reason:"idle",cursor:c.cursor,created:0,refreshed:0};
  const applied=await redis(["EVAL",APPLY,6,...k,c.revision,c.cursor,next,now,JSON.stringify(rows),kind]);
  if(applied===-1)throw Error("Corrupt index storage; rebuild required");
  if(applied!==0&&applied!==1)throw Error("Invalid index commit");
  return {applied:applied===1,reason:applied===1?"committed":"conflict",cursor:applied===1?next:c.cursor,created:page.rows.length,refreshed:refresh.length};
 }
 async function list({kind,owner="",item="",after=0,limit=25}={}){
  const k=keys(namespace,kind);after=integer(after,0,MAX_ID);limit=integer(limit,1,PAGE);
  if(owner&&!validAddress(owner)||item&&!TRADE_ITEMS.includes(item)||owner&&item)throw Error("Invalid index filter");
  const c=await checkpoint(kind);
  let ids;
  if(owner||item){
   const prefix=(owner||item)+":";
   const members=await redis(["ZRANGEBYLEX",owner?k[4]:k[5],"("+prefix+String(after).padStart(10,"0"),"["+prefix+"9999999999","LIMIT",0,limit]);
   if(!Array.isArray(members)||members.length>limit||members.some(v=>typeof v!=="string"||!v.startsWith(prefix)||!/^\d{10}$/.test(v.slice(prefix.length))))throw Error("Invalid index membership");
   ids=members.map(v=>integer(v.slice(prefix.length),1,MAX_ID));
  }else{
   const v=await redis(["ZRANGEBYSCORE",k[2],"("+after,"+inf","LIMIT",0,limit]);
   if(!Array.isArray(v)||v.length>limit)throw Error("Invalid open index");
   ids=v.map(x=>integer(x,1,MAX_ID));
  }
  if(ids.some((id,i)=>id<=(i?ids[i-1]:after)))throw Error("Invalid index ordering");
  const values=ids.length?await redis(["HMGET",k[1],...ids]):[];
  if(!Array.isArray(values)||values.length!==ids.length||values.some(v=>typeof v!=="string"))throw Error("Missing index row");
  const now=Math.floor(clock()/1000);
  const rows=values.map((v,i)=>{return validatedRow(kind,JSON.parse(v),ids[i]);}).filter(row=>{
   if(owner)return kind==="orders"?(row.buyer===owner||row.seller===owner):(row.maker===owner||row.taker===owner);
   if(row.status!=="OPEN"||row.deadline<=now)return false;
   return !item||(kind==="orders"?row.item===item:row.give===item||row.want===item);
  });
  const end=await checkpoint(kind);if(end.revision!==c.revision)throw Error("Index changed; retry");
  return {source:"indexed",authoritative:false,checkpoint:c,next:ids.length===limit?ids.at(-1):0,rows};
 }
 return Object.freeze({sync,list,checkpoint});
}
