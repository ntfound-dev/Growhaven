import {reportBucket} from "./moderation-keys.mjs";
import {createHmac,timingSafeEqual} from "node:crypto";
import {validChat} from "../app/village/chat-protocol.mjs";
const HEX=/^[a-f0-9]{64}$/;
export const REPORT_TTL=120000,REPORT_RETENTION_SECONDS=604800;
export const REPORT_REASONS=Object.freeze(["harassment","hate","spam","threat","other"]);
const digest=(secret,body)=>createHmac("sha256",secret).update("growhaven-chat-report-v1:"+body).digest("hex");
function validSecret(secret){return typeof secret==="string"&&Buffer.byteLength(secret)>=32;}
export function reportEnabled(env){return env.CHAT_REPORT_ENABLED==="true"&&validSecret(env.CHAT_REPORT_SECRET);}
export function issueChatEvidence({secret,namespace,room,reporter,visitor,now}){
 if(!validSecret(secret)||!HEX.test(reporter)||!HEX.test(visitor?.id)||reporter===visitor.id||!validChat(visitor.chat)||!Number.isSafeInteger(now)||!Number.isInteger(room)||room<0||room>=32768||typeof namespace!=="string"||namespace.length>180)throw Error("Invalid report evidence");
 const body=Buffer.from(JSON.stringify({namespace,room,reporter,target:visitor.id,chat:visitor.chat,expires:now+REPORT_TTL})).toString("base64url");return body+"."+digest(secret,body);
}
export function readChatEvidence({secret,evidence,reporter,environment,now}){
 if(!validSecret(secret)||typeof evidence!=="string"||evidence.length>2400||!HEX.test(reporter))throw Error("Invalid report evidence");
 const [body,mac,...extra]=evidence.split(".");if(extra.length||!body||!HEX.test(mac??"")||!/^[A-Za-z0-9_-]+$/.test(body)||!timingSafeEqual(Buffer.from(mac,"hex"),Buffer.from(digest(secret,body),"hex")))throw Error("Invalid report evidence");
 const record=JSON.parse(Buffer.from(body,"base64url").toString("utf8"));
 if(record.reporter!==reporter||!HEX.test(record.target)||record.target===reporter||!validChat(record.chat)||!Number.isSafeInteger(record.expires)||record.expires<=now||record.expires>now+REPORT_TTL||!(record.namespace==="growhaven:presence:"+environment||record.namespace.startsWith("growhaven:presence:"+environment+":")))throw Error("Expired or invalid report evidence");
 return record;
}
// One daily hash, bounded to 1000 reports. Deduplicate by recipient, sender,
// message timestamp and room, not by reason or refreshed evidence signature.
const SAVE_SCRIPT=`
if redis.call("HEXISTS",KEYS[1],ARGV[1])==1 then return "duplicate" end
if redis.call("HLEN",KEYS[1])>=1000 then return "full" end
redis.call("HSET",KEYS[1],ARGV[1],ARGV[2])
if redis.call("TTL",KEYS[1])<0 then redis.call("EXPIRE",KEYS[1],ARGV[3]) end
return "reported"
`;
export function chatReportCommand({record,reason,secret,environment,now}){
 if(!REPORT_REASONS.includes(reason)||!validSecret(secret)||!["production","preview"].includes(environment))throw Error("Invalid report");
 const day=Math.floor(record.chat[0]/86400000),id=digest(secret,JSON.stringify([record.namespace,record.room,record.reporter,record.target,record.chat[0]]));
 return ["EVAL",SAVE_SCRIPT,1,reportBucket(environment,day),id,JSON.stringify({namespace:record.namespace,room:record.room,reporter:record.reporter,target:record.target,chat:record.chat,reason,receivedAt:now}),REPORT_RETENTION_SECONDS];
}
