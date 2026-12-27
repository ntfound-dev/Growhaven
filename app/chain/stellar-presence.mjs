import {stellarChatMessage} from './stellar-chat-message.mjs';
import {chatText,validChat} from '../village/chat-protocol.mjs';
const roles=['Farmer','Rancher','Chef','Craftsman','Village'];
const id=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
export function stellarWirePosition(position){
 if(!Number.isFinite(position?.x)||!Number.isFinite(position?.z))throw Error('Invalid position');
 return {x:Math.max(-19,Math.min(19,position.x))*11/31,z:Math.max(-31,Math.min(31,position.z))*11/31};
}
async function send(body){
 const response=await fetch('/api/stellar-presence',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(4500),keepalive:body.op==='leave'});
 if(!response.ok)throw Error('Shared room unavailable');return response.json();
}
// Opt-in per scene, no persistent visitor identifiers or wallet calls.
export function createStellarPresence({role,request=send,makeToken=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join(''),onVisitors=()=>{},onStatus=()=>{},onChatState=()=>{},origin=()=>globalThis.location.origin}){
 if(!roles.includes(role))throw Error('Invalid role');
 let token=null,generation=0,nextAt=0,inflight=null,enabled=false,verified=false,queued=null,authBusy=false,expires=0,latest=[],reporting=false;
 const chatState=()=>onChatState({enabled,verified,busy:authBusy});
 const leave=old=>void Promise.resolve().then(()=>request({op:'leave',token:old,role})).catch(()=>{});
 function stop(message='Playing solo. You can rejoin anytime.'){
  const old=token,flight=inflight;token=null;generation++;nextAt=0;enabled=false;verified=false;queued=null;expires=0;latest=[];chatState();onVisitors([]);onStatus(message);
  if(old){if(flight)void flight.catch(()=>{}).then(()=>leave(old));else leave(old);}
 }
 function start(){if(token)return;token=makeToken();if(!id(token)){token=null;throw Error('Invalid visitor token');}generation++;nextAt=0;onStatus(role==='Village'?'Joining Public Village…':'Joining anonymous '+role+' room…');}
 async function tick(position,now){
  if(!token||inflight||now<nextAt)return;
  if(verified&&Date.now()>=expires){verified=false;queued=null;chatState();}
  const current=token,stamp=generation,chat=queued;queued=null;nextAt=now+5000;
  const flight=Promise.resolve().then(()=>request({op:'update',token:current,role,...stellarWirePosition(position),...(chat?{chat}:{})}));inflight=flight;
  try{
   const data=await flight;if(stamp!==generation)return;
   if(data?.state!=='ok'||!Array.isArray(data.visitors)||data.visitors.length>39)throw Error('Invalid snapshot');
   const seen=new Set();for(const v of data.visitors){if(!v||!id(v.id)||seen.has(v.id)||Object.keys(v).some(k=>!['id','x','z','chat','reportEvidence'].includes(k))||v.chat!==undefined&&(!validChat(v.chat)||v.chat.length!==2||!/^Key [a-f0-9]{16}: /.test(v.chat[1]))||!Number.isFinite(v.x)||Math.abs(v.x)>7||!Number.isFinite(v.z)||Math.abs(v.z)>11)throw Error('Invalid visitor');if(v.reportEvidence!==undefined&&(!v.chat||typeof v.reportEvidence!=='string'||v.reportEvidence.length>2400||!/^[A-Za-z0-9_-]+\.[a-f0-9]{64}$/.test(v.reportEvidence)))throw Error('Invalid report evidence');seen.add(v.id);}
   enabled=data.chatEnabled===true;if(!enabled||data.chatRejected===true)verified=false;chatState();
   latest=data.visitors;onVisitors(latest);onStatus((role==='Village'?'Public Village':'Shared '+role+' room')+' · '+data.visitors.length+' other visitors');
  }catch{if(stamp===generation)stop('Shared room unavailable · Solo');}
  finally{if(inflight===flight)inflight=null;}
 }
 async function verifyChat(account,sign){
  if(!token||!enabled||authBusy)throw Error('Chat verification unavailable');
  const current=token,stamp=generation,site=origin();authBusy=true;chatState();
  try{
   const challenge=await request({op:'chat-begin',token:current,role,account});
   const fields={origin:site,role,account,nonce:challenge.nonce};
   if(stamp!==generation||challenge.message!==stellarChatMessage(fields))throw Error('Invalid challenge');
   const signature=await sign(fields);if(stamp!==generation)throw Error('Room changed');
   const result=await request({op:'chat-finish',token:current,role,nonce:fields.nonce,signature});
   if(stamp!==generation||!/^Key [a-f0-9]{16}$/.test(result.label))throw Error('Verification unavailable');
   verified=true;expires=Date.now()+900000;
  }finally{authBusy=false;chatState();}
 }
 function say(text){const clean=chatText(text);if(!token||!enabled||!verified||Date.now()>=expires||queued||!clean||Array.from(clean).length>72)return false;queued=clean;return true;}
 async function report(id,timestamp,reason){
  if(!token||!enabled||reporting||!['harassment','hate','spam','threat','other'].includes(reason))throw Error('Report unavailable');
  const visitor=latest.find(v=>v.id===id&&v.chat?.[0]===timestamp);
  if(!visitor?.reportEvidence)throw Error('Report expired');
  const stamp=generation;reporting=true;
  try{const result=await request({op:'chat-report',token,role,evidence:visitor.reportEvidence,reason});if(stamp!==generation||!['reported','duplicate'].includes(result.status))throw Error('Report unavailable');return result.status;}
  finally{reporting=false;}
 }
 return {start,stop,tick,verifyChat,say,report,active:()=>!!token,chatEnabled:()=>enabled};
}
