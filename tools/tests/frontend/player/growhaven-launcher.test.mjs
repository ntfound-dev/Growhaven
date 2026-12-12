import test from "node:test";
import assert from "node:assert/strict";
import {rememberEntry,readEntry,openEntry,clearEntry} from "../../../../app/chain/entry-session.mjs";
import {DEPLOYED_REALM} from "../../../../app/chain/gno.mjs";
const account="g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v";
const scope={chainId:"onyx-1",realm:DEPLOYED_REALM,account};
function memory(){const m=new Map();return {getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}}
test("direct Onyx entry requires a valid routing hint and revalidated wallet",async()=>{
 const storage=memory();
 let reads=0,resumes=0;
 const adapter={resume:async a=>{assert.equal(a,account);resumes++;return scope},readFarm:async()=>{reads++;return {claimed:false}}};
 await assert.rejects(openEntry(storage,adapter),/Connect Adena/);
 rememberEntry(storage,scope);
 assert.equal(readEntry(storage).account,account);
 const session=await openEntry(storage,adapter);
 assert.equal(session.state().snapshot.claimed,false);
 assert.equal(resumes,1);assert.equal(reads,1);
 await assert.rejects(openEntry(storage,{...adapter,resume:async()=>{throw Error("Wallet changed")}}),/Wallet changed/);
 assert.equal(reads,1);
 clearEntry(storage);assert.equal(readEntry(storage),null);
 assert.throws(()=>rememberEntry(storage,{...scope,chainId:"wrong"}));
});

import {readFileSync} from "node:fs";
test("World Full launcher avoids a duplicate profile load and background account request",()=>{
 const launcher=readFileSync(new URL("../../fixtures/retired-frontend/pages/launcher.mjs",import.meta.url),"utf8");
 const full=launcher.split('if(mode==="world-full"){')[1].split('}else if(mode==="world"){')[0];
 assert.match(full,/preferExisting:true/);
 assert.doesNotMatch(full,/createWorldSceneSession|\.state\(/);
 assert.doesNotMatch(launcher,/void updatePlayLabel/);
 const entry=readFileSync(new URL("../../../../app/pages/play-entry.mjs",import.meta.url),"utf8");
 assert.match(entry,/await openWorldEntry\(/);
});

import {menuLanguage} from "../../../../app/ui/menu-language.mjs";
test("launcher defaults to English regardless of browser locale or old automatic preference",()=>{
 for(const pref of [undefined,null,"auto","en","invalid"])assert.equal(menuLanguage(pref,"id-ID"),"en");
 assert.equal(menuLanguage("id","en-US"),"id");
});
