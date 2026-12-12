import test from "node:test";
import assert from "node:assert/strict";
import {socialProviders,validateSocialStatus,verifiedSocialUrl,socialAccountRequest} from "../../../../app/chain/social-accounts-client.mjs";
const origin="https://growhaven.example",wallet="g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v";
test("provider status is complete and rejects duplicate or forged entries",()=>{
 const providers=socialProviders.map(provider=>({provider,linked:false,available:true}));
 assert.equal(validateSocialStatus({providers}).size,4);
 assert.throws(()=>validateSocialStatus({providers:[providers[0],providers[0],providers[2],providers[3]]}));
 assert.throws(()=>validateSocialStatus({providers:providers.map(p=>({...p,linked:"true"}))}));
});
test("authorization navigation only accepts the selected provider and own callback",()=>{
 const u=new URL("https://discord.com/oauth2/authorize");u.search=new URLSearchParams({redirect_uri:origin+"/api/social-callback?provider=discord",response_type:"code",code_challenge_method:"S256",state:"a".repeat(43)}).toString();
 assert.equal(verifiedSocialUrl("discord",u.href,origin),u.href);
 assert.throws(()=>verifiedSocialUrl("google",u.href,origin));
 const bad=new URL(u);bad.searchParams.set("redirect_uri","https://evil.example");assert.throws(()=>verifiedSocialUrl("discord",bad.href,origin));
 assert.throws(()=>verifiedSocialUrl("discord","javascript:alert(1)",origin));
});
test("status request carries current wallet only and uses same origin credentials",async()=>{
 const value=await socialAccountRequest(wallet,"status",undefined,{fetcher:async(url,options)=>{assert.equal(url,"/api/social-accounts");assert.equal(options.credentials,"same-origin");assert.deepEqual(JSON.parse(options.body),{wallet,op:"status"});return new Response(JSON.stringify({providers:[]}));}});
 assert.deepEqual(value,{providers:[]});
 await assert.rejects(socialAccountRequest(wallet,"link","evil",{fetcher:()=>{throw Error("must not fetch");}}));
});
