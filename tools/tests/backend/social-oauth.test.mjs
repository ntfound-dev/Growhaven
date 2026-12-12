import test from "node:test";
import assert from "node:assert/strict";
import {generateKeyPairSync,sign} from "node:crypto";
import {verifyOidcIdentity} from "../../../server/social-oidc.mjs";
import {socialAuthorizationUrl,createSocialProviderVerifier} from "../../../server/social-oauth.mjs";
const now=1000000,nonce="a".repeat(43),verifier="b".repeat(43),state="c".repeat(43),origin="https://growhaven.example";
const env={PLAYER_AUTH_ORIGIN:origin};
for(const p of ["GOOGLE","TELEGRAM","DISCORD","X"]){env["SOCIAL_"+p+"_CLIENT_ID"]="client-"+p;env["SOCIAL_"+p+"_CLIENT_SECRET"]="secret-"+p;}
const {privateKey,publicKey}=generateKeyPairSync("rsa",{modulusLength:2048});
const jwk={...publicKey.export({format:"jwk"}),kid:"test-key",alg:"RS256",use:"sig"};
const encode=v=>Buffer.from(JSON.stringify(v)).toString("base64url");
function token(claims,header={alg:"RS256",kid:"test-key"}){const text=encode(header)+"."+encode(claims);return text+"."+sign("RSA-SHA256",Buffer.from(text),privateKey).toString("base64url");}
const claims={iss:"https://accounts.google.com",aud:"client-GOOGLE",sub:"stable-subject",nonce,iat:now,exp:now+300};
test("OIDC requires signature, issuer, audience, nonce and current expiry",()=>{
 const options={keys:[jwk],issuers:[claims.iss],clientId:claims.aud,nonce,now};
 assert.equal(verifyOidcIdentity(token(claims),options),"stable-subject");
 for(const patch of [{iss:"https://evil.example"},{aud:"wrong"},{nonce:"wrong"},{exp:now},{iat:now+100},{aud:[claims.aud,"other"]},{azp:"wrong"}])assert.throws(()=>verifyOidcIdentity(token({...claims,...patch}),options));
 assert.throws(()=>verifyOidcIdentity(token(claims,{alg:"none",kid:"test-key"}),options));
 const bad=token(claims).split(".");bad[1]=encode({...claims,sub:"forged"});assert.throws(()=>verifyOidcIdentity(bad.join("."),options));
});
test("four authorization links use exact HTTPS callbacks and minimal scopes",()=>{
 for(const p of ["google","telegram","discord","x"]){
  const url=new URL(socialAuthorizationUrl(p,{state,nonce,codeChallenge:verifier,codeChallengeMethod:"S256"},env));
  assert.equal(url.protocol,"https:");assert.equal(url.searchParams.get("redirect_uri"),origin+"/api/social-callback?provider="+p);
  assert.equal(url.searchParams.get("state"),state);assert.equal(url.searchParams.get("code_challenge_method"),"S256");
  assert.ok(!url.href.includes("secret-"));assert.ok(!url.searchParams.get("scope").includes("email"));assert.ok(!url.searchParams.get("scope").includes("phone"));
 }
 assert.throws(()=>socialAuthorizationUrl("unknown",{},env));
});
test("provider exchanges return only verified subject and pin outbound hosts",async()=>{
 const cases=[
  ["google","https://oauth2.googleapis.com/token","https://www.googleapis.com/oauth2/v3/certs",claims,"stable-subject"],
  ["telegram","https://oauth.telegram.org/token","https://oauth.telegram.org/.well-known/jwks.json",{...claims,iss:"https://oauth.telegram.org",aud:"client-TELEGRAM"},"stable-subject"],
  ["discord","https://discord.com/api/oauth2/token","https://discord.com/api/v10/users/@me",null,"12345"],
  ["x","https://api.x.com/2/oauth2/token","https://api.x.com/2/users/me",null,"12345"]
 ];
 for(const [provider,endpoint,next,claim,subject] of cases){
  const seen=[];const fetcher=async(url,opts)=>{
   seen.push(url);assert.equal(opts.redirect,"error");
   if(url===endpoint){const params=new URLSearchParams(opts.body);assert.equal(params.get("code_verifier"),verifier);assert.equal(params.get("redirect_uri"),origin+"/api/social-callback?provider="+provider);return new Response(JSON.stringify(claim?{id_token:token(claim)}:{token_type:"Bearer",access_token:"fixture-access"}));}
   assert.equal(url,next);return new Response(JSON.stringify(claim?{keys:[jwk]}:provider==="x"?{data:{id:subject}}:{id:subject}));
  };
  const result=await createSocialProviderVerifier({env,fetcher,clock:()=>now*1000})({provider,code:"fixture-code",verifier,nonce});
  assert.deepEqual(result,{provider,subject});assert.deepEqual(seen,[endpoint,next]);
 }
 await assert.rejects(createSocialProviderVerifier({env,fetcher:async()=>new Response("error",{status:401})})({provider:"discord",code:"fixture",verifier,nonce}));
});
