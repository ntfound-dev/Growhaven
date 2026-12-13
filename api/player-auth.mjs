import {playerRealm} from "../server/player-realms.mjs";
import {beginPlayerAuth,finishPlayerAuth,readPlayerSession,revokePlayerSession} from "../server/player-auth.mjs";
import {playerCookieId,playerCookie} from "../server/player-session-cookie.mjs";
import {playerAuthRateCommand} from "../server/player-auth-rate.mjs";
import {createPresenceStore} from "../server/village-presence.mjs";
const MAX_BODY=4096;
const publicCharacter=({playerId,username})=>({playerId,username});
export function createPlayerAuthHandler({env=process.env,makeStore=()=>createPresenceStore(env),getSource=req=>req.headers["x-vercel-forwarded-for"],auth={beginPlayerAuth,finishPlayerAuth,readPlayerSession,revokePlayerSession}}={}){
 return async (req,res)=>{
  res.setHeader("Cache-Control","no-store");res.setHeader("X-Content-Type-Options","nosniff");
  const reply=(code,body)=>res.status(code).json(body);
  if(req.method!=="POST"){res.setHeader("Allow","POST");return reply(405,{error:"POST required"});}
  if(env.PLAYER_AUTH_ENABLED!=="true")return reply(503,{error:"Player verification unavailable"});
  const origin=env.PLAYER_AUTH_ORIGIN;
  try{if(typeof origin!=="string"||!origin.startsWith("https://")||new URL(origin).origin!==origin||req.headers.origin!==origin||req.headers.host!==new URL(origin).host)return reply(403,{error:"Same-origin request required"});}catch{return reply(503,{error:"Player verification unavailable"});}
  if(!/^application\/json(?:\s*;.*)?$/i.test(req.headers["content-type"]??""))return reply(415,{error:"JSON required"});
  if(Number(req.headers["content-length"]??0)>MAX_BODY)return reply(413,{error:"Request too large"});
  let body;
  try{const raw=typeof req.body==="string"?req.body:JSON.stringify(req.body??null);if(Buffer.byteLength(raw)>MAX_BODY)return reply(413,{error:"Request too large"});body=JSON.parse(raw);}catch{return reply(400,{error:"Invalid request"});}
  if(!body||typeof body!=="object"||Array.isArray(body)||!["begin","finish","status","logout"].includes(body.op))return reply(400,{error:"Invalid request"});
  const fields={begin:["op","wallet","world"],finish:["op","nonce","proof"],status:["op","wallet","world"],logout:["op"]}[body.op];
  if(Object.keys(body).some(k=>!fields.includes(k)))return reply(400,{error:"Invalid request"});
  if(body.op==="status"&&(typeof body.wallet!=="string"||!/^g1[023456789acdefghjklmnpqrstuvwxyz]{38}$/.test(body.wallet)||!playerRealm(body.world)))return reply(400,{error:"Invalid player scope"});
  const environment=env.VERCEL_ENV==="production"?"production":"preview";
  const id=playerCookieId(req.headers.cookie);
  let store;
  try{
   store=makeStore();if(!store)throw Error("No store");
   const allowed=await store(playerAuthRateCommand({environment,ip:getSource(req),secret:env.PLAYER_AUTH_RATE_SECRET}));
   if(allowed===0){res.setHeader("Retry-After","60");return reply(429,{error:"Too many verification requests"});}
   if(allowed!==1)throw Error("Invalid rate response");
  }catch{return reply(503,{error:"Player verification unavailable"});}
  const config={origin,environment,store};
  try{
   if(body.op==="begin")return reply(200,await auth.beginPlayerAuth({...config,wallet:body.wallet,world:body.world}));
   if(body.op==="finish"){
    const session=await auth.finishPlayerAuth({...config,nonce:body.nonce,proof:body.proof});
    // Replacing a login invalidates the previous browser session.
    try{if(id)await auth.revokePlayerSession({...config,id});}catch{await auth.revokePlayerSession({...config,id:session.id});throw Error("Session rotation failed");}
    res.setHeader("Set-Cookie",playerCookie(session.id));return reply(200,{character:publicCharacter(session.character)});
   }
   if(body.op==="logout"){if(id)await auth.revokePlayerSession({...config,id});res.setHeader("Set-Cookie",playerCookie());return reply(200,{character:null});}
   const session=await auth.readPlayerSession({...config,id});
   const p=session?.character;
   return reply(200,{character:p?.wallet===body.wallet&&p.realm===playerRealm(body.world)?publicCharacter(p):null});
  }catch(error){
   const invalid=["AUTH_INVALID","REALM_UNAVAILABLE","CHALLENGE_EXPIRED","PROOF_INVALID","PROOF_LEGACY","PROOF_DOCUMENT","PROOF_KEY_TYPE","PROOF_SIGNER","PROOF_HIGH_S","PROOF_SIGNATURE","PROOF_ENCODING","CHALLENGE_USED","CHARACTER_MISSING"];
   const reason=invalid.includes(error?.code)?error.code:error?.code==="PROFILE_UNAVAILABLE"?"PROFILE_UNAVAILABLE":"AUTH_UNAVAILABLE";
   console.warn("Player auth",body.op,reason);
   if(!invalid.includes(reason))return reply(503,{error:"Player verification is temporarily unavailable. Try again."});
   if(reason==="PROOF_LEGACY")return reply(400,{code:"WALLET_UPDATE_REQUIRED",error:"Update Adena to version 1.24.0 or later."});
   return reply(400,{error:"Player verification could not be completed. Try a new challenge."});
  }
 };
}
export default createPlayerAuthHandler();
