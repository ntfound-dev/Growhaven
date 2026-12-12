import {verifyOidcIdentity} from "./social-oidc.mjs";
const definitions=Object.freeze({
 google:{authorize:"https://accounts.google.com/o/oauth2/v2/auth",token:"https://oauth2.googleapis.com/token",keys:"https://www.googleapis.com/oauth2/v3/certs",issuers:["https://accounts.google.com","accounts.google.com"],scope:"openid",auth:"body"},
 telegram:{authorize:"https://oauth.telegram.org/auth",token:"https://oauth.telegram.org/token",keys:"https://oauth.telegram.org/.well-known/jwks.json",issuers:["https://oauth.telegram.org"],scope:"openid",auth:"basic"},
 discord:{authorize:"https://discord.com/oauth2/authorize",token:"https://discord.com/api/oauth2/token",user:"https://discord.com/api/v10/users/@me",scope:"identify",auth:"basic"},
 x:{authorize:"https://x.com/i/oauth2/authorize",token:"https://api.x.com/2/oauth2/token",user:"https://api.x.com/2/users/me",scope:"tweet.read users.read",auth:"basic"}
});
const challengeFormat=/^[A-Za-z0-9_-]{43}$/;
function config(provider,env){
 if(!Object.hasOwn(definitions,provider))throw Error("Unsupported provider");
 const d=definitions[provider],prefix="SOCIAL_"+provider.toUpperCase()+"_",clientId=env[prefix+"CLIENT_ID"],secret=env[prefix+"CLIENT_SECRET"],origin=env.PLAYER_AUTH_ORIGIN;
 if(typeof clientId!=="string"||!clientId||clientId.length>512||typeof secret!=="string"||!secret||secret.length>1024||typeof origin!=="string"||!origin.startsWith("https://")||new URL(origin).origin!==origin)throw Error("Provider not configured");
 return {...d,clientId,secret,redirect:origin+"/api/social-callback?provider="+provider};
}
export function socialAuthorizationUrl(provider,challenge,env=process.env){
 const c=config(provider,env);
 if(!challengeFormat.test(challenge?.state??"")||!challengeFormat.test(challenge?.codeChallenge??"")||!challengeFormat.test(challenge?.nonce??"")||challenge.codeChallengeMethod!=="S256")throw Error("Invalid authorization challenge");
 const url=new URL(c.authorize);
 const params={client_id:c.clientId,redirect_uri:c.redirect,response_type:"code",scope:c.scope,state:challenge.state,code_challenge:challenge.codeChallenge,code_challenge_method:"S256"};
 if(c.keys)params.nonce=challenge.nonce;
 url.search=new URLSearchParams(params).toString();return url.href;
}
async function requestJson(url,options,fetcher){
 const response=await fetcher(url,{...options,redirect:"error",signal:AbortSignal.timeout(5000)});
 if(!response.ok)throw Error("Provider request failed");
 const raw=await response.text();if(Buffer.byteLength(raw)>131072)throw Error("Provider response too large");
 const value=JSON.parse(raw);if(!value||typeof value!=="object"||Array.isArray(value))throw Error("Invalid provider response");return value;
}
export function createSocialProviderVerifier({env=process.env,fetcher=fetch,clock=Date.now}={}){
 return async ({provider,code,verifier,nonce})=>{
  const c=config(provider,env);
  if(typeof code!=="string"||!code||code.length>4096||!challengeFormat.test(verifier)||!challengeFormat.test(nonce))throw Error("Invalid provider callback");
  const body=new URLSearchParams({grant_type:"authorization_code",code,redirect_uri:c.redirect,client_id:c.clientId,code_verifier:verifier});
  const headers={"Content-Type":"application/x-www-form-urlencoded",Accept:"application/json"};
  if(c.auth==="basic")headers.Authorization="Basic "+Buffer.from(c.clientId+":"+c.secret).toString("base64");else body.set("client_secret",c.secret);
  const tokens=await requestJson(c.token,{method:"POST",headers,body:body.toString()},fetcher);
  let subject;
  if(c.keys){
   const jwks=await requestJson(c.keys,{headers:{Accept:"application/json"}},fetcher);
   subject=verifyOidcIdentity(tokens.id_token,{keys:jwks.keys,issuers:c.issuers,clientId:c.clientId,nonce,now:Math.floor(clock()/1000)});
  }else{
   if(typeof tokens.access_token!=="string"||!tokens.access_token||tokens.access_token.length>8192||/[\s\u0000-\u001f]/.test(tokens.access_token)||String(tokens.token_type).toLowerCase()!=="bearer")throw Error("Invalid provider token");
   const user=await requestJson(c.user,{headers:{Authorization:"Bearer "+tokens.access_token,Accept:"application/json"}},fetcher);
   subject=provider==="x"?user.data?.id:user.id;
   if(typeof subject!=="string"||!/^[0-9]{1,32}$/.test(subject))throw Error("Invalid provider subject");
  }
  // The caller receives only the immutable subject; never tokens, email or profile.
  return {provider,subject};
 };
}

export function socialProviderConfigured(provider,env=process.env){try{config(provider,env);return true;}catch{return false;}}
