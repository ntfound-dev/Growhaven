import {createHash} from "node:crypto";
export const TTL=25000,MAX_VISITORS=40,DEFAULT_ROOMS=64,MAX_ROOMS=32768;
// Room count is deployment configuration, never a client-selected key.
export function parseRoomCount(value=DEFAULT_ROOMS){
 const n=typeof value==='number'?value:/^[1-9][0-9]{0,4}$/.test(value)?Number(value):NaN;
 if(!Number.isInteger(n)||n<1||n>MAX_ROOMS)throw Error('Invalid village room count');return n;
}
export function presenceRoom(token,roomCount=DEFAULT_ROOMS){
 if(typeof token!=='string'||!/^[0-9a-f]{64}$/.test(token))throw Error('Invalid visitor token');
 const count=parseRoomCount(roomCount),hash=createHash('sha256').update(token).digest();
 return {id:hash.toString('hex'),room:hash.readUInt32BE(0)%count};
}
export function roomKeys(namespace,room){
 // The hash tag co-locates both keys on Redis Cluster without a global hot key.
 const prefix=namespace+':{village-'+room+'}';return [prefix+':expiry',prefix+':position'];
}
export const UPDATE_SCRIPT=`
local now=tonumber(ARGV[1])
local id=ARGV[2]
local op=ARGV[3]
local ttl=tonumber(ARGV[4])
local cap=tonumber(ARGV[5])
local stale=redis.call("ZRANGEBYSCORE",KEYS[1],"-inf",now)
for _,v in ipairs(stale) do redis.call("HDEL",KEYS[2],v) end
redis.call("ZREMRANGEBYSCORE",KEYS[1],"-inf",now)
if op=="leave" then
 redis.call("ZREM",KEYS[1],id)
 redis.call("HDEL",KEYS[2],id)
 return {"left"}
end
local previous=redis.call("ZSCORE",KEYS[1],id)
if previous and tonumber(previous)-ttl+3000>now then return {"rate"} end
if not previous and redis.call("ZCARD",KEYS[1])>=cap then return {"full"} end
redis.call("ZADD",KEYS[1],now+ttl,id)
redis.call("HSET",KEYS[2],id,ARGV[6])
redis.call("PEXPIRE",KEYS[1],ttl+5000)
redis.call("PEXPIRE",KEYS[2],ttl+5000)
local out={"ok"}
for _,v in ipairs(redis.call("ZRANGE",KEYS[1],0,cap-1)) do
 if v~=id then
  local pos=redis.call("HGET",KEYS[2],v)
  if pos then table.insert(out,v);table.insert(out,pos) end
 end
end
return out
`;
function validCoordinate(n){return typeof n==="number"&&Number.isFinite(n)&&n>=-11&&n<=11;}
export function presenceCommand(input,{now=Date.now(),namespace="growhaven:presence:production",roomCount=DEFAULT_ROOMS}={}){
 if(!input||typeof input!=="object"||Array.isArray(input)||typeof input.token!=="string"||!/^[0-9a-f]{64}$/.test(input.token)||!["update","leave"].includes(input.op))throw Error("Invalid visitor request");
 const {id,room}=presenceRoom(input.token,roomCount);
 let pos="";
 if(input.op==="update"){if(!validCoordinate(input.x)||!validCoordinate(input.z))throw Error("Invalid position");pos=JSON.stringify([Math.round(input.x*2)/2,Math.round(input.z*2)/2]);}
 return ["EVAL",UPDATE_SCRIPT,2,...roomKeys(namespace,room),now,id,input.op,TTL,MAX_VISITORS,pos];
}
export function parsePresence(result){
 if(!Array.isArray(result)||!["ok","left","rate","full"].includes(result[0]))throw Error("Invalid presence store response");
 if(result[0]!=="ok"){if(result.length!==1)throw Error("Invalid presence result");return {state:result[0],visitors:[]};}
 if(result.length%2!==1||result.length>MAX_VISITORS*2-1)throw Error("Invalid visitor count");
 const visitors=[],seen=new Set();
 for(let i=1;i<result.length;i+=2){const id=result[i],p=JSON.parse(result[i+1]);if(typeof id!=="string"||!/^[0-9a-f]{64}$/.test(id)||seen.has(id)||!Array.isArray(p)||p.length!==2||!p.every(validCoordinate))throw Error("Invalid visitor data");seen.add(id);visitors.push({id,x:p[0],z:p[1]});}
 return {state:"ok",visitors};
}
export function createRedisRest({url,token,fetcher=fetch}={}){
 if(!url||!token)return null;
 const endpoint=new URL(url);
 if(endpoint.protocol!=="https:"||endpoint.username||endpoint.password||endpoint.pathname!=="/"||endpoint.search||endpoint.hash)throw Error("Invalid Redis configuration");
 return async command=>{
  const res=await fetcher(endpoint.origin,{method:"POST",headers:{"Authorization":"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify(command),signal:AbortSignal.timeout(4000)});
  if(!res.ok)throw Error("Presence store unavailable");const json=await res.json();if(json.error)throw Error("Presence store unavailable");return json.result;
 };
}
