import {socialContext,socialDependencies,socialResponseHeaders} from "../server/social-http.mjs";
import {isSocialProvider} from "../server/social-providers.mjs";
import {finishSocialLink} from "../server/social-link-flow.mjs";
import {createSocialProviderVerifier} from "../server/social-oauth.mjs";
export function createSocialCallbackHandler({env=process.env,deps=socialDependencies(env),verifyProvider=createSocialProviderVerifier({env})}={}){
 return async(req,res)=>{
  socialResponseHeaders(res);
  if(req.method!=="GET"){res.setHeader("Allow","GET");return res.status(405).json({error:"GET required"});}
  // Only fixed internal destinations; no provider error, code or token reflected.
  const finish=ok=>{res.setHeader("Location","/app/?release=v013&social="+(ok?"linked":"failed")+"#account-setup");return res.status(303).end();};
  try{
   if(typeof req.url!=="string"||req.url.length>8192)return finish(false);
   const query=new URL(req.url,"https://callback.invalid").searchParams;
   for(const name of ["provider","state","code"])if(query.getAll(name).length!==1)return finish(false);
   const provider=query.get("provider"),state=query.get("state"),code=query.get("code");
   if(query.has("error")||!isSocialProvider(provider)||!/^[A-Za-z0-9_-]{43}$/.test(state)||!code||code.length>4096)return finish(false);
   const ctx=await socialContext(req,{env,deps,callback:true});
   const result=await finishSocialLink({...ctx,provider,state,code,verifyProvider});
   return finish(result.linked);
  }catch{return finish(false);}
 };
}
export default createSocialCallbackHandler();
