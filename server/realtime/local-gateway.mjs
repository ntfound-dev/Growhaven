import {WebSocketServer,WebSocket} from "ws";
import {createServer} from "node:http";
import {createPresenceHandler} from "../../api/village-presence.mjs";
import {randomBytes} from "node:crypto";

const MAX_CONNECTIONS=64,MAX_PAYLOAD=1024,MAX_BUFFER=131072,IDLE_MS=25000;
// Loopback-only transport prototype. It deliberately shares the production
// presence handler and Redis room state. No separate room or chat authority.
export function createLocalPresenceGateway({store,clock=Date.now,roomCount=64,maxConnections=MAX_CONNECTIONS}={}){
 if(typeof store!=="function"||!Number.isInteger(maxConnections)||maxConnections<1||maxConnections>1024)throw Error("Invalid local gateway configuration");
 const handler=createPresenceHandler({env:{VERCEL_ENV:"preview",VILLAGE_ROOM_COUNT:roomCount,PRESENCE_RATE_SECRET:randomBytes(32).toString("hex")},clock,makeStore:()=>store,getSource:()=> "127.0.0.1",checkEstate:async()=>false});
 const server=createServer((req,res)=>res.writeHead(404,{"Cache-Control":"no-store"}).end());
 const wss=new WebSocketServer({noServer:true,maxPayload:MAX_PAYLOAD,perMessageDeflate:false,maxPendingAutoPongs:4});
 const active=new Set();
 let listening=false;
 server.on("upgrade",(req,socket,head)=>{
  const address=server.address(),port=address?.port;
  if(!listening||req.url!=="/presence"||req.headers.host!=="127.0.0.1:"+port||req.headers.origin!=="http://127.0.0.1:"+port||wss.clients.size>=maxConnections){
   socket.end("HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n");return;
  }
  wss.handleUpgrade(req,socket,head,ws=>wss.emit("connection",ws,req));
 });
 wss.on("connection",(ws,req)=>{
  let identity=null,busy=false,alive=true,lastActivity=Date.now();
  active.add(ws);ws.on("error",()=>ws.terminate());ws.on("pong",()=>{alive=true;});
  ws.on("close",()=>{active.delete(ws);});
  function send(value){
   if(ws.readyState!==WebSocket.OPEN)return;
   if(ws.bufferedAmount>MAX_BUFFER){ws.terminate();return;}
   const raw=JSON.stringify(value);if(Buffer.byteLength(raw)>MAX_BUFFER){ws.close(1009,"Response too large");return;}
   ws.send(raw);
  }
  ws.on("message",async(raw,binary)=>{
   if(binary||busy){ws.close(1008,"Invalid or concurrent request");return;}
   let input;
   try{
    input=JSON.parse(raw.toString("utf8"));
    if(!input||typeof input!=="object"||Array.isArray(input)||!["update","leave"].includes(input.op)||typeof input.token!=="string"||!/^[a-f0-9]{64}$/.test(input.token)||!["legacy","v013"].includes(input.world??"legacy")||input.estateOwner!==undefined||input.identityWallet!==undefined)throw Error("Unsupported local scope");
    const scope=JSON.stringify([input.token,input.world??"legacy"]);
    if(identity!==null&&identity!==scope||identity===null&&input.op!=="update")throw Error("Invalid socket identity");
    identity=scope;
   }catch{ws.close(1008,"Invalid presence request");return;}
   busy=true;lastActivity=Date.now();
   try{
    let status=500;let payload=null;
    // The real loopback origin has already been checked at upgrade. Adapt it
    // to the existing handler, exactly like the local HTTP test harness.
    await handler({method:"POST",headers:{host:req.headers.host,origin:"https://"+req.headers.host},body:input},{setHeader(){},status(n){status=n;return this;},json(v){payload=v;return v;}});
    send({status,body:payload});
    if(input.op==="leave"&&status===200)ws.close(1000,"Left");
   }catch{send({status:503,body:{error:"Presence unavailable"}});}
   finally{busy=false;}
  });
  ws.health=()=>{if(!alive||Date.now()-lastActivity>IDLE_MS||ws.bufferedAmount>MAX_BUFFER){ws.terminate();return;}alive=false;ws.ping();};
 });
 const timer=setInterval(()=>{for(const ws of active)ws.health();},10000);timer.unref();
 return {
  async listen(port=0){await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(port,"127.0.0.1",resolve);});listening=true;return server.address().port;},
  async close(){listening=false;clearInterval(timer);for(const ws of active)ws.terminate();await new Promise(resolve=>wss.close(resolve));if(server.listening)await new Promise(resolve=>server.close(resolve));}
 };
}
