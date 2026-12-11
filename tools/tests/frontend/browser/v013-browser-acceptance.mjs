import assert from "node:assert/strict";
import {mkdir} from "node:fs/promises";
import {chromium} from "playwright";
import {WORLD_V013_REALM,MARKET_V013_REALM} from "../../../../app/chain/gno-rpc.mjs";
const base=process.env.GROWHAVEN_TEST_URL||"http://127.0.0.1:4173";
const account="g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec",hash="SPRRFxgU56lfUmUyVcszVvFHYKd5BDAx5B3zhgsVxw8=";
const typed=s=>"("+JSON.stringify(s)+" string)";
await mkdir("browser-evidence",{recursive:true});
const browser=await chromium.launch({headless:true,args:["--enable-unsafe-swiftshader","--use-angle=swiftshader"]});
try{
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 let created=false,writes=0;const queries=[],unexpected=[],errors=[];
 await ctx.addInitScript(({account,hash})=>{
  localStorage.setItem("growhaven-graphics-v1","low");
  globalThis.adena={GetAccount:async()=>({status:"success",code:0,data:{address:account,chainId:"onyx-1"}}),AddEstablish:async()=>({status:"success",code:0,data:{}}),DoContract:async tx=>{const result=await globalThis.fixtureSubmit(tx.messages[0].value);return {status:"success",code:0,data:{hash:result}};}};
 },{account,hash});
 await ctx.exposeBinding("fixtureSubmit",(_source,call)=>{assert.equal(call.pkg_path,WORLD_V013_REALM);assert.equal(call.func,"CreateCharacterWithReferral");assert.deepEqual(call.args,["GreenFarm","male","1","GH-1"]);assert.equal(call.send,"");writes++;created=true;return hash;});
 await ctx.route("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js",r=>r.abort());
 await ctx.route("https://rpc.onyx.testnets.gno.land/**",async r=>{
  const u=new URL(r.request().url());let result;
  if(u.pathname==="/status")result={node_info:{network:"onyx-1"},sync_info:{catching_up:false,latest_block_height:"1749836"}};
  else if(u.pathname==="/tx")result={hash,height:"1749837",tx_result:{ResponseBase:{Error:null}}};
  else if(u.pathname==="/abci_query"){
   const expr=Buffer.from(u.searchParams.get("data").slice(2),"hex").toString("utf8"),match=expr.match(/^(.+)\.([A-Za-z]+)\((.*)\)$/);
   if(!match||![WORLD_V013_REALM,MARKET_V013_REALM].includes(match[1])){unexpected.push(expr);return r.abort();}
   queries.push(expr);const method=match[2],values={CharacterProfile:typed(created?"v1|2|"+account+"|GreenFarm|male|1|100|2592100":"uncreated"),Snapshot:typed("unclaimed"),Inventory:typed("unclaimed"),Production:typed("unclaimed"),Needs:typed("unclaimed"),Scores:typed("unclaimed"),Happiness:typed("unclaimed"),NPCQuota:typed("unclaimed"),BarterCount:"(0 int)",StarterPackState:typed("unclaimed"),TutorialState:typed("unclaimed"),StarterPropertyID:"(0 int)",UsernameAvailable:"(true bool)",FarmCount:"(0 int)",OrderCount:"(0 int)",AssetCount:"(0 int)",RankedLeaderboard:typed("v1|"+(/Wealth|All-time Referral/.test(expr)?"0":"1")),ReferralProfile:typed("v1|2|GH-2|1|Registered|0"),ReferralRewards:typed("unclaimed"),ReferralHistory:typed("v1|0|0")};
   if(!Object.hasOwn(values,method)){unexpected.push(expr);return r.abort();}
   result={response:{ResponseBase:{Error:null,Data:Buffer.from(values[method]).toString("base64")}}};
  }else{unexpected.push(u.pathname);return r.abort();}
  await r.fulfill({json:{result},headers:{"access-control-allow-origin":"*"}});
 });
 const page=await ctx.newPage();page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());
 await page.goto(base+"/app/?ref=GH-1#account-setup");
 await page.locator("#create").waitFor({state:"visible"});
 assert.equal(await page.locator("#referral-code").inputValue(),"GH-1");assert.match(await page.locator("#release-label").textContent(),/V0.1.3/);
 await page.locator("#username").fill("GreenFarm");await page.locator("#create button[type=submit]").click();await page.locator("#confirmation-sheet").waitFor({state:"visible"});assert.equal(writes,0);await page.keyboard.press("Escape");await page.locator("#confirmation-sheet").waitFor({state:"hidden"});assert.equal(writes,0);await page.locator("#create button[type=submit]").click();await page.locator("#confirmation-approve").click();
 await page.locator("#identity").filter({hasText:"GreenFarm"}).waitFor({state:"visible",timeout:20000});
 assert.equal(writes,1);assert.equal(await page.locator("#enter-link").getAttribute("href"),"./play.html?mode=world-v013");
 await page.screenshot({path:"browser-evidence/v013-character.png"});
 // The production build guard must not normalize candidate routes back to V012.
 await page.goto(base+"/app/play.html?mode=world-v013");
 try{await page.waitForURL(url=>url.searchParams.get("release")==="v013"&&url.hash==="#account-setup");}catch(e){console.error("Entry diagnostic",page.url(),await page.locator("#entry-error-text").textContent().catch(()=>""),{unexpected,queries,errors});throw e;}
 await page.goto(base+"/app/village.html?realm=v013",{waitUntil:"domcontentloaded"});
 await page.locator('#village-scene canvas[data-scene-ready="true"]').waitFor({state:"visible",timeout:90000});
 await page.reload({waitUntil:"domcontentloaded"});
 assert.equal(await page.locator("#village-loading .entry-masthead img").getAttribute("src"),"./assets/growhaven-logo.webp");assert.equal(await page.locator("#village-loading .entry-progress").count(),1);
 await page.locator('#village-scene canvas[data-scene-ready="true"]').waitFor({state:"visible",timeout:90000});
 await page.locator("#village-loading").waitFor({state:"hidden"});
 assert.equal(await page.locator("#village-loading").evaluate(e=>e.inert),true);assert.equal(await page.locator("body").evaluate(e=>e.classList.contains("entry-loading")),false);
 await page.goto(base+"/app/village.html?realm=v013&station=farm",{waitUntil:"domcontentloaded"});
 await page.locator('#village-scene canvas[data-scene-ready="true"]').waitFor({state:"visible",timeout:90000});
 const destination=page.locator("#station-panel.destination-surface");
 await destination.waitFor({state:"visible"});
 const style=await destination.evaluate(p=>{
  const header=p.querySelector(".station-title"),action=p.querySelector("#station-action"),auto=document.querySelector("#village-session-dialog");
  return {paper:getComputedStyle(p).backgroundColor,referencePaper:getComputedStyle(auto).backgroundColor,header:getComputedStyle(header).backgroundColor,referenceHeader:getComputedStyle(auto.querySelector("header")).backgroundColor,action:getComputedStyle(action).backgroundColor,height:p.getBoundingClientRect().height,width:p.getBoundingClientRect().width};
 });
 assert.equal(style.paper,style.referencePaper);assert.equal(style.header,style.referenceHeader);assert.equal(style.action,style.header);
 assert.ok(style.height<300,"destination panel must fit its content");assert.ok(style.width<=300,"compact destination panel width");
 const center=await destination.evaluate(p=>{const b=p.getBoundingClientRect();return {dx:Math.abs(b.left+b.width/2-innerWidth/2),dy:Math.abs(b.top+b.height/2-innerHeight/2),scroll:p.scrollWidth,client:p.clientWidth};});
 assert.ok(center.dx<=2&&center.dy<=2,"destination centered on portrait viewport: "+JSON.stringify(center));assert.ok(center.scroll<=center.client+1,"destination has no horizontal overflow");
 await page.screenshot({path:"browser-evidence/v013-farm-gate.png"});
 await page.locator("#guide-start").click();
 await destination.waitFor({state:"hidden"});
 assert.ok(await page.locator("#village-map").evaluate(e=>e.classList.contains("map-expanded")));
 for(const estate of ["chef","craftsman"]){
  await page.goto(base+"/app/village.html?realm=v013&estate="+estate,{waitUntil:"domcontentloaded"});
  await page.locator("body[data-world-version=v013][data-estate="+estate+"]").waitFor({state:"attached"});
  assert.equal(await page.locator("#return-farm").getAttribute("href"),"./village.html?realm=v013");
 }
 assert.ok(queries.some(q=>q.includes(".CharacterProfile(")));
 assert.deepEqual(unexpected,[]);assert.deepEqual(errors,[]);console.log("PASS V013 referral character, exact wallet payload, production route guard, estate return links (isolated wallet/RPC fixture; no broadcast)");
 await ctx.close();
}finally{await browser.close();}
