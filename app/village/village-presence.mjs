import {validPresenceAppearance} from "../player/presence-appearance.mjs";
// Opt-in, anonymous presence only. No wallet, persistent identity, chat, or economic authority.
export function createPresence({send=async body=>{
 const response=await fetch("/api/village-presence",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(4500),keepalive:body.op==="leave"});
 const value=await response.json();if(!response.ok)throw Error(value.error??"Village presence busy");return value;
},makeToken=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,"0")).join(""),onStatus=()=>{},onVisitors=()=>{},world="legacy",estateOwner=null}={}){
 if(!["legacy","v012","v013","v015"].includes(world))throw Error("Invalid village world");
 if(estateOwner!==null&&(world!=="v015"||typeof estateOwner!=="string"||!/^g1[02-9ac-hj-np-z]{38}$/.test(estateOwner)))throw Error("Invalid estate presence scope");
 const scoped=body=>send(world==="legacy"?body:{...body,world,...(estateOwner!==null?{estateOwner}:{})});
 let token=null,inflight=false,nextAt=0,generation=0;
 function stop(notify=true){
  const old=token;token=null;generation++;nextAt=0;onVisitors([]);
  if(old)void Promise.resolve().then(()=>scoped({op:"leave",token:old})).catch(()=>{});
  if(notify)onStatus("Solo · presence off");
 }
 function start(){if(token)return;token=makeToken();generation++;nextAt=0;onStatus("Joining shared village…");}
 async function tick(x,z,now=performance.now(),appearance){
  if(!token||inflight||now<nextAt)return;
  const current=token,stamp=generation;inflight=true;nextAt=now+5000;
  try{
   if(typeof appearance==="function")appearance=world==="v015"?appearance():undefined;
   const data=await scoped({op:"update",token:current,x,z,...(world==="v015"&&validPresenceAppearance(appearance)?{appearance}:{})});
   if(stamp!==generation)return;
   if(data?.state!=="ok"||!Array.isArray(data.visitors)||data.visitors.length>39)throw Error("Invalid presence response");
   const seen=new Set();
   for(const v of data.visitors){if(!/^[0-9a-f]{64}$/.test(v.id)||seen.has(v.id)||![v.x,v.z].every(n=>typeof n==="number"&&Number.isFinite(n)&&Math.abs(n)<=11))throw Error("Invalid visitor");if(v.appearance!==undefined&&(world!=="v015"||!validPresenceAppearance(v.appearance)))throw Error("Invalid visitor appearance");seen.add(v.id);}
   if(data.room!==undefined&&(!Number.isInteger(data.room)||!Number.isInteger(data.roomCount)||data.room<0||data.room>=data.roomCount||data.roomCount>32768))throw Error("Invalid village room");
   const roomLabel=estateOwner!==null?"Shared estate guests":data.room===undefined?"Shared village":"Village "+(data.room+1);
   onVisitors(data.visitors);onStatus(roomLabel+" · "+data.visitors.length+" other visitor"+(data.visitors.length===1?"":"s"));
  }catch(e){if(stamp===generation){stop(false);onStatus(e.message+" · Solo mode");}}
  finally{inflight=false;}
 }
 return {start,stop,tick,active:()=>!!token};
}
