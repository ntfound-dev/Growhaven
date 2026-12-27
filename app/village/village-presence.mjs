import {chatMessageKey,selectedChatMessage} from "./chat-selection.mjs";
import {createChatBlocks} from "./chat-blocks.mjs";
import {chatText,validChat} from "./chat-protocol.mjs";
import {validPresenceAppearance} from "../player/presence-appearance.mjs";
// Opt-in, anonymous presence only. Transient chat only; no wallet, persistent identity or economic authority.
export function createPresence({send=async body=>{
 const response=await fetch("/api/village-presence",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(4500),keepalive:body.op==="leave"});
 const value=await response.json();if(!response.ok)throw Error(value.error??"Village presence busy");return value;
},makeToken=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,"0")).join(""),onStatus=()=>{},onVisitors=()=>{},onChat=()=>{},identityWallet=()=>null,world="legacy",estateOwner=null,transport=null}={}){
 if(!["legacy","v012","v013","v015"].includes(world))throw Error("Invalid village world");
 if(estateOwner!==null&&(world!=="v015"||typeof estateOwner!=="string"||!/^g1[02-9ac-hj-np-z]{38}$/.test(estateOwner)))throw Error("Invalid estate presence scope");
 if(transport&&(world!=="v013"||estateOwner!==null))throw Error("Local realtime scope unavailable");
 const request=transport?body=>transport.send(body):send;
 const scoped=body=>request(world==="legacy"?body:{...body,world,...(estateOwner!==null?{estateOwner}:{})});
 let token=null,inflight=false,reporting=false,nextAt=0,generation=0,roomTicket=null,queuedChat=null,latest=[],assignedRoom=null,admitted=false,retries=0;
 let storage;try{storage=globalThis.localStorage;}catch{}const blocks=createChatBlocks(world,{storage});
 function publish(){onVisitors(latest.map(v=>blocks.blocked(v)?{...v,chat:undefined,chatBlocked:true}:v));}
 function acceptEvent(event){
  if(!token||assignedRoom===null||event?.world!==world||event.room!==assignedRoom)return;
  if(event.type==="peer-left"&&typeof event.id==="string"&&/^[a-f0-9]{64}$/.test(event.id)){latest=latest.filter(v=>v.id!==event.id);publish();return;}
  const v=event.visitor;if(event.type!=="peer-update"||!v||typeof v.id!=="string"||! /^[a-f0-9]{64}$/.test(v.id)||![v.x,v.z].every(n=>typeof n==="number"&&Number.isFinite(n)&&Math.abs(n)<=11)||v.chat!==undefined&&!validChat(v.chat))return;
  const index=latest.findIndex(peer=>peer.id===v.id);if(index<0&&latest.length>=39)return;
  const evidence=v.reportEvidence,validEvidence=typeof evidence==="string"&&evidence.length<=2400&&/^[A-Za-z0-9_-]+\.[a-f0-9]{64}$/.test(evidence);
  const next={id:v.id,x:v.x,z:v.z,...(v.chat?{chat:v.chat,...(validEvidence?{reportEvidence:evidence}:{})}:index>=0&&latest[index].chat?{chat:latest[index].chat,...(latest[index].reportEvidence?{reportEvidence:latest[index].reportEvidence}:{})}:{})};
  if(index<0)latest=[...latest,next];else latest=latest.map((peer,i)=>i===index?next:peer);publish();
 }
 transport?.onEvent(acceptEvent);
 function stop(notify=true){
  const old=token,ticket=roomTicket;token=null;roomTicket=null;queuedChat=null;generation++;nextAt=0;assignedRoom=null;admitted=false;retries=0;latest=[];onVisitors([]);onChat(null);
  if(old){if(transport&&(inflight||reporting))transport.close();else if(transport){void scoped({op:"leave",token:old,...(ticket?{roomTicket:ticket}:{})}).catch(()=>{});}else void Promise.resolve().then(()=>scoped({op:"leave",token:old,...(ticket?{roomTicket:ticket}:{})})).catch(()=>{});}
  if(notify)onStatus("Playing solo. You can rejoin anytime.");
 }
 function start(){if(token)return;token=makeToken();generation++;nextAt=0;onStatus("Joining shared village…");}
 async function tick(x,z,now=performance.now(),appearance){
  if(!token||inflight||transport&&reporting||now<nextAt)return;
  const current=token,stamp=generation,message=queuedChat;queuedChat=null;inflight=true;nextAt=now+5000;
  try{
   if(typeof appearance==="function")appearance=world==="v015"?appearance():undefined;
   const data=await scoped({op:"update",token:current,x,z,...(roomTicket?{roomTicket}:{}),...(message?{chat:message.text,...(message.wallet?{identityWallet:message.wallet}:{})}:{}),...(world==="v015"&&validPresenceAppearance(appearance)?{appearance}:{})});
   if(stamp!==generation)return;
   if(data?.state!=="ok"||!Array.isArray(data.visitors)||data.visitors.length>39)throw Error("Invalid presence response");
   const seen=new Set();
   for(const v of data.visitors){if(!/^[0-9a-f]{64}$/.test(v.id)||seen.has(v.id)||![v.x,v.z].every(n=>typeof n==="number"&&Number.isFinite(n)&&Math.abs(n)<=11))throw Error("Invalid visitor");if(v.appearance!==undefined&&(world!=="v015"||!validPresenceAppearance(v.appearance)))throw Error("Invalid visitor appearance");if(v.chat!==undefined&&!validChat(v.chat))throw Error("Invalid chat");if(v.reportEvidence!==undefined&&(typeof v.reportEvidence!=="string"||v.reportEvidence.length>2400||!/^[A-Za-z0-9_-]+\.[a-f0-9]{64}$/.test(v.reportEvidence)))throw Error("Invalid report evidence");seen.add(v.id);}
   if(data.room!==undefined&&(!Number.isInteger(data.room)||!Number.isInteger(data.roomCount)||data.room<0||data.room>=data.roomCount||data.roomCount>32768))throw Error("Invalid village room");
   if(data.roomTicket!==undefined){if(typeof data.roomTicket!=="string"||!/^\d{1,5}\.[a-f0-9]{64}$/.test(data.roomTicket))throw Error("Invalid room assignment");roomTicket=data.roomTicket;}
   if(message&&!data.chatRejected){if(data.sentChat!==undefined&&!validChat(data.sentChat))throw Error("Invalid sent chat");if(message.wallet&&!data.sentChat?.[2])throw Error("Verified chat unavailable");onChat(data.sentChat??[Date.now(),message.text]);}
   const roomLabel=estateOwner!==null?"Shared estate guests":data.room===undefined?"Shared village":"Village "+(data.room+1);
   assignedRoom=data.room??null;admitted=true;retries=0;latest=data.visitors;publish();onStatus(data.chatRejected?"Chat temporarily unavailable · "+roomLabel:roomLabel+" · "+data.visitors.length+" other visitor"+(data.visitors.length===1?"":"s"));
  }catch(e){if(stamp===generation){
    if(transport&&admitted&&e?.retryable===true&&retries<3){
     const delay=5000*2**retries;retries++;nextAt=now+delay;assignedRoom=null;latest=[];queuedChat=null;transport.close();onVisitors([]);onChat(null);onStatus("Reconnecting ("+retries+"/3)"+(message?" · Chat delivery uncertain":""));
    }else{stop(false);onStatus(e.message+" · Solo mode");}
   }}
  finally{inflight=false;}
 }
 return {start,stop,tick,active:()=>!!token,chatPeers:()=>latest.filter(v=>v.chat&&!blocks.blocked(v)),blockChat(id,key=null){const v=latest.find(p=>p.id===id);if(!v||key!==null&&chatMessageKey(v)!==key||!blocks.block(v))return false;publish();return true;},clearChatBlocks(){blocks.clear();publish();},blockedCount:()=>blocks.count(),async reportChat(key,reason){const v=selectedChatMessage(latest,key);if(!token||!v?.reportEvidence||blocks.blocked(v)||reporting)throw Error("Reporting unavailable");if(transport){if(inflight)throw Error("Wait for the current heartbeat");reporting=true;try{const result=await scoped({op:"report",token,evidence:v.reportEvidence,reason});if(!["reported","duplicate"].includes(result.status))throw Error("Report unavailable");return result.status;}finally{reporting=false;}}const response=await fetch("/api/chat-report",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({token,evidence:v.reportEvidence,reason}),signal:AbortSignal.timeout(10000)});const result=await response.json();if(!response.ok||!["reported","duplicate"].includes(result.status))throw Error("Report unavailable");return result.status;},say(value){const text=chatText(value);if(!token||!text||queuedChat||retries>0)return false;const wallet=identityWallet();if(wallet!==null&&(!["v013","v015"].includes(world)||typeof wallet!=="string"||!/^g1[023456789acdefghjklmnpqrstuvwxyz]{38}$/.test(wallet)))return false;queuedChat={text,wallet};return true;}};
}
