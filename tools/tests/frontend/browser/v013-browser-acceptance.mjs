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
 await ctx.exposeBinding("fixtureSubmit",(_source,call)=>{assert.equal(call.pkg_path,WORLD_V013_REALM);assert.equal(call.func,"CreateCharacter");assert.deepEqual(call.args,["GreenFarm","male","1"]);assert.equal(call.send,"");writes++;created=true;return hash;});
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
 const page=await ctx.newPage();const entryDiagnostics=[];page.on("console",m=>{if(m.text().startsWith("Growhaven entry:"))entryDiagnostics.push(m.text());});page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());
 await page.goto(base+"/app/?ref=GH-1#account-setup");
 await page.locator("#create").waitFor({state:"visible"});
 assert.equal(await page.locator("#referral-field").isVisible(),true);assert.equal(await page.locator("#referral-code").isDisabled(),true);assert.equal(await page.locator("#referral-code").inputValue(),"");assert.match(await page.locator("#referral-help").innerText(),/This code will not be applied/);assert.match(await page.locator("#release-label").textContent(),/V0.1.3/);
 // Even a stale or injected field value must not trigger a referral transaction on this release.
 await page.locator("#referral-code").evaluate(input=>{input.value="GH-1";});
 await page.locator("#username").fill("GreenFarm");await page.locator("#create button[type=submit]").click();await page.locator("#confirmation-sheet").waitFor({state:"visible"});assert.equal(writes,0);await page.keyboard.press("Escape");await page.locator("#confirmation-sheet").waitFor({state:"hidden"});assert.equal(writes,0);await page.locator("#create button[type=submit]").click();await page.locator("#confirmation-approve").click();
 await page.locator("#identity").filter({hasText:"GreenFarm"}).waitFor({state:"visible",timeout:20000});
 assert.equal(writes,1);assert.equal(await page.locator("#enter-link").getAttribute("href"),"./play.html?mode=world-v013");
 await page.screenshot({path:"browser-evidence/v013-character.png"});
 // The production build guard must not normalize candidate routes back to V012.
 await page.goto(base+"/app/play.html?mode=world-v013");
 try{await page.waitForURL(url=>url.searchParams.get("release")==="v013"&&url.hash==="#account-setup");}catch(e){console.error("Entry diagnostic",page.url(),entryDiagnostics,{unexpected,queries,errors});throw e;}
 await page.goto(base+"/app/village.html?realm=v013",{waitUntil:"domcontentloaded"});
 await page.locator('#village-scene canvas[data-scene-ready="true"]').waitFor({state:"visible",timeout:90000});
 await page.reload({waitUntil:"domcontentloaded"});
 assert.equal(await page.locator("#village-loading .entry-masthead img").getAttribute("src"),"./assets/growhaven-logo.webp");assert.equal(await page.locator("#village-loading .entry-progress").count(),1);
 await page.locator('#village-scene canvas[data-scene-ready="true"]').waitFor({state:"visible",timeout:90000});
 await page.locator("#village-loading").waitFor({state:"hidden"});
 assert.equal(await page.locator("#village-loading").evaluate(e=>e.inert),true);assert.equal(await page.locator("body").evaluate(e=>e.classList.contains("entry-loading")),false);
 await page.goto(base+"/app/village.html?realm=v013&station=farm",{waitUntil:"domcontentloaded"});
 await page.locator('#village-scene canvas[data-scene-ready="true"]').waitFor({state:"visible",timeout:90000});
 await page.locator("#village-loading").waitFor({state:"hidden"});
 assert.equal(await page.locator("#station-panel").isVisible(),false);
 assert.ok(await page.locator("#village-map").evaluate(e=>e.classList.contains("map-expanded")));
 // A visible panel alone is insufficient: the map must fill its own viewport,
 // remain square, and keep the toolbar icons at icon scale.
 const checkMapViewport=async()=>{
  const map=await page.locator("#map-toggle > svg").boundingBox();
  const panel=await page.locator("#map-toggle").boundingBox();
  const icon=await page.locator("#village-map-trigger svg").boundingBox();
  assert.ok(map&&panel&&map.width>=panel.width-18&&map.width>=90,"Expanded map must not shrink to a HUD icon");
  assert.ok(Math.abs(map.width-map.height)<=2,"Map viewport must be square");
  assert.ok(icon&&icon.width<40&&icon.height<40,"Toolbar icon remains compact");
  assert.ok(map.x>=0&&map.x+map.width<=page.viewportSize().width+1&&map.y>=0&&map.y+map.height<=page.viewportSize().height+1,"Map must fit the screen");
  assert.equal(await page.locator("#map-station-labels").evaluate(e=>getComputedStyle(e).display!=="none"),true);
 };
 await checkMapViewport();
 async function resizeMap(width,height){
  await page.setViewportSize({width,height});
  // The visual viewport settles asynchronously after a mobile resize.
  await page.waitForFunction(({width,height})=>{
   const body=document.body.getBoundingClientRect(),map=document.querySelector("#map-toggle > svg").getBoundingClientRect();
   return Math.abs(body.width-width)<=1&&Math.abs(body.height-height)<=1&&map.width>=90&&map.x>=0&&map.right<=width+1&&map.y>=0&&map.bottom<=height+1;
  },{width,height});
  await checkMapViewport();
  const cancel=page.locator("#guide-cancel");await cancel.click({trial:true});
 }
 await resizeMap(360,640);
 await resizeMap(844,390);
 await resizeMap(390,844);

 assert.match(await page.locator("#near-station").textContent(),/Farm Gate/);
 assert.equal(await page.locator("#guide-cancel").isVisible(),true);
 await page.screenshot({path:"browser-evidence/v013-farm-gate.png"});
 await page.locator("#guide-cancel").click();
 assert.equal(await page.locator("#guide-cancel").isVisible(),false);
 for(const estate of ["chef","craftsman"]){
  await page.goto(base+"/app/village.html?realm=v013&estate="+estate,{waitUntil:"domcontentloaded"});
  await page.locator("body[data-world-version=v013][data-estate="+estate+"]").waitFor({state:"attached"});
  assert.equal(await page.locator("#return-farm").getAttribute("href"),"./village.html?realm=v013");
 }
 assert.ok(queries.some(q=>q.includes(".CharacterProfile(")));
 assert.deepEqual(unexpected,[]);assert.deepEqual(errors,[]);console.log("PASS V013 closed referral registration, exact normal character wallet payload, production route guard, estate return links (isolated wallet/RPC fixture; no broadcast)");
 await ctx.close();

 // Real production markup, styles and controllers. Only the entry bootstrap is
 // intercepted to supply a registered-player UI fixture, with no wallet writes.
 const tutorialCtx=await browser.newContext({viewport:{width:390,height:680},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 try{
  await tutorialCtx.route("**/app/pages/play-entry.mjs?*",route=>route.fulfill({contentType:"text/javascript",body:`
   import {installFarmShortcuts,installCollapsibleHud} from "../ui/world-hud.mjs";
   import {mountFarmHandbook} from "../ui/farm-handbook.mjs?v=guide-audit5";
   import {mountAdventureTutorial,adventureContext} from "../ui/adventure-tutorial.mjs?v=guide-audit5";
   const el=id=>document.getElementById(id);
   const scope={account:"registered-test-player",chainId:"onyx-1",realm:"fixture-world"};
   const area=new URLSearchParams(location.search).get("workspace")==="rancher"?"rancher":"starter",role=area==="rancher"?"Rancher":"Farmer";
   const profile={account:scope.account,snapshot:{claimed:true},inventory:{claimed:true,role},starter:{state:"CLAIMED",role},propertyId:1};
   const context=adventureContext({release:"v013",scope,profile,area});
   localStorage.setItem(context.key,JSON.stringify({index:3,skipped:false}));
   document.body.classList.add("full-world","onyx-world");
   document.body.classList.remove("entry-loading");el("entry-screen").hidden=true;
   el("chain-world-panel").hidden=false;
   for(const id of ["full-hud-action","village-travel","build-toggle"]){el(id).hidden=false;el(id).disabled=false;}
   const farml=document.createElement("button");farml.id="farmland-menu";farml.textContent="Farmland";document.querySelector(".mode").append(farml,el("build-toggle"));
   installFarmShortcuts(document,()=>false);
   const hud=installCollapsibleHud(document);
   let guide;
   mountFarmHandbook(document,{collapse:()=>hud.setExpanded(false),getWorkspace:()=>area,getSession:()=>({scope,profile}),openBag:()=>false,onOpen:()=>{},openTutorial:()=>guide.open()});
   guide=mountAdventureTutorial(document,{getContext:()=>context});guide.sync();
   document.body.dataset.tutorialFixtureReady="true";
  `}));
  const tutorialPage=await tutorialCtx.newPage(),tutorialErrors=[];
  tutorialPage.on("pageerror",e=>tutorialErrors.push(e.message));
  for(const [workspace,role,first] of [["starter","Farmer","Sow your first crop"],["rancher","Rancher","Feed your animals"]]){
  await tutorialPage.goto(base+"/app/play.html?mode=world-v013&workspace="+workspace);
  await tutorialPage.locator('body[data-tutorial-fixture-ready="true"]').waitFor({state:"attached"});
  const guide=tutorialPage.locator("#adventure-tutorial"),journal=tutorialPage.locator("#adventure-guide-journal");
  assert.equal(await guide.isVisible(),false,"Completed guide does not appear on entry");
  async function openTutorialFromMenu(){
   if(await tutorialPage.locator("#farm-menu-toggle").isHidden())await tutorialPage.locator("#farm-location-toggle").tap();
   if(await tutorialPage.locator("#farm-top-navigation").isHidden())await tutorialPage.locator("#farm-menu-toggle").tap();
   const button=tutorialPage.locator("#farm-handbook-guide");await button.tap();
   await journal.waitFor({state:"visible",timeout:5000});
   assert.equal(await tutorialPage.locator("#farm-top-navigation").isVisible(),false);
   assert.equal(await tutorialPage.locator("#farm-adventure-menu").isVisible(),false);
  }
  await openTutorialFromMenu();
  assert.ok((await journal.innerText()).includes(role+" journey"));
  assert.match(await journal.innerText(),/Your adventure begins/);
  await journal.getByRole("button",{name:"Restart",exact:true}).tap();
  assert.ok((await journal.innerText()).includes(first));
  // Opening the handbook while the guide is expanded must not intercept taps.
  await openTutorialFromMenu();
  await journal.getByRole("button",{name:"Skip guide",exact:true}).tap();
  assert.equal(await guide.isVisible(),false);
  await openTutorialFromMenu();
  await tutorialPage.screenshot({path:"browser-evidence/v013-registered-"+role.toLowerCase()+"-tutorial.png"});
  assert.deepEqual(tutorialErrors,[]);
  console.log("PASS registered "+role+" handbook: actual touch, open, restart, skip, reopen; UI fixture, no blockchain writes");
  }
 }finally{await tutorialCtx.close();}
 // Chef and Craftsman use their actual estate menu controller and dialog.
 const estateCtx=await browser.newContext({viewport:{width:390,height:680},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 try{
  await estateCtx.route("https://rpc.onyx.testnets.gno.land/**",r=>r.abort());
  await estateCtx.route("https://rpc.latest.testnets.gno.land/**",r=>r.abort());
  await estateCtx.route("https://onyx.rpc.onbloc.xyz/**",r=>r.abort());
  await estateCtx.route("**/app/pages/village-entry.mjs?*",route=>route.fulfill({contentType:"text/javascript",body:`
   import {mountVillageHUD} from "../village/village-hud.mjs?rev=guide-audit6";
   import {mountAdventureTutorial,adventureContext} from "../ui/adventure-tutorial.mjs?v=guide-audit5";
   const area=new URLSearchParams(location.search).get("estate"),role=area==="chef"?"Chef":"Craftsman";
   const scope={account:"g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec",chainId:"onyx-1",realm:"fixture-world"};
   const profile={account:scope.account,snapshot:{claimed:true},inventory:{claimed:true,role,coins:20},starter:{state:"CLAIMED",role},propertyId:1,character:{owner:scope.account,username:"Test player",gender:"female"}};
   const context=adventureContext({release:"v013",scope,profile,area});
   localStorage.setItem(context.key,JSON.stringify({index:3,skipped:false}));
   document.body.dataset.worldVersion="v013";document.body.dataset.estate=area;document.body.dataset.sharedHud="true";
   document.body.classList.remove("entry-loading");document.getElementById("village-loading").hidden=true;
   const trading={state:()=>({scope,data:profile,character:profile.character,gameplay:{available:false}})};
   let guide;
   mountVillageHUD({full:true,v012:true,release:"v013",estate:{role,title:role==="Chef"?"Kitchen & Café":"Workshop"},trading,openDirectory:()=>{},openMap:()=>{},showFeed:()=>{},guideToExit:()=>{},guideToReferral:()=>{},openVisits:()=>{},openTutorial:()=>guide.open()});
   guide=mountAdventureTutorial(document,{getContext:()=>context});guide.sync();
   document.body.dataset.tutorialFixtureReady="true";
  `}));
  const ep=await estateCtx.newPage(),estateErrors=[];ep.on("pageerror",e=>estateErrors.push(e.message));
  for(const [area,role,first] of [["chef","Chef","Cook your first recipe"],["craftsman","Craftsman","Gather your materials"]]){
   await ep.goto(base+"/app/village.html?realm=v013&estate="+area);
   await ep.locator('body[data-tutorial-fixture-ready="true"]').waitFor({state:"attached"});
   const tracker=ep.locator("#adventure-tutorial"),journal=ep.locator("#adventure-guide-journal");
   assert.equal(await tracker.isVisible(),false);
   async function openEstateTutorial(){
    if(await ep.locator("#village-menu-toggle").isHidden())await ep.locator("#village-location-toggle").tap();
    await ep.locator("#village-menu-toggle").tap();
    await ep.locator("#village-menu-guide-open").tap();
    await journal.waitFor({state:"visible",timeout:5000});
    // Native dialog remains visible during its discrete exit transition.
    const menu=ep.locator("#village-game-menu");
    assert.equal(await menu.evaluate(e=>e.open),false);
    await menu.waitFor({state:"hidden",timeout:5000});
   }
   await openEstateTutorial();assert.ok((await journal.innerText()).includes(role+" journey"));
   await journal.getByRole("button",{name:"Restart",exact:true}).tap();assert.ok((await journal.innerText()).includes(first));
   await journal.getByRole("button",{name:"Skip guide",exact:true}).tap();assert.equal(await tracker.isVisible(),false);
   await openEstateTutorial();await ep.screenshot({path:"browser-evidence/v013-registered-"+area+"-tutorial.png"});
   console.log("PASS registered "+role+" estate tutorial: actual touch, open, restart, skip, reopen; UI fixture, no blockchain writes");
  }
  assert.deepEqual(estateErrors,[]);
 }finally{await estateCtx.close();}
}finally{await browser.close();}
