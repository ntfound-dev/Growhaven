import {chatText,validChat,validChatAuthor} from "../app/village/chat-protocol.mjs";
import {validPresenceAppearance} from "../app/player/presence-appearance.mjs";
import {createHash,createHmac} from "node:crypto";
import {isIP} from "node:net";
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
local position=cjson.decode(ARGV[6])
local encoded=ARGV[6]
local old=redis.call("HGET",KEYS[2],id)
if old and not position[4] then
 local last=cjson.decode(old)
 if last[4] and last[4][1]+12000>now then
  if not position[3] then position[3]=false end
  position[4]=last[4]
  encoded=cjson.encode(position)
 end
end
redis.call("HSET",KEYS[2],id,encoded)
redis.call("PEXPIRE",KEYS[1],ttl+5000)
redis.call("PEXPIRE",KEYS[2],ttl+5000)
local out={"ok"}
for _,v in ipairs(redis.call("ZRANGE",KEYS[1],0,cap-1)) do
 if v~=id then
  local pos=redis.call("HGET",KEYS[2],v)
  if pos then
   local p=cjson.decode(pos)
   if p[4] and p[4][1]+12000<=now then
    p[4]=nil
    if p[3]==cjson.null or p[3]==false then p[3]=nil end
    pos=cjson.encode(p)
   end
   table.insert(out,v);table.insert(out,pos)
  end
 end
end
return out
`;
function validCoordinate(n){return typeof n==="number"&&Number.isFinite(n)&&n>=-11&&n<=11;}
export function presenceCommand(input,{now=Date.now(),namespace="growhaven:presence:production",roomCount=DEFAULT_ROOMS,assignedRoom=null,chatAuthor=null}={}){
 if(!input||typeof input!=="object"||Array.isArray(input)||typeof input.token!=="string"||!/^[0-9a-f]{64}$/.test(input.token)||!["update","leave"].includes(input.op))throw Error("Invalid visitor request");
 const {id,room:home}=presenceRoom(input.token,roomCount);
 const room=assignedRoom??home;if(!Number.isInteger(room)||room<0||room>=roomCount)throw Error("Invalid assigned room");
 let pos="";
 if(input.op==="update"){if(!validCoordinate(input.x)||!validCoordinate(input.z))throw Error("Invalid position");const position=[Math.round(input.x*2)/2,Math.round(input.z*2)/2];if(input.appearance!==undefined){if(input.world!=="v015"||!validPresenceAppearance(input.appearance))throw Error("Invalid visitor appearance");position.push(input.appearance);}if(input.chat!==undefined){const text=chatText(input.chat);if(!text)throw Error("Invalid chat");if(position.length===2)position.push(null);if(chatAuthor!==null&&(!["v013","v015"].includes(input.world)||!validChatAuthor(chatAuthor)))throw Error("Invalid chat author");position.push([now,text,...(chatAuthor?[chatAuthor]:[])]);}pos=JSON.stringify(position);}
 return ["EVAL",UPDATE_SCRIPT,2,...roomKeys(namespace,room),now,id,input.op,TTL,MAX_VISITORS,pos];
}
function invalidSnapshot(code){throw Object.assign(Error("Invalid presence store response"),{redisCode:code});}
export function parsePresence(result){
 if(!Array.isArray(result)||!["ok","left","rate","full"].includes(result[0]))invalidSnapshot("snapshot-envelope");
 if(result[0]!=="ok"){if(result.length!==1)invalidSnapshot("snapshot-envelope");return {state:result[0],visitors:[]};}
 if(result.length%2!==1||result.length>MAX_VISITORS*2-1)invalidSnapshot("snapshot-count");
 const visitors=[],seen=new Set();
 for(let i=1;i<result.length;i+=2){
  const id=result[i],raw=result[i+1];
  if(typeof id!=="string"||!/^[0-9a-f]{64}$/.test(id)||seen.has(id))invalidSnapshot("snapshot-id");
  // Redis TCP returns JSON text; a JSON REST adapter may already decode it.
  // Validate the same tuple either way. False is an explicit internal no-appearance marker for Lua chat retention.
  let p;try{p=typeof raw==="string"?JSON.parse(raw):raw;}catch{invalidSnapshot("snapshot-json");}
  if(!Array.isArray(p)||![2,3,4].includes(p.length))invalidSnapshot("snapshot-shape");
  if(!p.slice(0,2).every(validCoordinate))invalidSnapshot("snapshot-position");
  const appearance=p[2],hasChat=p.length===4;
  if(p.length===3&&!validPresenceAppearance(appearance)||hasChat&&appearance!==null&&appearance!==false&&!validPresenceAppearance(appearance))invalidSnapshot("snapshot-appearance");
  if(hasChat&&!validChat(p[3]))invalidSnapshot("snapshot-chat");
  seen.add(id);visitors.push({id,x:p[0],z:p[1],...(appearance?{appearance}:{}),...(hasChat?{chat:p[3]}:{})});
 }
 return {state:"ok",visitors};
}
export function createRedisRest({url,token,fetcher=fetch}={}){
 if(!url||!token)return null;
 const endpoint=new URL(url);
 if(endpoint.protocol!=="https:"||endpoint.username||endpoint.password||endpoint.pathname!=="/"||endpoint.search||endpoint.hash)throw Error("Invalid Redis configuration");
 return async command=>{
  const res=await fetcher(endpoint.origin,{method:"POST",headers:{"Authorization":"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify(command),signal:AbortSignal.timeout(4000)});
  // Keep diagnostic metadata categorical: never include upstream bodies, commands or credentials.
  let json;try{json=await res.json();}catch{throw Object.assign(Error("Presence store unavailable"),{redisCode:"invalid-json"});}
  if(!res.ok||json?.error){
   const upstream=typeof json?.error==="string"?json.error:"";
   const redisCode=/cjson|lua.*json|json.*lua/i.test(upstream)?"lua-json":/script|eval|lua/i.test(upstream)?"lua":res.status===401||res.status===403?"authorization":res.status===429?"quota":!res.ok?"http-"+res.status:"command";
   throw Object.assign(Error("Presence store unavailable"),{redisCode});
  }
  return json.result;
 };
}


// A short-lived source limiter is a second guard, not an identity proof.
// Only trust the platform-supplied source header on the Vercel deployment.
export const SOURCE_WINDOW_MS=60000,SOURCE_REQUEST_LIMIT=360,SOURCE_SESSION_LIMIT=24;
export function presenceSourceBucket(ip){
 if(typeof ip!=="string"||ip.length>64||ip.includes("%"))throw Error("Invalid source address");
 const version=isIP(ip);if(version===4)return ip;if(version!==6)throw Error("Invalid source address");
 // URL canonicalizes compressed and IPv4-mapped IPv6 spellings.
 const normalized=new URL("http://["+ip+"]/").hostname.slice(1,-1);
 const [left,right]=normalized.split("::"),a=left?left.split(":"):[],b=right?right.split(":"):[];
 const groups=right===undefined?a:[...a,...Array(8-a.length-b.length).fill("0"),...b];
 const nums=groups.map(x=>parseInt(x,16));
 if(nums.length!==8||nums.some(x=>!Number.isInteger(x)||x<0||x>65535))throw Error("Invalid source address");
 if(nums.slice(0,5).every(x=>x===0)&&nums[5]===65535)return [nums[6]>>8,nums[6]&255,nums[7]>>8,nums[7]&255].join(".");
 return nums.slice(0,4).map(x=>x.toString(16)).join(":")+"/64";
}
export function sourceRateKey(namespace,ip,secret){
 if(typeof secret!=="string"||secret.length<16)throw Error("Missing source rate secret");
 if(!/^growhaven:presence:(production|preview)$/.test(namespace))throw Error("Invalid presence namespace");
 const hash=createHmac("sha256",secret).update("growhaven-presence-rate:v1:"+namespace+":"+presenceSourceBucket(ip)).digest("hex");
 return namespace+":source-rate:"+hash;
}
export const SOURCE_RATE_SCRIPT=`
local requests=tonumber(redis.call("HGET",KEYS[1],"requests") or "0")
local sessions=tonumber(redis.call("HGET",KEYS[1],"sessions") or "0")
local known=redis.call("HEXISTS",KEYS[1],ARGV[1])
if requests>=tonumber(ARGV[2]) or (known==0 and sessions>=tonumber(ARGV[3])) then return 0 end
redis.call("HINCRBY",KEYS[1],"requests",1)
if known==0 then
 redis.call("HSET",KEYS[1],ARGV[1],1)
 redis.call("HINCRBY",KEYS[1],"sessions",1)
