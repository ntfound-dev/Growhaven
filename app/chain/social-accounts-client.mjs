const endpoints=Object.freeze({google:"https://accounts.google.com/o/oauth2/v2/auth",telegram:"https://oauth.telegram.org/auth",discord:"https://discord.com/oauth2/authorize",x:"https://x.com/i/oauth2/authorize"});
export const socialProviders=Object.freeze(Object.keys(endpoints));
export function validateSocialStatus(value){
 if(!Array.isArray(value?.providers)||value.providers.length!==socialProviders.length)throw Error("Invalid account status");
 const result=new Map();
 for(const item of value.providers){
  if(!Object.hasOwn(endpoints,item?.provider)||result.has(item.provider)||typeof item.linked!=="boolean"||typeof item.available!=="boolean")throw Error("Invalid account status");
  result.set(item.provider,{linked:item.linked,available:item.available});
 }
 return result;
}
export function verifiedSocialUrl(provider,value,origin){
 if(!Object.hasOwn(endpoints,provider)||typeof value!=="string"||value.length>8192)throw Error("Invalid authorization URL");
 const url=new URL(value);
 if(url.origin+url.pathname!==endpoints[provider]||url.username||url.password||url.hash||url.searchParams.getAll("redirect_uri").length!==1||url.searchParams.get("redirect_uri")!==origin+"/api/social-callback?provider="+provider||url.searchParams.get("response_type")!=="code"||url.searchParams.get("code_challenge_method")!=="S256"||!/^[A-Za-z0-9_-]{43}$/.test(url.searchParams.get("state")??""))throw Error("Invalid authorization URL");
 return url.href;
}
export async function socialAccountRequest(wallet,op,provider,{fetcher=fetch}={}){
 if(typeof wallet!=="string"||!/^g1[023456789acdefghjklmnpqrstuvwxyz]{38}$/.test(wallet)||!["status","link","unlink"].includes(op)||(op!=="status"&&!Object.hasOwn(endpoints,provider)))throw Error("Invalid account request");
 const response=await fetcher("/api/social-accounts",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({wallet,op,...(provider?{provider}:{})}),signal:AbortSignal.timeout(12000)});
 const value=await response.json();if(!response.ok)throw Object.assign(Error("Social accounts unavailable"),{status:response.status});return value;
}
