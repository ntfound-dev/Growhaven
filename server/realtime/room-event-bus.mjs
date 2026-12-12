import {randomBytes} from "node:crypto";
import {validChat} from "../../app/village/chat-protocol.mjs";
const roomPattern=/^(legacy|v013):([0-9]{1,5})$/;
const idPattern=/^[a-f0-9]{64}$/;
const streamId=/^[0-9]{1,16}-[0-9]{1,16}$/;
const exactKeys=(value,allowed)=>value&&typeof value==="object"&&!Array.isArray(value)&&Object.keys(value).every(k=>allowed.includes(k));
export function validRoomEvent(key,event){
 const match=roomPattern.exec(key);if(!match||Number(match[2])>=32768||!event||event.world!==match[1]||event.room!==Number(match[2]))return false;
 if(event.type==="peer-left")return exactKeys(event,["type","world","room","id"])&&typeof event.id==="string"&&idPattern.test(event.id);
 const v=event.visitor;
 return event.type==="peer-update"&&exactKeys(event,["type","world","room","visitor"])&&exactKeys(v,["id","x","z","chat"])&&typeof v.id==="string"&&idPattern.test(v.id)&&[v.x,v.z].every(n=>typeof n==="number"&&Number.isFinite(n)&&Math.abs(n)<=11)&&(v.chat===undefined||validChat(v.chat)&&(v.chat.length===2||event.world==="v013"));
}
// Local prototype only: one short Redis stream per active room, bounded
// retention and independent cursors. No global stream or persistent chat log.
export function createRoomEventBus({store,namespace="growhaven:realtime:local",interval=250,onError=()=>{}}={}){
 if(typeof store!=="function"||!/^growhaven:realtime:local(?::[a-z0-9-]{1,64})?$/.test(namespace)||!Number.isInteger(interval)||interval<100||interval>2000)throw Error("Invalid room bus");
 const node=randomBytes(16).toString("hex"),rooms=new Map();let closed=false,running=false;
 function key(room){if(!roomPattern.test(room)||Number(room.split(":")[1])>=32768)throw Error("Invalid room");return namespace+":"+room;}
 async function subscribe(room,deliver){
  if(closed||typeof deliver!=="function"||rooms.size>=1024||rooms.has(room))throw Error("Invalid room subscription");
  const k=key(room),state={cursor:null,deliver};rooms.set(room,state);
  try{
   const last=await store(["XREVRANGE",k,"+","-","COUNT",1]);
   if(!Array.isArray(last)||last.length>1||last.length&&!streamId.test(last[0]?.[0]))throw Error("Invalid stream cursor");
   if(rooms.get(room)===state)state.cursor=last[0]?.[0]??"0-0";
  }catch{onError();}
 }
 function unsubscribe(room){rooms.delete(room);}
 async function publish(room,event){
  if(closed||!validRoomEvent(room,event))throw Error("Invalid room event");
  const k=key(room),payload=JSON.stringify({node,event});if(Buffer.byteLength(payload)>2048)throw Error("Room event too large");
  // Expiry and trim are atomic, even if the publisher crashes.
  const result=await store(["EVAL",'local id=redis.call("XADD",KEYS[1],"MAXLEN","=",128,"*","event",ARGV[1]);redis.call("EXPIRE",KEYS[1],60);return id',1,k,payload]);
  if(typeof result!=="string"||!streamId.test(result))throw Error("Invalid stream result");
 }
 async function poll(room,state){
  const k=key(room);
  if(state.cursor===null){const last=await store(["XREVRANGE",k,"+","-","COUNT",1]);if(!Array.isArray(last)||last.length>1||last.length&&!streamId.test(last[0]?.[0]))throw Error("Invalid stream cursor");if(rooms.get(room)===state)state.cursor=last[0]?.[0]??"0-0";return;}
  const rows=await store(["XRANGE",k,"("+state.cursor,"+","COUNT",64]);
  if(!Array.isArray(rows)||rows.length>64)throw Error("Invalid room stream");
  for(const row of rows){
   if(rooms.get(room)!==state||closed)return;
   if(!Array.isArray(row)||!streamId.test(row[0]??""))throw Error("Invalid stream ID");
   state.cursor=row[0];
   if(row.length!==2||!Array.isArray(row[1])||row[1].length!==2||row[1][0]!=="event"||typeof row[1][1]!=="string"||Buffer.byteLength(row[1][1])>2048){onError();continue;}
   // Redis stream timestamps are wall-clock time. Do not replay an expired presence event.
   if(Date.now()-Number(row[0].split("-")[0])>25000)continue;
   try{const value=JSON.parse(row[1][1]);if(exactKeys(value,["node","event"])&&value.node!==node&&typeof value.node==="string"&&/^[a-f0-9]{32}$/.test(value.node)&&validRoomEvent(room,value.event))state.deliver(value.event);}catch{onError();}
  }
 }
 async function tick(){
  if(closed||running)return;running=true;
  try{const entries=[...rooms];for(let i=0;i<entries.length&&!closed;i+=8)await Promise.all(entries.slice(i,i+8).map(([room,state])=>poll(room,state).catch(()=>onError())));}
  finally{running=false;}
 }
 const timer=setInterval(()=>void tick(),interval);timer.unref();
 return {subscribe,unsubscribe,publish,close(){closed=true;clearInterval(timer);rooms.clear();}};
}
