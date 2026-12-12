import {moderationEnabled,chatMuted} from "../server/chat-moderation.mjs";
import {reportEnabled,issueChatEvidence} from "../server/chat-report.mjs";
import {resolveChatAuthor} from "../server/presence-chat-author.mjs";
import {chatText} from "../app/village/chat-protocol.mjs";
import {issueRoomTicket,verifyRoomTicket,roomCandidates} from "../server/village-room.mjs";
import {createRpc,GNO_CHAIN_ID} from "../app/chain/gno-rpc.mjs";
import {WORLD_V015_REALM} from "../app/chain/onboarding-v015.mjs";
import {presenceCommand,parsePresence,createRedisRest,presenceRoom,parseRoomCount,sourceRateCommand,presenceNamespace,estatePresenceNamespace,createPresenceStore,presenceRedisConfig} from "../server/village-presence.mjs";
// Permission is public chain state, not a proof of the visitor or host identity.
export async function estateVisitAllowed(owner,rpc=createRpc((url,options)=>fetch(url,{...options,signal:AbortSignal.timeout(3500)}))){
 const status=await rpc.status();
 if(status.chainId!==GNO_CHAIN_ID||!Number.isSafeInteger(status.height)||status.height<1)throw Error("Invalid estate network");
 return String(await rpc.queryRealm(WORLD_V015_REALM,"CanVisit",owner)).trim()==="(true bool)";
}
// Inject a local store and clock for isolated integration/load tests only.
export function createPresenceHandler({env=process.env,clock=Date.now,makeStore=()=>createPresenceStore(env),getSource=req=>req.headers["x-vercel-forwarded-for"],checkEstate=estateVisitAllowed,localPresenceScope=null,makeModerationStore=()=>createRedisRest({url:env.CHAT_REPORT_REDIS_REST_URL,token:env.CHAT_REPORT_REDIS_REST_TOKEN})}={}){
 return async function handler(req,res){
 res.setHeader("Cache-Control","no-store");res.setHeader("X-Content-Type-Options","nosniff");
 const reply=(status,value)=>res.status(status).json(value);
 if(req.method!=="POST"){res.setHeader("Allow","POST");return reply(405,{error:"POST required"});}
 // No cross-origin browser writes; never authenticate a wallet with this endpoint.
 const host=req.headers.host,origin=req.headers.origin;
 if(typeof host!=="string"||origin!=="https://"+host)return reply(403,{error:"Same-origin request required"});
 const bytes=Number(req.headers["content-length"]||0);if(bytes>1024)return reply(413,{error:"Request too large"});
 let input=req.body,command,room,roomCount,rateCommand,estate=false,namespace,now,ticketScope;
 try{roomCount=parseRoomCount(env.VILLAGE_ROOM_COUNT);}catch{return reply(503,{error:"Village room configuration invalid"});}
 try{
  if(typeof input==="string"){if(input.length>1024)return reply(413,{error:"Request too large"});input=JSON.parse(input);}
  if(JSON.stringify(input??null).length>1024)return reply(413,{error:"Request too large"});
  const environment=env.VERCEL_ENV==="production"?"production":"preview";
  estate=input?.estateOwner!==undefined;
  namespace=estate?estatePresenceNamespace(environment,input.world,input.estateOwner):presenceNamespace(environment,input?.world===undefined?"legacy":input.world);
  if(localPresenceScope){if(environment!=="preview"||estate)throw Error("Local scope unavailable");namespace=localPresenceScope(namespace);}
  if(estate)roomCount=1;
  now=clock();
  ticketScope={secret:env.PRESENCE_RATE_SECRET||presenceRedisConfig(env)?.token,namespace,token:input.token,count:roomCount};
  room=presenceRoom(input.token,roomCount).room;
  if(input.roomTicket!==undefined){if(typeof ticketScope.secret!=="string"||ticketScope.secret.length<16)throw Error("Unavailable room signing");room=verifyRoomTicket(input.roomTicket,ticketScope);}
  command=presenceCommand(input,{namespace,roomCount,now,assignedRoom:room});
 }catch{return reply(400,{error:"Invalid visitor request"});}
 try{
  const environment=env.VERCEL_ENV==="production"?"production":"preview";
  rateCommand=sourceRateCommand({namespace:"growhaven:presence:"+environment,ip:getSource(req),secret:env.PRESENCE_RATE_SECRET||presenceRedisConfig(env)?.token,token:input.token});
 }catch{return reply(503,{error:"Presence source protection unavailable"});}
 let stage="store-config";
 try{
  const store=makeStore();
  if(!store)return reply(503,{error:"Shared village presence is not configured"});
  stage="source-limit";const permitted=await store(rateCommand);
  if(permitted===0){res.setHeader("Retry-After","60");return reply(429,{error:"Village request limit reached; try again later"});}
  if(permitted!==1)throw Error("Invalid source limiter response");
  // Rate-limit before the chain read. A closed property still allows leaving.
  if(estate&&input.op==="update"&&!await checkEstate(input.estateOwner))return reply(403,{error:"Estate visits are closed"});
  let chatAuthor=null;
  if(input.identityWallet!==undefined){
   try{chatAuthor=await resolveChatAuthor({input,req,env,store});}
   catch{return reply(403,{error:"Verify your player identity again or use anonymous chat"});}
   command=presenceCommand(input,{namespace,roomCount,now,assignedRoom:room,chatAuthor});
  }
  let chatRejected=false;
  if(input.chat!==undefined&&moderationEnabled(env)){
   try{
    const modStore=makeModerationStore();if(!modStore)throw Error("Unavailable");
    chatRejected=await chatMuted({store:modStore,environment:env.VERCEL_ENV==="production"?"production":"preview",world:input.world??"legacy",visitor:presenceRoom(input.token,roomCount).id,author:chatAuthor});
   }catch{chatRejected=true;}
   if(chatRejected){input={...input};delete input.chat;delete input.identityWallet;chatAuthor=null;command=presenceCommand(input,{namespace,roomCount,now,assignedRoom:room});}
  }
  stage="room-write";const raw=await store(command);stage="room-decode";let result=parsePresence(raw);
  if(result.state==="full"&&!estate&&input.op==="update"&&input.roomTicket===undefined){
   for(const alternative of roomCandidates(input.token,roomCount).slice(1)){
    stage="room-write";const raw=await store(presenceCommand(input,{namespace,roomCount,now,assignedRoom:alternative,chatAuthor}));stage="room-decode";const next=parsePresence(raw);
    if(next.state!=="full"){result=next;room=alternative;break;}
   }
  }
  if(result.state==="full"||result.state==="rate")return reply(429,result);
  stage="room-response";if(result.state==="ok"&&reportEnabled(env)){const reporter=presenceRoom(input.token,roomCount).id;result.visitors=result.visitors.map(visitor=>visitor.chat?{...visitor,reportEvidence:issueChatEvidence({secret:env.CHAT_REPORT_SECRET,namespace,room,reporter,visitor,now})}:visitor);}
  return reply(200,{...result,room,roomCount,...(chatRejected?{chatRejected:true}:{}),...(result.state==="ok"&&input.chat!==undefined?{sentChat:[now,chatText(input.chat),...(chatAuthor?[chatAuthor]:[])]}:{}),...(roomCount>1&&result.state==="ok"?{roomTicket:issueRoomTicket({...ticketScope,room})}:{})});
 }catch(error){
  const allowed=["invalid-json","lua-json","lua","authorization","quota","command","http-400","http-500","http-502","http-503","http-504","snapshot-envelope","snapshot-count","snapshot-id","snapshot-json","snapshot-shape","snapshot-position","snapshot-appearance","snapshot-chat"];
  const code=allowed.includes(error?.redisCode)?error.redisCode:"unknown";
  res.setHeader("X-Growhaven-Presence-Stage",stage+"."+code);
  if(env.VERCEL_ENV==="production")console.warn("Presence failure",stage,code);
  return reply(503,{error:"Shared village presence unavailable"});
 }
}
}
export default createPresenceHandler();
