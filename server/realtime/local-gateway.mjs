import {CHAT_TTL} from "../../app/village/chat-protocol.mjs";
import {createLocalHealth} from "./health.mjs";
import {createChatReportHandler} from "../../api/chat-report.mjs";
import {issueChatEvidence} from "../chat-report.mjs";
import {presenceNamespace} from "../village-presence.mjs";
import {localRegion,regionalPresenceNamespace} from "./regional-scope.mjs";
import {createSessionLease} from "./session-lease.mjs";
import {presenceRoom} from "../village-presence.mjs";
import {WebSocketServer,WebSocket} from "ws";
import {createServer} from "node:http";
import {createPresenceHandler} from "../../api/village-presence.mjs";
import {randomBytes} from "node:crypto";

const MAX_CONNECTIONS=64,MAX_PAYLOAD=4096,MAX_BUFFER=131072,IDLE_MS=25000;
// Loopback-only transport prototype. It deliberately shares the production
// presence handler and Redis room state. No separate room or chat authority.
export function createLocalPresenceGateway({store,clock=Date.now,roomCount=64,maxConnections=MAX_CONNECTIONS,eventBus=null,sharedSecret=null,region=null,frontendOrigin=null,chatPolicy=null,verifiedFixture=false}={}){
 if(typeof store!=="function"||!Number.isInteger(maxConnections)||maxConnections<1||maxConnections>1024)throw Error("Invalid local gateway configuration");
 region=localRegion(region);
 if(frontendOrigin!==null&&frontendOrigin!=="http://127.0.0.1:4173")throw Error("Invalid local frontend origin");
 if(eventBus&&(typeof sharedSecret!=="string"||sharedSecret.length<32))throw Error("Shared room secret required");
 // Explicit dependency injection for disposable local integration tests only.
// The public runner does not read report or moderator credentials.
 if(chatPolicy&&(typeof chatPolicy.secret!=="string"||Buffer.byteLength(chatPolicy.secret)<32||typeof chatPolicy.store!=="function"))throw Error("Invalid local chat policy");
 if(verifiedFixture!==false&&(verifiedFixture!==true||!chatPolicy||frontendOrigin!=="http://127.0.0.1:4173"))throw Error("Verified fixture requires local origin and chat policy");
 const fixtureOrigin="https://127.0.0.1:4173";
 const env={...(verifiedFixture?{PLAYER_AUTH_ENABLED:"true",PLAYER_AUTH_ORIGIN:fixtureOrigin}:{}),VERCEL_ENV:"preview",VILLAGE_ROOM_COUNT:roomCount,PRESENCE_RATE_SECRET:sharedSecret??randomBytes(32).toString("hex"),...(chatPolicy?{CHAT_REPORT_ENABLED:"true",CHAT_MODERATION_ENABLED:"true",CHAT_REPORT_SECRET:chatPolicy.secret}:{})};
 const handler=createPresenceHandler({env,clock,makeStore:()=>store,getSource:()=> "127.0.0.1",checkEstate:async()=>false,localPresenceScope:region?ns=>regionalPresenceNamespace(ns,region):null,makeModerationStore:()=>chatPolicy?.store});
 const reportHandler=createChatReportHandler({env,clock,getSource:()=> "127.0.0.1",makeStore:()=>chatPolicy?.store,makeRateStore:()=>store});
 const health=createLocalHealth({store,moderationStore:chatPolicy?.store});
 const server=createServer(async(req,res)=>{
  const headers={"Cache-Control":"no-store","Content-Type":"application/json","X-Content-Type-Options":"nosniff"};
  if(req.method!=="GET"||req.url!=="/health"||req.headers.host!=="127.0.0.1:"+server.address()?.port||req.headers.origin!==undefined){res.writeHead(404,headers).end();return;}
  const ready=listening&&await health();res.writeHead(ready?200:503,headers).end(JSON.stringify({status:ready?"ready":"unavailable",connections:active.size,rooms:rooms.size,region:region??"local"}));
 });
 const wss=new WebSocketServer({noServer:true,maxPayload:MAX_PAYLOAD,perMessageDeflate:false,maxPendingAutoPongs:4});
 const active=new Set(),identities=new Map(),rooms=new Map();
 function deliver(peer,event){
  if(event.type==="peer-update"&&event.visitor?.chat&&clock()-event.visitor.chat[0]>=CHAT_TTL){const {chat,...visitor}=event.visitor;event={...event,visitor};}
  if(chatPolicy&&event.type==="peer-update"&&event.visitor?.chat){
   try{const namespace=regionalPresenceNamespace(presenceNamespace("preview",event.world),region);const reportEvidence=issueChatEvidence({secret:chatPolicy.secret,namespace,room:event.room,reporter:peer.visitorId,visitor:event.visitor,now:clock()});peer.sendPresence({...event,visitor:{...event.visitor,reportEvidence}});return;}catch{/* no evidence on invalid event */}
  }
  peer.sendPresence(event);
 }
 function detach(ws){const key=ws.roomKey;if(key===undefined)return;const room=rooms.get(key);room?.members.delete(ws);if(room?.members.size===0){rooms.delete(key);eventBus?.unsubscribe(key);}delete ws.roomKey;}
 async function attach(ws,key){
  if(ws.roomKey===key)return;detach(ws);let room=rooms.get(key);
  if(!room){
   room={members:new Set(),ready:Promise.resolve()};rooms.set(key,room);
   if(eventBus)room.ready=eventBus.subscribe(key,event=>{for(const peer of rooms.get(key)?.members??[]){const id=event.visitor?.id??event.id;if(id!==peer.visitorId)deliver(peer,event);}}).catch(()=>{ /* snapshots remain authoritative if the bus is unavailable */ });
  }
  room.members.add(ws);ws.roomKey=key;await room.ready;
 }
 async function publish(ws,event){const key=ws.roomKey;if(key===undefined)return;for(const peer of rooms.get(key)?.members??[])if(peer!==ws)deliver(peer,event);try{await eventBus?.publish(key,event);}catch{ /* next heartbeat reconciles missed events */ }}

 let listening=false;
 server.on("upgrade",(req,socket,head)=>{
  const address=server.address(),port=address?.port;
  if(!listening||req.url!=="/presence"||req.headers.host!=="127.0.0.1:"+port||(req.headers.origin!=="http://127.0.0.1:"+port&&!(frontendOrigin!==null&&req.headers.origin===frontendOrigin))||wss.clients.size>=maxConnections){
   socket.end("HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n");return;
  }
  wss.handleUpgrade(req,socket,head,ws=>wss.emit("connection",ws,req));
 });
 wss.on("connection",(ws,req)=>{
  let identity=null,busy=false,alive=true,lastActivity=Date.now(),assignedRoom=null,roomTicket=null,lease=null;
  active.add(ws);ws.on("error",()=>ws.terminate());ws.on("pong",()=>{alive=true;});
  ws.on("close",()=>{active.delete(ws);detach(ws);if(identity!==null&&identities.get(identity)===ws)identities.delete(identity);if(!busy)void lease?.release().catch(()=>{});});
  function send(value){
   if(ws.readyState!==WebSocket.OPEN)return;
   if(ws.bufferedAmount>MAX_BUFFER){ws.terminate();return;}
   const raw=JSON.stringify(value);if(Buffer.byteLength(raw)>MAX_BUFFER){ws.close(1009,"Response too large");return;}
   ws.send(raw);
  }
  ws.sendPresence=send;
  ws.on("message",async(raw,binary)=>{
   if(binary||busy){ws.close(1008,"Invalid or concurrent request");return;}
   let input;
   try{
    input=JSON.parse(raw.toString("utf8"));
    if(input?.op==="report"){
     if(!chatPolicy||identity===null||assignedRoom===null||typeof input.token!=="string"||presenceRoom(input.token,1).id!==ws.visitorId||Object.keys(input).some(k=>!["op","token","evidence","reason"].includes(k)))throw Error("Invalid report request");
    }else{if(raw.length>1024)throw Error("Presence request too large");
    if(!input||typeof input!=="object"||Array.isArray(input)||!["update","leave"].includes(input.op)||typeof input.token!=="string"||!/^[a-f0-9]{64}$/.test(input.token)||!["legacy","v013"].includes(input.world??"legacy")||input.estateOwner!==undefined||(input.identityWallet!==undefined&&(!verifiedFixture||req.headers.origin!==frontendOrigin||input.world!=="v013"))||input.region!==undefined||input.playerId!==undefined||input.username!==undefined||input.author!==undefined)throw Error("Unsupported local scope");
    const scope=JSON.stringify([input.token,input.world??"legacy"]);
    if(identity!==null&&identity!==scope||identity===null&&input.op!=="update")throw Error("Invalid socket identity");
    if(identity===null){if(identities.has(scope))throw Error("Visitor already connected");identities.set(scope,ws);identity=scope;ws.visitorId=presenceRoom(input.token,1).id;if(eventBus)lease=createSessionLease({store,world:input.world??"legacy",visitor:ws.visitorId});}
    if(roomTicket){if(input.roomTicket!==undefined&&input.roomTicket!==roomTicket)throw Error("Room ticket mismatch");input.roomTicket=roomTicket;}
    // A reconnect may present its prior signed assignment. The shared handler
    // validates token, namespace, count and MAC before any presence write.
    }
   }catch{ws.close(1008,"Invalid presence request");return;}
   busy=true;lastActivity=Date.now();
   try{
    if(lease&&!await lease.refresh()){ws.close(1008,"Visitor already connected");return;}
    if(ws.readyState!==WebSocket.OPEN)return;
    let status=500;let payload=null;
    // The real loopback origin has already been checked at upgrade. Adapt it
    // to the existing handler, exactly like the local HTTP test harness.
    // Only this explicit loopback test fixture adapts its checked HTTP frontend origin to a synthetic HTTPS session origin. Never use this in public hosting.
    const fixture=verifiedFixture&&req.headers.origin===frontendOrigin;
    const request={method:"POST",headers:{host:fixture?"127.0.0.1:4173":req.headers.host,origin:fixture?fixtureOrigin:"https://"+req.headers.host,...(fixture?{cookie:req.headers.cookie}:{}),"content-type":"application/json"},body:input.op==="report"?{token:input.token,evidence:input.evidence,reason:input.reason}:input};
    await (input.op==="report"?reportHandler:handler)(request,{setHeader(){},status(n){status=n;return this;},json(v){payload=v;return v;}});
    if(input.op==="report"){send({status,body:payload});return;}
    if(ws.readyState!==WebSocket.OPEN)return;
    if(status===200&&payload?.state==="ok"){
     const room=payload.room,world=input.world??"legacy";
     if(!Number.isInteger(room)||assignedRoom!==null&&room!==assignedRoom){ws.close(1011,"Room assignment changed");return;}
     assignedRoom=room;roomTicket=payload.roomTicket??null;await attach(ws,world+":"+room);if(ws.readyState!==WebSocket.OPEN)return;
     const visitor={id:presenceRoom(input.token,1).id,x:Math.round(input.x*2)/2,z:Math.round(input.z*2)/2,...(payload.sentChat?{chat:payload.sentChat}:{})};
     await publish(ws,{type:"peer-update",world,room,visitor});
     send({status,body:payload});
    }else{
     if(input.op==="leave"&&status===200&&payload?.state==="left"){
      if(assignedRoom!==null)await publish(ws,{type:"peer-left",world:input.world??"legacy",room:assignedRoom,id:presenceRoom(input.token,1).id});
      detach(ws);send({status,body:payload});ws.close(1000,"Left");
     }else send({status,body:payload});
    }
   }catch{send({status:503,body:{error:"Presence unavailable"}});}
   finally{busy=false;if(ws.readyState!==WebSocket.OPEN)void lease?.release().catch(()=>{});}
  });
  ws.health=()=>{if(!alive||Date.now()-lastActivity>IDLE_MS||ws.bufferedAmount>MAX_BUFFER){ws.terminate();return;}alive=false;ws.ping();};
 });
 const timer=setInterval(()=>{for(const ws of active)ws.health();},10000);timer.unref();
 return {
  async listen(port=0){await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(port,"127.0.0.1",resolve);});listening=true;return server.address().port;},
  async close(){listening=false;clearInterval(timer);eventBus?.close();for(const ws of active)ws.terminate();await new Promise(resolve=>wss.close(resolve));if(server.listening)await new Promise(resolve=>server.close(resolve));}
 };
}
