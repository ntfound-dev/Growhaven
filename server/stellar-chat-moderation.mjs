import {issueChatEvidence,readChatEvidence,chatReportCommand,REPORT_REASONS} from './chat-report.mjs';
import {validChat} from '../app/village/chat-protocol.mjs';
const HEX=/^[a-f0-9]{64}$/;
const ENVIRONMENTS=new Set(['production','preview']);
const validSecret=secret=>typeof secret==='string'&&Buffer.byteLength(secret)>=32;
const secretsReady=env=>validSecret(env?.STELLAR_CHAT_REPORT_SECRET)&&validSecret(env?.STELLAR_CHAT_MODERATOR_TOKEN);
export function stellarChatEnvironment(env){return env?.VERCEL_ENV==='production'?'production':'preview';}
const validScope=(scope,environment)=>typeof scope==='string'&&ENVIRONMENTS.has(environment)&&new RegExp('^growhaven:presence:'+environment+':stellar-testnet-v1:(farmer|rancher|chef|craftsman|village)$').test(scope);
const environmentFromNamespace=namespace=>{
 const match=/^growhaven:presence:(production|preview):stellar-testnet-v1:(farmer|rancher|chef|craftsman|village)$/.exec(namespace??'');
 if(!match)throw Error('Invalid Stellar chat evidence');
 return match[1];
};
const prefix=environment=>'growhaven:stellar-moderation:{'+environment+'}:';
const fingerprint=chat=>validChat(chat)&&chat.length===2&&/^Key [a-f0-9]{16}: /.test(chat[1])?chat[1].slice(4,20):null;
const dayValid=(day,now)=>Number.isSafeInteger(day)&&day>=Math.max(0,Math.floor(now/86400000)-7)&&day<=Math.floor(now/86400000);
const bucket=(environment,day)=>prefix(environment)+'reports:'+day;
const muteKey=(environment,label)=>prefix(environment)+'mute:'+label;
// Preview stays opt-in. Production Public Village chat is on unless explicitly disabled,
// so a connected Stellar wallet can verify and speak on the live deployment.
export function stellarChatEnabled(env){
 if(env?.STELLAR_CHAT_ENABLED==='false')return false;
 if(env?.VERCEL_ENV==='production')return true;
 return env?.STELLAR_CHAT_ENABLED==='true'&&secretsReady(env);
}
export function stellarModerationEnabled(env){return stellarChatEnabled(env)&&secretsReady(env);}
export function stellarEvidence({secret,namespace,reporter,visitor,now}){
 const environment=environmentFromNamespace(namespace);
 if(!validScope(namespace,environment)||!fingerprint(visitor.chat))throw Error('Invalid Stellar chat evidence');
 return issueChatEvidence({secret,namespace,room:0,reporter,visitor,now});
}
export async function reportStellarChat({secret,evidence,reporter,namespace,reason,now,store}){
 const environment=environmentFromNamespace(namespace);
 const record=readChatEvidence({secret,evidence,reporter,environment,now});
 if(record.namespace!==namespace||!validScope(namespace,environment)||record.room!==0||!fingerprint(record.chat)||!REPORT_REASONS.includes(reason)||!dayValid(Math.floor(record.chat[0]/86400000),now))throw Error('Invalid report');
 // Reuse bounded, deduplicating Lua, but never mix Stellar and Gno report queues.
 const command=chatReportCommand({record,reason,secret,environment,now});
 command[3]=bucket(environment,Math.floor(record.chat[0]/86400000));
 return store(command);
}
function parse(raw,environment){
 const r=JSON.parse(raw);if(!validScope(r.namespace,environment)||r.room!==0||!HEX.test(r.reporter)||!HEX.test(r.target)||r.reporter===r.target||!fingerprint(r.chat)||!REPORT_REASONS.includes(r.reason)||!Number.isSafeInteger(r.receivedAt))throw Error('Invalid report record');return r;
}
export async function listStellarReports({store,environment,day,now,offset=0}){
 if(!ENVIRONMENTS.has(environment)||!dayValid(day,now)||!Number.isInteger(offset)||offset<0||offset>1000)throw Error('Invalid report page');
 const raw=await store(['HGETALL',bucket(environment,day)]),pairs=Array.isArray(raw)?raw:raw&&typeof raw==='object'?Object.entries(raw).flat():null;
 if(!pairs||pairs.length%2||pairs.length>2000)throw Error('Invalid report index');
 const rows=[];for(let i=0;i<pairs.length;i+=2){if(!HEX.test(pairs[i]))throw Error('Invalid report ID');rows.push({id:pairs[i],...parse(pairs[i+1],environment)});}
 rows.sort((a,b)=>b.receivedAt-a.receivedAt||a.id.localeCompare(b.id));return {reports:rows.slice(offset,offset+50),total:rows.length,next:offset+50<rows.length?offset+50:null};
}
const REVIEW=`
local raw=redis.call("HGET",KEYS[1],ARGV[1])
if not raw or raw~=ARGV[2] then return "changed" end
if cjson.decode(raw).review then return "reviewed" end
if #KEYS==2 and redis.call("TTL",KEYS[2])<tonumber(ARGV[4]) then redis.call("SET",KEYS[2],"1","EX",ARGV[4]) end
redis.call("HSET",KEYS[1],ARGV[1],ARGV[3])
return "reviewed"
`;
export async function reviewStellarReport({store,environment,day,now,id,decision,seconds}){
 if(!ENVIRONMENTS.has(environment)||!dayValid(day,now)||typeof id!=='string'||!HEX.test(id)||!['dismiss','mute'].includes(decision)||(decision==='mute'?![600,3600,86400].includes(seconds):seconds!==undefined))throw Error('Invalid review');
 const key=bucket(environment,day),raw=await store(['HGET',key,id]);if(raw===null)return {status:'missing'};
 const r=parse(raw,environment);if(r.review)return {status:'already-reviewed'};
 const keys=[key,...(decision==='mute'?[muteKey(environment,fingerprint(r.chat))]:[])],updated={...r,review:{decision,at:now,...(decision==='mute'?{seconds}:{})}};
 const status=await store(['EVAL',REVIEW,keys.length,...keys,id,raw,JSON.stringify(updated),seconds??0]);if(!['changed','reviewed'].includes(status))throw Error('Invalid review result');return {status};
}
export async function stellarChatMuted({store,chat,environment}){
 if(!ENVIRONMENTS.has(environment))throw Error('Invalid mute state');
 const label=fingerprint([1,chat]);if(!label)throw Error('Invalid chat label');
 const value=await store(['GET',muteKey(environment,label)]);if(value!==null&&value!=='1')throw Error('Invalid mute state');return value==='1';
}
