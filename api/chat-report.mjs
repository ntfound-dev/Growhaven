import {createRedisRest,presenceRoom} from "../server/village-presence.mjs";
import {playerAuthRateCommand} from "../server/player-auth-rate.mjs";
import {reportEnabled,readChatEvidence,chatReportCommand,REPORT_REASONS} from "../server/chat-report.mjs";
export function createChatReportHandler({env=process.env,clock=Date.now,getSource=req=>req.headers["x-vercel-forwarded-for"],makeStore=()=>createRedisRest({url:env.CHAT_REPORT_REDIS_REST_URL,token:env.CHAT_REPORT_REDIS_REST_TOKEN}),makeRateStore=()=>createRedisRest({url:env.UPSTASH_REDIS_REST_URL,token:env.UPSTASH_REDIS_REST_TOKEN})}={}){
 return async(req,res)=>{
  res.setHeader("Cache-Control","no-store");res.setHeader("X-Content-Type-Options","nosniff");
  const reply=(code,body)=>res.status(code).json(body);
  if(req.method!=="POST"){res.setHeader("Allow","POST");return reply(405,{error:"POST required"});}
  if(!reportEnabled(env))return reply(503,{error:"Reporting unavailable"});
  if(typeof req.headers.host!=="string"||req.headers.origin!=="https://"+req.headers.host)return reply(403,{error:"Same-origin request required"});
  if(!/^application\/json(?:\s*;.*)?$/i.test(req.headers["content-type"]??""))return reply(415,{error:"JSON required"});
  if(Number(req.headers["content-length"]??0)>4096)return reply(413,{error:"Request too large"});
  let input,record;const now=clock(),environment=env.VERCEL_ENV==="production"?"production":"preview";
  try{const raw=typeof req.body==="string"?req.body:JSON.stringify(req.body??null);if(Buffer.byteLength(raw)>4096)return reply(413,{error:"Request too large"});input=JSON.parse(raw);if(!input||Object.keys(input).some(k=>!["token","evidence","reason"].includes(k))||!REPORT_REASONS.includes(input.reason))throw Error("Invalid report");
   record=readChatEvidence({secret:env.CHAT_REPORT_SECRET,evidence:input.evidence,reporter:presenceRoom(input.token,1).id,environment,now});
  }catch{return reply(400,{error:"Invalid or expired report"});}
  try{
   const store=makeStore(),rate=makeRateStore();if(!store||!rate)throw Error("Unavailable");
   const allowed=await rate(playerAuthRateCommand({environment,ip:getSource(req),secret:env.CHAT_REPORT_SECRET}));if(allowed!==1)return reply(429,{error:"Report limit reached"});
   const result=await store(chatReportCommand({record,reason:input.reason,secret:env.CHAT_REPORT_SECRET,environment,now}));
   if(result==="full")return reply(429,{error:"Report queue full"});if(!["reported","duplicate"].includes(result))throw Error("Unavailable");
   return reply(200,{status:result});
  }catch{return reply(503,{error:"Reporting unavailable"});}
 };
}
export default createChatReportHandler();