end
if redis.call("PTTL",KEYS[1])<0 then redis.call("PEXPIRE",KEYS[1],ARGV[4]) end
return 1
`;
export function sourceRateCommand({namespace,ip,secret,token}){
 const {id}=presenceRoom(token,1);
 return ["EVAL",SOURCE_RATE_SCRIPT,1,sourceRateKey(namespace,ip,secret),id,SOURCE_REQUEST_LIMIT,SOURCE_SESSION_LIMIT,SOURCE_WINDOW_MS];
}

// Fixed release worlds only; never accept arbitrary Redis namespaces.
export function presenceNamespace(environment,world){
 if(!["production","preview"].includes(environment)||!["legacy","v012","v013","v015"].includes(world))throw Error("Invalid presence scope");
 return "growhaven:presence:"+environment+(world==="legacy"?"":":"+world);
}

// Estate rooms are anonymous guest-only spaces, never proof of host identity.
// Derive the key from the validated public property owner, not a client key.
export function estatePresenceNamespace(environment,world,owner){
 if(world!=="v015"||typeof owner!=="string"||!/^g1[02-9ac-hj-np-z]{38}$/.test(owner))throw Error("Invalid estate presence scope");
 return presenceNamespace(environment,world)+":estate:"+createHash("sha256").update(owner).digest("hex");
}

// Vercel Marketplace supplies KV_REST_API_*; standalone Upstash uses
// UPSTASH_REDIS_REST_*. Never mix credential pairs or use read-only tokens.
export function presenceRedisConfig(env=process.env){
 for(const [url,token] of [[env.UPSTASH_REDIS_REST_URL,env.UPSTASH_REDIS_REST_TOKEN],[env.KV_REST_API_URL,env.KV_REST_API_TOKEN]]){
  if(url!==undefined||token!==undefined){
   if(typeof url!=="string"||!url.trim()||typeof token!=="string"||!token.trim())throw Error("Incomplete Redis configuration");
   return {url,token};
  }
 }
 return null;
}
export function createPresenceStore(env=process.env,fetcher=fetch){
 const config=presenceRedisConfig(env);return config?createRedisRest({...config,fetcher}):null;
}
