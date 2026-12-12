import {createHash,timingSafeEqual} from "node:crypto";
import {validChat} from "../app/village/chat-protocol.mjs";
import {reportBucket,chatMuteKeys} from "./moderation-keys.mjs";
import {REPORT_REASONS,reportEnabled} from "./chat-report.mjs";
const HEX=/^[a-f0-9]{64}$/;
export const MUTE_SECONDS=Object.freeze([600,3600,86400]);
export function moderationEnabled(env){return reportEnabled(env)&&env.CHAT_MODERATION_ENABLED==="true";}
export function moderatorAuthorized(header,secret){
 if(typeof secret!=="string"||Buffer.byteLength(secret)<32||typeof header!=="string"||header.length>1024||!header.startsWith("Bearer "))return false;
 const digest=value=>createHash("sha256").update(value).digest();
 return timingSafeEqual(digest(header.slice(7)),digest(secret));
}
function parseRecord(raw,environment){
 if(typeof raw!=="string"||raw.length>4096)throw Error("Invalid report record");
 const r=JSON.parse(raw),prefix="growhaven:presence:"+environment;
 if(typeof r.namespace!=="string"||!(r.namespace===prefix||r.namespace.startsWith(prefix+":"))||!HEX.test(r.reporter)||!HEX.test(r.target)||r.reporter===r.target||!validChat(r.chat)||!REPORT_REASONS.includes(r.reason)||!Number.isSafeInteger(r.room)||r.room<0||r.room>=32768||!Number.isSafeInteger(r.receivedAt))throw Error("Invalid report record");
 const scope=r.namespace===prefix||environment==="preview"&&/^growhaven:presence:preview:region:(apac|europe|americas)$/.test(r.namespace)?"legacy":r.namespace.slice(prefix.length+1).split(":")[0];
 chatMuteKeys(environment,scope,r.target,r.chat[2]);
 return {...r,world:scope};
}
function dayAllowed(day,now){const today=Math.floor(now/86400000);return Number.isSafeInteger(day)&&day>=Math.max(0,today-7)&&day<=today;}
export async function listChatReports({store,environment,day,now,offset=0}){
 if(!dayAllowed(day,now)||!Number.isInteger(offset)||offset<0||offset>1000)throw Error("Invalid report page");
 const raw=await store(["HGETALL",reportBucket(environment,day)]);
 // Upstash REST may return a flat array or object for HGETALL.
 const pairs=Array.isArray(raw)?raw:Array.isArray(raw?.result)?raw.result:raw&&typeof raw==="object"?Object.entries(raw).flat():null;
 if(!pairs||pairs.length%2||pairs.length>2000)throw Error("Invalid report index");
 const records=[];
 for(let i=0;i<pairs.length;i+=2){if(!HEX.test(pairs[i]))throw Error("Invalid report ID");records.push({id:pairs[i],...parseRecord(pairs[i+1],environment)});}
 records.sort((a,b)=>b.receivedAt-a.receivedAt||a.id.localeCompare(b.id));
 return {reports:records.slice(offset,offset+50),total:records.length,next:offset+50<records.length?offset+50:null};
}
// Compare the exact prior report before writing both decision and sanctions.
// Preserve a longer existing mute. The report's original retention is unchanged.
const REVIEW_SCRIPT=`
local raw=redis.call("HGET",KEYS[1],ARGV[1])
if not raw or raw~=ARGV[2] then return "changed" end
local report=cjson.decode(raw)
if report.review then return "reviewed" end
for i=2,#KEYS do
 local ttl=redis.call("TTL",KEYS[i])
 if ttl<tonumber(ARGV[4]) then redis.call("SET",KEYS[i],"1","EX",ARGV[4]) end
end
redis.call("HSET",KEYS[1],ARGV[1],ARGV[3])
return "reviewed"
`;
export async function reviewChatReport({store,environment,day,id,decision,seconds,now}){
 if(!dayAllowed(day,now)||typeof id!=="string"||!HEX.test(id)||!["dismiss","mute"].includes(decision)||(decision==="mute"?!MUTE_SECONDS.includes(seconds):seconds!==undefined))throw Error("Invalid review");
 const bucket=reportBucket(environment,day),raw=await store(["HGET",bucket,id]);
 if(raw===null)return {status:"missing"};
 const record=parseRecord(raw,environment);
 if(record.review)return {status:"already-reviewed"};
 const keys=decision==="mute"?chatMuteKeys(environment,record.world,record.target,record.chat[2]):[];
 const updated=JSON.parse(raw);updated.review={decision,at:now,...(decision==="mute"?{seconds}: {})};
 const status=await store(["EVAL",REVIEW_SCRIPT,1+keys.length,bucket,...keys,id,raw,JSON.stringify(updated),seconds??0]);
 if(!["changed","reviewed"].includes(status))throw Error("Invalid review result");
 return {status};
}
export async function chatMuted({store,environment,world,visitor,author}){
 const keys=chatMuteKeys(environment,world,visitor,author);
 const values=await store(["MGET",...keys]);
 if(!Array.isArray(values)||values.length!==keys.length||values.some(v=>v!==null&&v!=="1"))throw Error("Moderation unavailable");
 return values.some(v=>v==="1");
}
