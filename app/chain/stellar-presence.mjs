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
export function createStellarPresence({role,request=send,makeToken=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join(''),onVisitors=()=>{},onStatus=()=>{}}){
 if(!roles.includes(role))throw Error('Invalid role');
 let token=null,generation=0,nextAt=0,inflight=null;
 const leave=old=>void Promise.resolve().then(()=>request({op:'leave',token:old,role})).catch(()=>{});
 function stop(message='Solo · presence off'){
  const old=token,flight=inflight;token=null;generation++;nextAt=0;onVisitors([]);onStatus(message);
  if(old){if(flight)void flight.catch(()=>{}).then(()=>leave(old));else leave(old);}
 }
 function start(){if(token)return;token=makeToken();if(!id(token)){token=null;throw Error('Invalid visitor token');}generation++;nextAt=0;onStatus(role==='Village'?'Joining Public Village…':'Joining anonymous '+role+' room…');}
 async function tick(position,now){
  if(!token||inflight||now<nextAt)return;
  const current=token,stamp=generation;nextAt=now+5000;
  const flight=Promise.resolve().then(()=>request({op:'update',token:current,role,...stellarWirePosition(position)}));inflight=flight;
  try{
   const data=await flight;if(stamp!==generation)return;
   if(data?.state!=='ok'||!Array.isArray(data.visitors)||data.visitors.length>39)throw Error('Invalid snapshot');
   const seen=new Set();for(const v of data.visitors){if(!v||!id(v.id)||seen.has(v.id)||Object.keys(v).length!==3||!Number.isFinite(v.x)||Math.abs(v.x)>7||!Number.isFinite(v.z)||Math.abs(v.z)>11)throw Error('Invalid visitor');seen.add(v.id);}
   onVisitors(data.visitors);onStatus((role==='Village'?'Public Village':'Shared '+role+' room')+' · '+data.visitors.length+' other visitors');
  }catch{if(stamp===generation)stop('Shared room unavailable · Solo');}
  finally{if(inflight===flight)inflight=null;}
 }
 return {start,stop,tick,active:()=>!!token};
}
