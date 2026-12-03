import {presenceCommand,parsePresence,createRedisRest,presenceRoom,parseRoomCount} from "../server/village-presence.mjs";
// Inject a local store and clock for isolated integration/load tests only.
export function createPresenceHandler({env=process.env,clock=Date.now,makeStore=()=>createRedisRest({url:env.UPSTASH_REDIS_REST_URL,token:env.UPSTASH_REDIS_REST_TOKEN})}={}){
 return async function handler(req,res){
 res.setHeader("Cache-Control","no-store");res.setHeader("X-Content-Type-Options","nosniff");
 const reply=(status,value)=>res.status(status).json(value);
 if(req.method!=="POST"){res.setHeader("Allow","POST");return reply(405,{error:"POST required"});}
 // No cross-origin browser writes; never authenticate a wallet with this endpoint.
 const host=req.headers.host,origin=req.headers.origin;
 if(typeof host!=="string"||origin!=="https://"+host)return reply(403,{error:"Same-origin request required"});
 const bytes=Number(req.headers["content-length"]||0);if(bytes>1024)return reply(413,{error:"Request too large"});
 let input=req.body,command,room,roomCount;
 try{roomCount=parseRoomCount(env.VILLAGE_ROOM_COUNT);}catch{return reply(503,{error:"Village room configuration invalid"});}
 try{
  if(typeof input==="string"){if(input.length>1024)return reply(413,{error:"Request too large"});input=JSON.parse(input);}
  if(JSON.stringify(input??null).length>1024)return reply(413,{error:"Request too large"});
  const environment=env.VERCEL_ENV==="production"?"production":"preview";
  command=presenceCommand(input,{namespace:"growhaven:presence:"+environment,roomCount,now:clock()});
  room=presenceRoom(input.token,roomCount).room;
 }catch{return reply(400,{error:"Invalid visitor request"});}
 try{
  const store=makeStore();
  if(!store)return reply(503,{error:"Shared village presence is not configured"});
  const result=parsePresence(await store(command));
  if(result.state==="full"||result.state==="rate")return reply(429,result);
  return reply(200,{...result,room,roomCount});
 }catch{return reply(503,{error:"Shared village presence unavailable"});}
}
}
export default createPresenceHandler();
