import {socialContext,socialDependencies,socialResponseHeaders} from "../server/social-http.mjs";
import {SOCIAL_PROVIDERS,isSocialProvider} from "../server/social-providers.mjs";
import {manageSocialBinding} from "../server/social-identity.mjs";
import {beginSocialLink} from "../server/social-link-flow.mjs";
import {socialAuthorizationUrl,socialProviderConfigured} from "../server/social-oauth.mjs";
export function createSocialAccountsHandler({env=process.env,deps=socialDependencies(env)}={}){
 return async(req,res)=>{
  socialResponseHeaders(res);const reply=(code,value)=>res.status(code).json(value);
  if(req.method!=="POST"){res.setHeader("Allow","POST");return reply(405,{error:"POST required"});}
  if(!/^application\/json(?:\s*;.*)?$/i.test(req.headers["content-type"]??""))return reply(415,{error:"JSON required"});
  if(Number(req.headers["content-length"]??0)>1024)return reply(413,{error:"Request too large"});
  let body;try{const raw=typeof req.body==="string"?req.body:JSON.stringify(req.body??null);if(Buffer.byteLength(raw)>1024)return reply(413,{error:"Request too large"});body=JSON.parse(raw);}catch{return reply(400,{error:"Invalid request"});}
  if(!body||typeof body!=="object"||Array.isArray(body)||!["status","link","unlink"].includes(body.op)||Object.keys(body).some(k=>!["op","provider","wallet"].includes(k))||typeof body.wallet!=="string"||(body.op!=="status"&&!isSocialProvider(body.provider)))return reply(400,{error:"Invalid request"});
  if(env.SOCIAL_LINK_ENABLED!=="true")return reply(503,{error:"Account linking is not open yet"});
  try{
   const ctx=await socialContext(req,{env,deps});
   if(ctx.session.character.wallet!==body.wallet)return reply(403,{error:"Verify the current wallet first"});
   const args={character:ctx.session.character,secret:ctx.secret,environment:ctx.environment,store:ctx.store};
   if(body.op==="status"){
    const providers=await Promise.all(SOCIAL_PROVIDERS.map(async provider=>({...await manageSocialBinding({...args,provider}),available:socialProviderConfigured(provider,env)})));
    return reply(200,{providers});
   }
   if(body.op==="unlink")return reply(200,await manageSocialBinding({...args,provider:body.provider,operation:"unlink"}));
   if(!socialProviderConfigured(body.provider,env))return reply(503,{error:"Provider unavailable"});
   const existing=await manageSocialBinding({...args,provider:body.provider});if(existing.linked)return reply(409,{error:"Account already linked"});
   const challenge=await beginSocialLink({provider:body.provider,...ctx});
   return reply(200,{url:socialAuthorizationUrl(body.provider,challenge,env)});
  }catch{return reply(403,{error:"Account linking unavailable. Verify your character first."});}
 };
}
export default createSocialAccountsHandler();
