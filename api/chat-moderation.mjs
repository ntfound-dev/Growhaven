import {createRedisRest} from "../server/village-presence.mjs";
import {moderationEnabled,moderatorAuthorized,listChatReports,reviewChatReport} from "../server/chat-moderation.mjs";
// Operator API: no browser/player session grants moderation privileges.
export function createChatModerationHandler({env=process.env,clock=Date.now,makeStore=()=>createRedisRest({url:env.CHAT_REPORT_REDIS_REST_URL,token:env.CHAT_REPORT_REDIS_REST_TOKEN})}={}){
 return async(req,res)=>{
  res.setHeader("Cache-Control","no-store");res.setHeader("X-Content-Type-Options","nosniff");
  const reply=(code,body)=>res.status(code).json(body);
  if(req.method!=="POST"){res.setHeader("Allow","POST");return reply(405,{error:"POST required"});}
  if(!moderationEnabled(env)||!moderatorAuthorized(req.headers.authorization,env.CHAT_MODERATOR_TOKEN))return reply(403,{error:"Moderator access unavailable"});
  if(req.headers.origin!==undefined||!/^application\/json(?:\s*;.*)?$/i.test(req.headers["content-type"]??""))return reply(403,{error:"Operator requests only"});
  if(Number(req.headers["content-length"]??0)>1024)return reply(413,{error:"Request too large"});
  let input;
  try{const raw=typeof req.body==="string"?req.body:JSON.stringify(req.body??null);if(Buffer.byteLength(raw)>1024)return reply(413,{error:"Request too large"});input=JSON.parse(raw);
   if(!input||typeof input!=="object"||Array.isArray(input)||!["list","review"].includes(input.op)||Object.keys(input).some(k=>!(input.op==="list"?["op","day","offset"]:["op","day","id","decision","seconds"]).includes(k)))throw Error("Invalid operation");
  }catch{return reply(400,{error:"Invalid operation"});}
  try{
   const store=makeStore();if(!store)throw Error("Unavailable");
   const args={store,environment:env.VERCEL_ENV==="production"?"production":"preview",now:clock(),day:input.day};
   const value=input.op==="list"?await listChatReports({...args,offset:input.offset}):await reviewChatReport({...args,id:input.id,decision:input.decision,seconds:input.seconds});
   return reply(200,value);
  }catch{return reply(400,{error:"Moderation operation unavailable"});}
 };
}
export default createChatModerationHandler();
