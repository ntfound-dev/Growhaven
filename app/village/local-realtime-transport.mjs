// Explicit local experiment. Never connect to a user-supplied host or use
// this anonymous gateway on a deployed site.
export function localRealtimeRequested(url){
 try{const u=new URL(url);return u.origin==="http://127.0.0.1:4173"&&u.pathname==="/app/village.html"&&u.searchParams.get("realtime")==="local"&&u.searchParams.get("realm")==="v013"&&!u.searchParams.has("estate");}catch{return false;}
}
function networkError(message){return Object.assign(Error(message),{retryable:true});}
export function createLocalRealtimeTransport({socketFactory=url=>new WebSocket(url),timeout=4500,allowVerified=false}={}){
 let socket=null,opening=null,pending=null,listener=()=>{},generation=0,scope=null,cancelOpening=null;
 function fail(error){
  const task=pending;pending=null;if(task){clearTimeout(task.timer);task.reject(error);}
 }
 function close(error=Error("Local realtime closed")){generation++;const ws=socket,cancel=cancelOpening;socket=null;opening=null;cancelOpening=null;scope=null;cancel?.(error);fail(error);try{ws?.close();}catch{}}
 function connect(){
  if(socket?.readyState===1)return Promise.resolve(socket);
  if(opening)return opening;
  const stamp=generation,ws=socketFactory("ws://127.0.0.1:4175/presence");socket=ws;
  opening=new Promise((resolve,reject)=>{
   let settled=false;const timer=setTimeout(()=>{const error=networkError("Local realtime timeout");finish(error);if(stamp===generation)close(error);},timeout);
   function finish(error){if(settled)return;settled=true;clearTimeout(timer);if(stamp===generation)cancelOpening=null;if(error)reject(error);else resolve(ws);}
   cancelOpening=finish;
   ws.addEventListener("open",()=>{if(stamp!==generation){finish(Error("Local realtime closed"));return;}finish();});
   ws.addEventListener("error",()=>{const error=networkError("Local realtime unavailable");finish(error);if(stamp===generation)close(error);});
   ws.addEventListener("close",event=>{const error=[1001,1006,1011,1012,1013].includes(event.code)?networkError("Local realtime disconnected"):Error("Local realtime disconnected");finish(error);if(stamp===generation)close(error);});
   ws.addEventListener("message",event=>{
    if(stamp!==generation)return;
    try{
     if(typeof event.data!=="string"||event.data.length>131072)throw Error("Invalid realtime response");
     const v=JSON.parse(event.data);
     if(v?.type==="peer-update"||v?.type==="peer-left"){listener(v);return;}
     if(!pending||!Number.isInteger(v?.status)||!v.body||typeof v.body!=="object")throw Error("Invalid realtime response");
     const task=pending;pending=null;clearTimeout(task.timer);
     if(v.status!==200){const retry=v.status===503||v.status===429&&v.body.state==="rate";task.reject(retry?networkError("Local presence temporarily unavailable"):Error("Local presence unavailable"));}else task.resolve(v.body);
    }catch{close();}
   });
  });
  return opening;
 }
 async function send(body){
  if(body.world!=="v013"||(body.identityWallet!==undefined&&!allowVerified)||body.estateOwner!==undefined||!["update","leave","report"].includes(body.op))throw Error("Local realtime supports anonymous V013 village only");
  if(body.op==="leave"&&(!socket||scope!==body.token))return {state:"left",visitors:[]};
  if(scope!==null&&scope!==body.token)close();
  if(pending)throw Error("Local realtime request already pending");
  scope=body.token;const stamp=generation,ws=await connect();
  if(stamp!==generation||pending||scope!==body.token)throw Error("Local realtime session changed");
  try{return await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>close(networkError("Local realtime timeout")),timeout);
   pending={resolve,reject,timer};try{ws.send(JSON.stringify(body.op==="report"?{op:"report",token:body.token,evidence:body.evidence,reason:body.reason}:body));}catch{close(networkError("Local realtime send failed"));}
  });}finally{if(body.op==="leave"&&stamp===generation)close();}
 }
 return {send,close,onEvent(fn){listener=fn;}};
}
