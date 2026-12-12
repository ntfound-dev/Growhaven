// Deliberately small live smoke test: two synthetic guests, one labelled chat,
// no wallet, contract, economic action, credential or load test.
import assert from "node:assert/strict";
import {randomBytes,createHash} from "node:crypto";
const origin="https://growhaven-pi.vercel.app";
const tokens=[randomBytes(32).toString("hex"),randomBytes(32).toString("hex")];
const id=token=>createHash("sha256").update(token).digest("hex");
const joined=new Map();
async function post(body){
 const response=await fetch(origin+"/api/village-presence",{method:"POST",redirect:"error",headers:{origin,"content-type":"application/json"},body:JSON.stringify({world:"v013",...body}),signal:AbortSignal.timeout(12000)});
 let data;try{data=await response.json();}catch{throw Error("Presence returned non-JSON HTTP "+response.status);}
 if(!response.ok){
  // Only known public API error labels are permitted in CI logs.
  const safeErrors=["Village room configuration invalid","Presence source protection unavailable","Shared village presence is not configured","Shared village presence unavailable","Same-origin request required","Invalid visitor request","Village request limit reached; try again later"];
  const reason=safeErrors.includes(data.error)?data.error:["rate","full"].includes(data.state)?data.state:"unclassified";
  const stage=response.headers.get("x-growhaven-presence-stage");
  throw Error("Presence HTTP "+response.status+" ("+reason+")"+(stage&&/^[a-z0-9.-]{1,64}$/.test(stage)?" ["+stage+"]":""));
 }
 return data;
}
let failed=false,stage="join first guest with chat";
try{
 const chat="[Growhaven connection check]";
 // Keep the join request small. A partial success is cleaned up below.
 for(const [i,token] of tokens.entries()){
  stage=i===0?"join first guest with chat":"join second guest and receive chat";
  joined.set(token,null);
  const data=await post({op:"update",token,x:i,z:i,...(i===0?{chat}:{})});
  joined.set(token,data.roomTicket??null);
  console.log("PASS HTTP admission for guest "+(i+1));
  assert.equal(data.state,"ok");assert.equal(data.roomCount,1);assert.equal(data.room,0);
  if(i===1){const peer=data.visitors.find(v=>v.id===id(tokens[0]));assert.ok(peer,"First visitor not visible");assert.deepEqual([peer.x,peer.z],[0,0]);assert.equal(peer.chat?.[1],chat);assert.equal(peer.chat.length,2);}
 }
 console.log("PASS live HTTPS Redis presence: two anonymous sessions, same room, position and chat received.");
}catch(error){failed=true;console.error("FAIL live presence smoke ("+stage+"):",error.message);}
finally{
 for(const [token,roomTicket] of joined){
  try{const data=await post({op:"leave",token,...(roomTicket?{roomTicket}:{})});assert.equal(data.state,"left");console.log("PASS guest cleanup");}
  catch{failed=true;console.error("Cleanup not confirmed; normal presence TTL applies.");}
 }
}
if(failed)process.exitCode=1;else console.log("PASS explicit cleanup for both synthetic sessions.");
