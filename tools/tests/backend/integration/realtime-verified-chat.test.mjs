// A real cryptographic wallet proof and Redis session, with a synthetic character reader.
// No public RPC, production credentials, or real user's wallet is used.
import test from "node:test";
import assert from "node:assert/strict";
import {once} from "node:events";
import {generateKeyPairSync,sign,ECDH,randomBytes} from "node:crypto";
import WebSocket from "ws";
import {openLocalRedis} from "../../fixtures/local-redis-client.mjs";
import {createLocalPresenceGateway} from "../../../../server/realtime/local-gateway.mjs";
import {beginPlayerAuth,finishPlayerAuth,revokePlayerSession} from "../../../../server/player-auth.mjs";
import {gnoKeyAddress,playerSignDoc,signBytes} from "../../../../server/player-proof.mjs";
import {playerRealm} from "../../../../server/player-realms.mjs";
import {presenceNamespace,roomKeys,presenceRoom} from "../../../../server/village-presence.mjs";
import {regionalPresenceNamespace} from "../../../../server/realtime/regional-scope.mjs";
import {createRoomEventBus,validRoomEvent} from "../../../../server/realtime/room-event-bus.mjs";
import {chatMuteKeys} from "../../../../server/moderation-keys.mjs";
const order=BigInt("0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141");
function walletFixture(){
 const {privateKey,publicKey}=generateKeyPairSync("ec",{namedCurve:"secp256k1"}),jwk=publicKey.export({format:"jwk"});
 const compressed=ECDH.convertKey(Buffer.concat([Buffer.from([4]),Buffer.from(jwk.x,"base64url"),Buffer.from(jwk.y,"base64url")]),"secp256k1",undefined,undefined,"compressed");
 const wallet=gnoKeyAddress(compressed);
 return {wallet,proof(expected){const signed=playerSignDoc(expected),sig=sign("sha256",signBytes(signed),{key:privateKey,dsaEncoding:"ieee-p1363"}),s=BigInt("0x"+sig.subarray(32).toString("hex"));if(s>order/2n)Buffer.from((order-s).toString(16).padStart(64,"0"),"hex").copy(sig,32);return {signed,signature:{pubKey:{typeUrl:"/tm.PubKeySecp256k1",value:compressed.toString("base64")},signature:sig.toString("base64")}};}};
}
test("verified socket chat reuses cryptographic player session, rejects wrong wallet and revoked session",async()=>{
 const redis=await openLocalRedis(),store=redis.command,origin="https://127.0.0.1:4173",frontendOrigin="http://127.0.0.1:4173",environment="preview",region="americas";
 const {wallet,proof}=walletFixture(),config={wallet,origin,environment,store};
 const token=randomBytes(32).toString("hex"),other=randomBytes(32).toString("hex"),guest=randomBytes(32).toString("hex");
 const id=presenceRoom(token,1).id,playerId=987654321,username="VerifiedFarmer",keys=roomKeys(regionalPresenceNamespace(presenceNamespace(environment,"v013"),region),0);
 const mute=chatMuteKeys(environment,"v013",id,[playerId,username]);
 let now=Date.now(),session;const sockets=[];
 const namespace="growhaven:realtime:local:"+randomBytes(8).toString("hex"),stream=namespace+":v013:0";
 const eventBus=createRoomEventBus({store,namespace,interval:100});
 const gateway=createLocalPresenceGateway({store,region,roomCount:1,clock:()=>now,frontendOrigin,verifiedFixture:true,sharedSecret:randomBytes(32).toString("hex"),eventBus,chatPolicy:{store,secret:randomBytes(32).toString("hex")}});
 try{
  await store(["DEL",...keys,...mute]);const challenge=await beginPlayerAuth(config);
  session=await finishPlayerAuth({...config,nonce:challenge.nonce,proof:proof({wallet,origin,data:challenge.data}),readCharacter:async()=>({realm:playerRealm("v013"),wallet,playerId,username})});
  const port=await gateway.listen();
  async function connect(cookie){const ws=new WebSocket("ws://127.0.0.1:"+port+"/presence",{origin:frontendOrigin,...(cookie?{headers:{cookie}}:{})});sockets.push(ws);const inbox=[];ws.on("message",raw=>inbox.push(JSON.parse(raw.toString())));await once(ws,"open");return {ws,inbox};}
  async function receive(peer,predicate){const end=Date.now()+5000;while(Date.now()<end){const i=peer.inbox.findIndex(predicate);if(i>=0)return peer.inbox.splice(i,1)[0];await new Promise(r=>setTimeout(r,10));}throw Error("Expected socket frame missing");}
  async function send(peer,body){peer.ws.send(JSON.stringify({world:"v013",op:"update",x:0,z:0,...body}));return receive(peer,v=>typeof v.status==="number");}
  const a=await connect("__Host-growhaven-player="+session.id),b=await connect(),c=await connect();
  for(const [peer,t] of [[a,token],[b,other],[c,guest]])assert.equal((await send(peer,{token:t})).status,200);
  now+=5000;assert.equal((await send(c,{token:guest,chat:"No session",identityWallet:wallet})).status,403);
  assert.equal((await send(a,{token,chat:"Wrong wallet",identityWallet:walletFixture().wallet})).status,403);
  const sent=await send(a,{token,chat:"Verified hello",identityWallet:wallet});assert.equal(sent.status,200);assert.deepEqual(sent.body.sentChat,[now,"Verified hello",[playerId,username]]);
  const delta=await receive(b,v=>v.type==="peer-update"&&v.visitor?.chat?.[1]==="Verified hello");assert.deepEqual(delta.visitor.chat,sent.body.sentChat);
  // A recipient frame contains signed evidence; the distributed stream must not.
  assert.equal(typeof delta.visitor.reportEvidence,"string");assert.equal(validRoomEvent("v013:0",delta),false);
  const rows=await store(["XRANGE",stream,"-","+"]);const published=rows.map(row=>JSON.parse(row[1][1]).event).find(event=>event.visitor?.chat?.[1]==="Verified hello");
  assert.ok(published,"Verified message must be published to Redis");assert.equal(validRoomEvent("v013:0",published),true);assert.equal(validRoomEvent("legacy:0",{...published,world:"legacy"}),false);
  assert.deepEqual(published.visitor.chat,sent.body.sentChat);assert.equal(published.visitor.reportEvidence,undefined);assert.ok(!JSON.stringify(published).includes(wallet));assert.ok(!JSON.stringify(published).includes(session.id));
  assert.ok(!JSON.stringify(delta).includes(wallet));assert.ok(!JSON.stringify(delta).includes(session.id));
  await store(["SET",mute[1],"1","EX",600]);now+=5000;
  const blocked=await send(a,{token,chat:"Muted",identityWallet:wallet,x:2});assert.equal(blocked.status,200);assert.equal(blocked.body.chatRejected,true);assert.equal(blocked.body.sentChat,undefined);
  await revokePlayerSession({id:session.id,environment,store});now+=5000;
  assert.equal((await send(a,{token,chat:"Revoked",identityWallet:wallet})).status,403);
  const move=await send(a,{token,x:3});assert.equal(move.status,200);
  const bad=await connect();const rejected=once(bad.ws,"close");bad.ws.send(JSON.stringify({op:"update",world:"v013",token:randomBytes(32).toString("hex"),x:0,z:0,playerId:playerId,username}));assert.equal((await rejected)[0],1008);
 }finally{for(const ws of sockets)ws.terminate();await gateway.close();try{if(session)await revokePlayerSession({id:session.id,environment,store});await store(["DEL",...keys,...mute,stream]);}finally{redis.close();}}
});
