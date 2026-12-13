import {readThreeModule} from "./three-module.mjs";
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { chromium } from "playwright";
import {overlapsPavement} from "../../../../app/world/environment.mjs";
// Regression: old rounded segment mask missed corners of the extended road plane.
const road=[{ax:0,az:0,bx:10,bz:0,w:4}];
assert.equal(overlapsPavement(road,10.79,1.99,0),true);
assert.equal(overlapsPavement(road,11.2,2.3,.55),true);
assert.equal(overlapsPavement(road,12,3,.55),false);
assert.equal(overlapsPavement([{x:0,z:0,r:9.3}],9.75,0,.62),true);

const base=process.env.GROWHAVEN_TEST_URL||"http://127.0.0.1:4173";
const out="browser-evidence";
await mkdir(out,{recursive:true});
const three=await readThreeModule();
const allCases=[
 {name:"desktop-1440",width:1440,height:900,mobile:false},
 {name:"desktop-1280",width:1280,height:720,mobile:false},
 {name:"mobile-portrait",width:390,height:844,mobile:true},
 {name:"mobile-landscape",width:844,height:390,mobile:true}
];
const suite=process.env.GROWHAVEN_TEST_SUITE||"all",selected=process.env.GROWHAVEN_TEST_CASE||"all";
assert.ok(["all","visual","onyx","crops"].includes(suite),"invalid browser suite: "+suite);
assert.ok(selected==="all"||allCases.some(c=>c.name===selected),"invalid browser viewport: "+selected);
const cases=allCases.filter(c=>selected==="all"||c.name===selected);
const onyxCases=cases.filter(c=>c.name==="desktop-1440"||c.name==="mobile-portrait");
assert.ok(!["onyx","crops"].includes(suite)||onyxCases.length>0,"Onyx shard must run an eligible viewport");
const browser=await chromium.launch({headless:true,args:["--enable-unsafe-swiftshader","--use-angle=swiftshader"]});
console.log("Browser suite: "+suite+" / "+selected);
function intersects(a,b){return a.x<b.x+b.width-.5&&a.x+a.width>b.x+.5&&a.y<b.y+b.height-.5&&a.y+a.height>b.y+.5}
async function bounds(page,selector){
 const b=await page.locator(selector).boundingBox();
 assert.ok(b&&b.width>0&&b.height>0,selector+" visible");
 const v=page.viewportSize();
 assert.ok(b.x>=-1&&b.y>=-1&&b.x+b.width<=v.width+1&&b.y+b.height<=v.height+1,selector+" exceeds viewport: "+JSON.stringify(b));
 return b;
}
// Browser-only wallet/RPC fixtures. No production code or real network writes.
async function worldScenarios(browser,c){
 const ctx=await browser.newContext({viewport:{width:c.width,height:c.height},deviceScaleFactor:1,isMobile:c.mobile,hasTouch:c.mobile});
 // This suite validates wallet/contract behavior, not visual fidelity. Desktop visual shards retain their existing graphics settings.
 if(suite==="onyx"&&c.name==="desktop-1440")await ctx.addInitScript(()=>localStorage.setItem("growhaven-graphics-v1","low"));
 const page=await ctx.newPage(),errors=[];
 page.on("pageerror",e=>{errors.push(e.message);console.error("Browser page error:",e.message);});
 // The contract address is public; this distinct test account is never signed with.
 const account="g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec";
 let state="unclaimed",walletWrites=0,livestockFixture=false;
 let cropAction=null,marketQuotaFixture=false,harvestConfirmed=false,fixtureHeight=1574173;
 const hash="SPRRFxgU56lfUmUyVcszVvFHYKd5BDAx5B3zhgsVxw8=";
 const typed=v=>'("'+v+'" string)';
 await ctx.addInitScript(({account})=>{
  globalThis.adena={
   GetAccount:async()=>({status:"success",code:0,data:{address:account,chainId:"onyx-1"}}),
   AddEstablish:async()=>({status:"success",code:0,data:{}}),
   DoContract:async()=>{window.__testWrites=(window.__testWrites||0)+1;throw Error("Isolated fixture: no transaction submitted");}
  };
 },{account});
 await ctx.route("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js",r=>r.fulfill({body:three,contentType:"text/javascript",headers:{"access-control-allow-origin":"*"}}));
 await ctx.route("https://rpc.onyx.testnets.gno.land/**",async r=>{
  const u=new URL(r.request().url());let result;
  if(u.pathname==="/status")result={node_info:{network:"onyx-1"},sync_info:{catching_up:false,latest_block_height:String(fixtureHeight)}};
  else if(u.pathname==="/abci_query"){
   const expr=Buffer.from(u.searchParams.get("data").slice(2),"hex").toString("utf8");
   const method=expr.match(/\.([A-Za-z]+)\(/)?.[1];
   const values={Snapshot:typed(state==="unclaimed"?"unclaimed":"v1|20,6,0"+"|0,false".repeat(6)),Inventory:typed(state==="unclaimed"?"unclaimed":"v2|Farmer|20,0,6,0,2,0,0,0,0"),Production:typed(state==="unclaimed"?"unclaimed":"v1"+"|0,false,0".repeat(3)),Needs:typed(state==="unclaimed"?"unclaimed":"v1|100,100,100"),Scores:typed(state==="unclaimed"?"unclaimed":"v1|1|0,0,0"),Happiness:typed(state==="unclaimed"?"unclaimed":"v1|100|0"),FarmCount:"(1 int)",OrderCount:"(0 int)",BarterCount:"(0 int)",AssetCount:livestockFixture?"(2 int)":"(0 int)",Asset:typed("v1|"+(expr.match(/Asset\((\d+)\)/)?.[1]??"1")+"|hen|"+(expr.includes("Asset(2)")?"g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v":account)+"|0"),Leaderboard:typed("v1|1"),BusinessState:typed("v1|Farmer||48,8,0,0,0,0"),ExtendedInventory:typed("v1|0,0,0,0,0,0,0,0,0"),LandState:typed("v1|7"+"|0,false".repeat(7)),WorldRules:typed("v1|60,12|40,48,240|50,6|86400"),BusinessTerms:typed("v1|80|3|2|0|false"),IrrigationState:typed("v1|6|6"),ExtendedProduction:typed("v1"+"|0,false,,0".repeat(6)),CropInventory:typed("v1|tomato,2,0|cabbage,1,0|carrot,0,0|lettuce,0,0|bellPepper,0,0|pumpkin,0,0"),CropJobs:typed("v1|,0,false,false|,0,false,false|,0,false,false"),DecorationState:typed("v1|000000000000|000000"),FacilityState:typed(expr.includes('"Farmer"')?"v1|3|0,false|0,false|0,false":expr.includes('"Craftsman"')?"v1|1|0,":"v1|1|0"),DailyTask:typed("v1|0|2|3|false"),QuestState:typed("v1|2000000000|100|100|false|false|false"),TutorialState:typed("v1|false|false|false"),Achievements:typed("v1"),SeasonalQuest:typed("v1|1|wheat|3|6|300|2000000000"),BusinessCashFlow:typed("v1|General,20,0,0,0,0,0,0,20"+"|Farmer,0,0,0,0,0,0,0,0|Rancher,0,0,0,0,0,0,0,0|Chef,0,0,0,0,0,0,0,0|Craftsman,0,0,0,0,0,0,0,0|20,20,0"),CoinSupply:typed("v1|20|0|20")};
   if(cropAction){
    const mature=cropAction==="harvest",empty=cropAction==="plant"||mature&&harvestConfirmed;
    const ready=mature?1:Math.floor(Date.now()/1000)+3600;
    values.CropJobs=typed("v1|,0,false,false|"+(empty?",0,false,false":"tomato,"+ready+",false,false")+"|,0,false,false");
    values.Inventory=typed("v2|Farmer|20,0,6,0,2,0,0,0,1");
    // Model the confirmed harvest state, rather than returning the old crop forever.
    // The fixture represents two tomatoes from a stressed crop, not a yield test.
    if(mature&&harvestConfirmed){values.CropInventory=typed("v1|tomato,2,2|cabbage,1,0|carrot,0,0|lettuce,0,0|bellPepper,0,0|pumpkin,0,0");values.BusinessState=typed("v1|Farmer||48,10,0,0,0,0");}
   }
   if(marketQuotaFixture)values.CropInventory=typed("v1|tomato,2,0|cabbage,1,0|carrot,0,0|lettuce,0,0|bellPepper,0,0|pumpkin,0,1");
   values.LaunchAt="(0 int64)";values.BalanceOf="(0 int64)";
   values.NPCQuota=typed("v1|12|0|"+((Math.floor(Date.now()/86400000)+1)*86400));
   const overviewFields={npc:"NPCQuota",inventory:"Inventory",needs:"Needs",mood:"Happiness",business:"BusinessState",extended:"ExtendedInventory",land:"LandState",businessTerms:"BusinessTerms",irrigation:"IrrigationState",jobs:"ExtendedProduction",crops:"CropInventory",cropJobs:"CropJobs",decor:"DecorationState",daily:"DailyTask",quest:"QuestState",tutorial:"TutorialState",achievements:"Achievements",cashFlow:"BusinessCashFlow"};
   values.FarmOverview=typed("v1;"+Object.entries(overviewFields).map(([k,v])=>k+"="+values[v].slice(2,-9)).join(";")+";farmer=v1|3|0,false|0,false|0,false;rancher=v1|1|0;chef=v1|1|0;craftsman=v1|1|0,");
   assert.ok(Object.hasOwn(values,method),"unexpected fixture method "+method);
   result={response:{ResponseBase:{Error:null,Data:Buffer.from(values[method]).toString("base64")}}};
  }else if(u.pathname==="/tx"){// A confirmed transaction must be readable at its confirmed height.
   fixtureHeight=Math.max(fixtureHeight,1574174);if(cropAction==="harvest")harvestConfirmed=true;result={hash,height:String(fixtureHeight),tx_result:{ResponseBase:{Error:null}}};}
  else{walletWrites++;return r.abort();}
  await r.fulfill({json:{result},headers:{"access-control-allow-origin":"*"}});
 });
 // This read-only probe exists only in the intercepted fixture module.
 async function cropWorkScenarios(){
  const source=await readFile(new URL("../../../../app/pages/game.mjs",import.meta.url),"utf8");
  let gameModuleUrl;
  await page.route(url=>url.pathname.endsWith("/app/pages/game.mjs"),r=>{
   gameModuleUrl=r.request().url();return r.fulfill({
   contentType:"text/javascript",
   body:source+`
    export function workSample(){
     return {x:player.position.x,z:player.position.z,action:chainWork?.action,
      pouch:fertilizerPouch.visible,can:can.visible,sickle:sickle.visible,seedPouch:seedPouch.visible,basket:basket.visible,
      elbow:elbows[1].rotation.x,tilt:can.rotation.x,
      impacts:particles.filter(p=>p.m.visible).map(p=>({x:p.to.x,z:p.to.z}))};
    }`
  });});
  state="claimed";
  // Gameplay shard measures movement and tools, not GPU throughput. Visual shards retain their own quality tests.
  await ctx.addInitScript(()=>localStorage.setItem("growhaven-graphics-v1","low"));
  for(const action of ["plant","water","fertilize","harvest"]){
   console.log("Crop action: "+action);
   cropAction=action;harvestConfirmed=false;fixtureHeight=1574173;
   await page.goto(base+"/app/play.html?mode=world-full");
   await page.waitForFunction(()=>document.querySelector("#world canvas")?.dataset.workspace==="starter");
   await page.waitForFunction(()=>document.querySelector("#full-hud-action")?.textContent==="Farm journal");
   assert.equal(await page.locator("#farm-top-navigation").isVisible(),false,"Claimed farm must load with menu closed");
   if(await page.locator("#farm-menu-toggle").isHidden())await page.locator("#farm-location-toggle").click();
   await page.locator("#farm-menu-toggle").click();
   await page.locator("#full-hud-action").filter({hasText:"Farm journal"}).waitFor({state:"visible"});
   if(await page.locator("#farm-camera-dock").isHidden())await page.locator("#farm-resource-toggle").click();
  if(await page.locator("#farm-menu-toggle").isHidden())await page.locator("#farm-location-toggle").click();
   assert.equal(await page.locator("#turn").isVisible(),false);assert.equal(await page.locator("#zoom").isVisible(),false);await page.locator("#farm-camera-toggle").click();const top=await bounds(page,"#farm-top-tools"),menu=await bounds(page,"#farm-menu-toggle"),graphics=await bounds(page,"#graphics-menu > summary"),rotate=await bounds(page,"#turn"),zoom=await bounds(page,"#zoom"),cameraTrigger=await bounds(page,"#farm-camera-toggle");assert.ok(!intersects(menu,graphics)&&!intersects(graphics,rotate)&&!intersects(rotate,zoom)&&!intersects(zoom,cameraTrigger)&&!intersects(menu,rotate),"Upper dock overlaps");await page.locator("#farm-camera-toggle").click();assert.equal(await page.locator("#turn").isVisible(),false);assert.ok(top.y+top.height<page.viewportSize().height*.4,"Dock must remain in upper area");assert.equal(await page.locator("#farm-menu-toggle").evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(107, 74, 43)","Compact timber menu stylesheet must be active");for(const id of ["#farm-hud-dock .brand","#farm-hud-dock .stats"]){assert.equal(await page.locator(id).evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(107, 74, 43)");}for(const id of ["#farm-menu-toggle","#farm-map-toggle","#farm-camera-toggle"]){const control=page.locator(id);assert.equal(await control.evaluate(el=>el.getBoundingClientRect().height),38);assert.equal(await control.evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(107, 74, 43)");}
   await page.locator("#farm-menu-toggle").click();assert.equal(await page.locator("#full-hud-action").isVisible(),false);assert.equal(await page.locator("#graphics-menu > summary").isVisible(),false);await page.locator("#farm-menu-toggle").click();assert.equal(await page.locator("#full-hud-action").isVisible(),true);assert.equal(await page.locator("#farm-top-navigation > #graphics-menu > summary").isVisible(),true);
   const walletTile=await bounds(page,"#chain-summary"),settingsTile=await bounds(page,"#graphics-menu > summary");
   assert.ok(walletTile.width>=90&&settingsTile.width>=90,"Wallet and Settings must fill their menu cells");
   assert.ok(!intersects(walletTile,settingsTile),"Wallet and Settings must never overlap");
   for(const id of ["#chain-summary","#graphics-menu > summary"]){assert.equal(await page.locator(id).evaluate(e=>getComputedStyle(e).color),"rgb(59, 42, 20)","Menu labels need readable ink");assert.ok(await page.locator(id).evaluate(e=>e.scrollWidth<=e.clientWidth+1),"Menu label overflow");}

   // The menu button retains focus on desktop; canvas is not natively focusable.
   await page.locator("#world canvas").evaluate(canvas=>{canvas.tabIndex=0;canvas.focus();});
   assert.equal(await page.locator("#world canvas").evaluate(canvas=>document.activeElement===canvas),true);
   assert.equal(await page.locator("#workspace-open").isVisible(),false);
   // Reach the existing inside-fence crop bed using normal movement.
   await page.keyboard.down("ArrowUp");
   try{await page.waitForFunction(()=>Number(document.querySelector("#world canvas")?.dataset.farmZ)<-3.5,{},{timeout:60000});}
   finally{await page.keyboard.up("ArrowUp");}
   await page.keyboard.down("ArrowLeft");
   try{await page.waitForFunction(()=>Number(document.querySelector("#world canvas")?.dataset.farmX)<.15,{},{timeout:30000});}
   finally{await page.keyboard.up("ArrowLeft");}
   if(action==="plant"){await page.locator("#field-seed-trigger").click();const seedDialog=page.locator("#field-seed-dialog");assert.equal(await seedDialog.locator("header").evaluate(e=>getComputedStyle(e).backgroundColor),"rgb(107, 74, 43)");assert.ok(await seedDialog.evaluate(e=>e.scrollWidth<=e.clientWidth+1));assert.equal(await page.locator("[data-field-seed=tomato] img").count(),1);await page.locator("[data-field-seed=tomato]").click();}
   assert.ok(gameModuleUrl,"Expected the actual versioned game module to load");
   await page.evaluate(async moduleUrl=>{
    const {workSample}=await import(moduleUrl);
    window.sampleWork=workSample;
    window.adena.DoContract=params=>new Promise(resolve=>{
     window.__fieldCall=params.messages[0].value;
     window.__testWrites=(window.__testWrites||0)+1;
     window.approve=hash=>resolve({status:"success",code:0,data:{hash}});
    });
   },gameModuleUrl);
   const trigger=page.locator(action==="fertilize"?"#commercial-fertilize":"#action");
   await trigger.filter({hasText:new RegExp(action,"i")}).click();
   await page.waitForFunction(()=>window.__testWrites===1);
   const call=await page.evaluate(()=>window.__fieldCall);
   assert.equal(call.func,({plant:"PlantNamedCrop",water:"WaterFarmerCrop",fertilize:"FertilizeVegetables",harvest:"HarvestVegetables"})[action]);
   if(action==="plant")assert.deepEqual(call.args,["1","tomato"]);else assert.deepEqual(call.args,["1"]);
   const waiting=await page.evaluate(()=>window.sampleWork());
   assert.equal(waiting.can,false);assert.equal(waiting.pouch,false);assert.equal(waiting.impacts.length,0);
   await page.evaluate(hash=>window.approve(hash),hash);
   const captured=await page.waitForFunction(expected=>{
    const sample=window.sampleWork();
    if(sample.action!==expected||!sample.impacts.length)return false;
    return sample;
   },action,{timeout:60000});
   const first=await captured.jsonValue();
   await captured.dispose();
   assert.equal(first.pouch,action==="fertilize");
   assert.equal(first.can,action==="water");
   assert.equal(first.sickle,action==="harvest");
   assert.equal(first.seedPouch,action==="plant");
   if(action==="water")assert.ok(first.tilt>0&&first.elbow<0,"Watering must tilt the can with a bent elbow");
   if(action==="harvest"){assert.equal(first.basket,true);assert.equal(harvestConfirmed,true,"Harvest effects require confirmed crop removal");assert.ok(fixtureHeight>=1574174,"Confirmed harvest must advance the fixture RPC height");}
   await page.waitForFunction(({x,z,action})=>{
    const sample=window.sampleWork();
    return sample.action===action && Math.hypot(sample.x-x,sample.z-z)>.55 &&
     (action==="harvest"||sample.impacts.some(p=>Math.hypot(p.x-sample.x,p.z-sample.z)<.65));
   },{...first,action},{timeout:60000});
   await page.screenshot({path:out+"/"+c.name+"-work-"+action+".jpg",type:"jpeg",quality:75});
   await page.keyboard.press("e");
   assert.equal(await page.evaluate(()=>window.__testWrites),1);
   await page.waitForFunction(()=>!window.sampleWork().action,undefined,{timeout:60000});
   const finished=await page.evaluate(()=>window.sampleWork());
   assert.equal(finished.can,false);assert.equal(finished.pouch,false);assert.equal(finished.sickle,false);assert.equal(finished.seedPouch,false);
   assert.equal(await page.locator("#coins").textContent(),"20");
   assert.equal(await page.evaluate(()=>window.__testWrites),1);
   // Each scenario has a separate disposable browser session journal.
   await page.evaluate(()=>sessionStorage.clear());
  }
  assert.equal(walletWrites,0);
  assert.deepEqual(errors,[]);
  console.log(c.name+" crop paths, tools, particle motion after wallet submission and single request passed");
 }
 async function inspectGameplaySession(){
  // Wait for mounted controls before inspecting persisted disclosure state.
  const resourceToggle=page.locator("#farm-resource-toggle"),locationToggle=page.locator("#farm-location-toggle");
  await resourceToggle.waitFor({state:"visible"});
  await locationToggle.waitFor({state:"visible"});
  await page.waitForFunction(()=>document.querySelector("#full-hud-action")?.textContent==="Farm journal");
  if(await resourceToggle.getAttribute("aria-expanded")==="false")await resourceToggle.click();
  if(await locationToggle.getAttribute("aria-expanded")==="false")await locationToggle.click();
  if(await page.locator("#farm-top-navigation").isHidden())await page.locator("#farm-menu-toggle").click();
  const sessionTrigger=page.locator("#farm-camera-dock > #gameplay-session-open");
  await sessionTrigger.waitFor({state:"visible"});
  const wallet = page.locator("#chain-world-panel");
  const writes = await page.evaluate(() => window.__testWrites || 0);
  assert.equal(await wallet.getAttribute("open"), null);
  const dock=page.locator("#farm-top-navigation");
  assert.ok(await dock.evaluate(el=>{const style=getComputedStyle(el),wallet=el.querySelector("#chain-world-panel"),graphics=el.querySelector("#graphics-menu");return style.backgroundColor==="rgb(107, 74, 43)"&&style.gap==="0px"&&[wallet,graphics].every(node=>getComputedStyle(node).backgroundColor==="rgba(0, 0, 0, 0)")&&getComputedStyle(el.querySelector(".mode")).display==="contents";}),"Navigation must share a single surface");
  await wallet.locator("summary").click();
  const walletDialog=page.locator("#farm-adventure-menu");
  await walletDialog.waitFor({state:"visible"});
  const popup=await bounds(page,"#farm-adventure-menu"),viewport=page.viewportSize();
  assert.ok(popup.width<=322&&popup.x>=0&&popup.y>=0&&popup.x+popup.width<=viewport.width+.5&&popup.y+popup.height<=viewport.height+.5,"Wallet dialog must fit on screen");
  assert.equal(await dock.isVisible(),false,"Handbook must close when Wallet opens");
  assert.ok(await walletDialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1),"Wallet dialog horizontal overflow");
  assert.equal(await walletDialog.locator(".rpc-connection-status").count(),1);
  assert.equal(await page.locator("#farm-hud-dock > .rpc-connection-status").count(),0);
  assert.equal(await page.locator("#wallet-coins").textContent(),await page.locator("#coins").textContent());
  assert.ok(await page.locator("#wallet-popover").evaluate(el=>getComputedStyle(el).backgroundColor==="rgb(251, 239, 201)"));
  assert.equal(await page.locator("#world-actions-link").isVisible(),false);
  await page.locator("#wallet-more").click();assert.equal(await page.locator("#world-actions-link").isVisible(),true);
  await page.locator("#wallet-more").click();
  assert.equal(await wallet.locator("#gameplay-session-open").count(),0);
  await walletDialog.locator("[data-close]").click();await walletDialog.waitFor({state:"hidden"});assert.equal(await dock.isVisible(),false,"Closing Wallet must not open the menu");
  assert.equal(await resourceToggle.getAttribute("aria-expanded"),"true","Wallet must preserve the right HUD preference");
  assert.equal(await sessionTrigger.isVisible(),true,"Closing Wallet must keep Auto-sign visible");
  assert.equal(await page.locator("#gameplay-session-open").isVisible(),true);
  await page.locator("#gameplay-session-open").click();
  const consent = page.locator("#gameplay-session-consent");
  const enable = page.locator("#gameplay-session-enable");
  assert.equal(await consent.isChecked(), false);assert.equal(await consent.evaluate(e=>getComputedStyle(e).width),"28px");assert.equal(await enable.evaluate(e=>getComputedStyle(e).minHeight),"54px");
  const sessionModal=page.locator("#gameplay-session-dialog");assert.equal(await sessionModal.locator(".game-risk-list li").count(),5);assert.equal(await sessionModal.locator(".session-active-summary").isVisible(),false);assert.ok(await sessionModal.evaluate(e=>e.getBoundingClientRect().width<=320&&e.scrollWidth<=e.clientWidth+1));await shot("farm-auto-sign-approval");
  const canvas=page.locator("#world canvas");
  const position=await canvas.evaluate(c=>[c.dataset.farmX,c.dataset.farmZ]);
  await page.keyboard.down("ArrowDown");
  try{await page.waitForTimeout(400);}finally{await page.keyboard.up("ArrowDown");}
  assert.deepEqual(await canvas.evaluate(c=>[c.dataset.farmX,c.dataset.farmZ]),position);
  assert.equal(await enable.isDisabled(), true);
  await consent.check();
  assert.equal(await enable.isEnabled(), true);
  await page.locator("#gameplay-session-close").click();
  await page.waitForFunction(()=>document.activeElement===document.getElementById("gameplay-session-open"));
  assert.equal(await page.evaluate(() => window.__testWrites || 0), writes);
  await page.locator("#farm-menu-toggle").click();
  await page.waitForFunction(()=>document.activeElement===document.querySelector("#world canvas"),{},{timeout:5000});
 }
 async function boot(){
  await page.goto(base+"/app/play.html?mode=world",{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>!document.body.classList.contains("entry-loading")&&!!document.querySelector("#world canvas"),{},{timeout:90000});
  await page.locator("#chain-summary").waitFor({state:"visible"});
 }
 async function shot(label){await page.screenshot({path:out+"/"+c.name+"-fixture-"+label+".png"});console.log("Fixture checkpoint: "+c.name+" / "+label);}
 try{
  if(suite==="crops"){await cropWorkScenarios();return;}
  await boot();
  await page.locator("#chain-claim").waitFor({state:"visible"});
  assert.equal(await page.locator("#coins").textContent(),"—");
  await shot("unclaimed");
  state="claimed";await boot();
  await page.waitForFunction(()=>document.getElementById("coins").textContent==="20");
  assert.equal(await page.locator("#chain-world-panel").getAttribute("open"),null);
  await page.locator("#chain-summary").click();
  assert.equal(await page.locator("#farm-scope-note").isVisible(),true);
  await page.locator("#world-open-panel").click();
  await page.locator("#world-panel").waitFor({state:"visible"});
  await shot("profile");
  assert.equal(await page.locator(".journal-item").count(),9);
  await page.locator('[data-journal-tab="production"]').click();
  assert.equal(await page.locator("#journal-inventory").isVisible(),false);
  assert.equal(await page.locator("#world-slot").isVisible(),true);
  await page.locator("#world-slot").selectOption("2");
  assert.equal(await page.locator('[data-world-production="Feed"]').isDisabled(),true);
  await shot("production");
  await page.locator('[data-journal-tab="needs"]').click();
  assert.equal(await page.locator(".journal-meter meter").count(),3);
  await shot("wellbeing");
  await page.locator("#world-close-panel").click();
  await page.locator("#chain-summary").click();
  await shot("claimed");
  await page.locator("#village-travel").click();
  await page.waitForURL("**/village.html?realm=legacy");
  await page.locator("#village-scene canvas").waitFor({state:"visible"});
  livestockFixture=true;
  await page.locator("#station-toggle").click();await page.locator("#directory [data-station=assets]").click();
  await page.locator("#livestock-product").waitFor({state:"visible"});
  const livestockTab=await page.locator("#station-views [data-station-view=browse]").evaluate(e=>{const s=getComputedStyle(e,"::before");return {radius:s.borderRadius,width:s.width};});assert.equal(livestockTab.radius,"50%");assert.ok(["32px","40px"].includes(livestockTab.width));
  assert.equal(await page.locator("#animal-buy").isDisabled(),true);
  assert.equal(await page.locator("#village-trade").isVisible(),false);
  assert.equal(await page.locator("#animal-price").textContent(),"12");assert.equal(await page.locator("#animal-buy").evaluate(e=>getComputedStyle(e).minHeight),"54px");assert.equal(await page.locator("#station-panel .station-title").evaluate(e=>getComputedStyle(e).backgroundColor),"rgb(107, 74, 43)");assert.ok(await page.locator("#station-panel").evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  assert.equal(await page.locator('[data-station-view="browse"]').textContent(),"Animal Shop");
  assert.equal(await page.locator('[data-station-view="registry"]').textContent(),"Player Market");
  assert.equal(await page.locator("#livestock-overview").count(),0);
  assert.equal(await page.locator("#animal-buy").textContent(),"Buy hen");
  assert.equal(await page.locator(".animal-selector").textContent().then(s=>s.includes("Coin")),false);
  await page.locator('[data-animal="cow"]').click();
  assert.equal(await page.locator("#animal-price").textContent(),"24");
  assert.equal(await page.locator("#animal-yield").textContent(),"2 Milk + 1 Fertilizer");
  assert.equal(await page.locator("#animal-buy").isDisabled(),true);
  await shot("livestock-market");
  assert.equal(await page.locator('[data-station-view="actions"]').isVisible(),false);
  assert.equal(await page.locator("#livestock-barn-note").count(),0);
  await page.locator('[data-station-view="registry"]').click();
  await page.locator("#livestock-trade-note").waitFor({state:"visible"});
  await page.locator('[data-market-kind="cow"]').click();
  assert.equal(await page.locator('[data-market-kind="cow"]').getAttribute("aria-pressed"),"true");
  assert.equal(await page.locator("#animal-market-content .animal-offer").count(),0);
  assert.match(await page.locator("#animal-market-content").textContent(),/Cow offers/);
  await shot("livestock-player-market");
  await page.locator("#player-market-shop").click();await page.locator("#livestock-product").waitFor({state:"visible"});
  await page.locator('[data-station-view="registry"]').click();
  // Exercise canonical decoded data in detached DOM nodes. No fixture is exposed in the production UI.
  const canonical=await page.evaluate(async ({account})=>{
   const {parseNftPortfolio}=await import("/app/chain/nft-portfolio.mjs");
   const {parseMarketPage}=await import("/app/chain/nft-market.mjs");
   const {renderCanonicalBarn,renderCanonicalAnimalMarket}=await import("/app/professions/rancher/animal-workspace.mjs");
   const typed=x=>'("'+x+'" string)',now=1800000000;
   const portfolio=parseNftPortfolio(["v1|1,hen,0,0,0,0|2,cow,1800000060,0,0,0|3,hen,1799999999,0,0,0","none","v1","none","v1|default|default"].map(typed));
   const barn=document.createElement("div");renderCanonicalBarn(barn,portfolio,{now});
   const market=document.createElement("div"),data=parseMarketPage("Asset",1,25,typed("v1|26|4,cow,"+account+",1,24,1800000600"));
   renderCanonicalAnimalMarket(market,data,{kind:"cow",now});
   return {animals:barn.querySelectorAll("[data-asset-id]").length,phases:[...barn.querySelectorAll(".animal-phase")].map(x=>x.textContent),allLocked:[...barn.querySelectorAll("button"),...market.querySelectorAll("button")].every(x=>x.disabled),offers:market.querySelectorAll(".animal-offer").length,more:market.textContent.includes("More IDs")};
  },{account});
  assert.deepEqual(canonical,{animals:3,phases:["Needs feed","Ready to collect","Producing"],allLocked:true,offers:1,more:true});
  assert.equal(await page.locator("#village-trade").isVisible(),false);
  assert.equal(await page.locator("#livestock-legacy").count(),0);
  await page.locator("#station-close").click();livestockFixture=false;
  if(await page.locator("#village-location-toggle").isVisible()&&await page.locator("#return-farm").isHidden())await page.locator("#village-location-toggle").click();await page.locator("#return-farm").click();
  await page.waitForURL("**/play.html?mode=world");
  await page.waitForFunction(()=>document.getElementById("coins").textContent==="20");
  // Walk to the existing coop approach via the central lane, not a new page.
  await page.locator("#world canvas").focus();
  // Frame-synchronous release avoids crossing the narrow coop lane on slow
  // software rendering while waiting for the automation round trip.
  await page.evaluate(async ()=>{
   const canvas=document.querySelector("#world canvas"),at=axis=>Number(canvas.dataset[axis]);
   const move=async(key,until)=>{
    const send=type=>canvas.dispatchEvent(new KeyboardEvent(type,{key,bubbles:true,cancelable:true}));
    const start=performance.now();send("keydown");
    try{while(!until()){if(performance.now()-start>65000)throw Error("Coop walk blocked: "+key+" at "+at("farmX")+", "+at("farmZ"));await new Promise(requestAnimationFrame);}}
    finally{send("keyup");}
    for(let i=0;i<12;i++)await new Promise(requestAnimationFrame);
   };
   // The coop front fence begins at z=15.39; a player of radius .44
   // needs its center below z=14.95. The old route at 14.55 drifted
   // into the fence after keyup. Use the middle of the actual corridor
   // (shop ends at z=12, coop starts at z=15.39), with braking room.
   if(at("farmZ")<13.4)await move("ArrowDown",()=>at("farmZ")>=13.6);
   if(at("farmZ")>14.3)await move("ArrowUp",()=>at("farmZ")<=14.1);
   if(at("farmZ")<12.7||at("farmZ")>14.6)throw Error("Coop approach outside safe corridor: "+at("farmZ"));
   await move("ArrowLeft",()=>document.getElementById("action").textContent==="Open My Barn");
  });
  await page.locator("#action").click();
  await page.locator("#farm-barn-dialog").waitFor({state:"visible"});
  assert.equal(await page.locator("#farm-barn-title").textContent(),"Chicken Coop");assert.equal(await page.locator("#farm-barn-dialog header").evaluate(e=>getComputedStyle(e).backgroundColor),"rgb(107, 74, 43)");assert.ok(await page.locator("#farm-barn-dialog").evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  assert.equal(await page.locator("#farm-barn-content .barn-slot-unassigned:visible").count(),3);
  assert.match(await page.locator("#farm-barn-content").textContent(),/ownership unavailable/i);
  await shot("private-chicken-coop");await page.locator("#farm-barn-close").click();
  // Invoke the real pending journal through its existing module, only in this ephemeral test context.
  await page.evaluate(async ({account,hash})=>{
   const {pendingJournal}=await import("./chain/pending-journal.mjs");
   const {chainScope}=await import("./chain/contract.mjs");
   const {WORLD_REALM,GNO_CHAIN_ID}=await import("./chain/gno-rpc.mjs");
   const scope=chainScope(GNO_CHAIN_ID,WORLD_REALM,account);
   const j=pendingJournal(sessionStorage);j.begin(scope);j.save(scope,hash);
  },{account,hash});
  await boot();
  await page.locator("#chain-check").waitFor({state:"visible"});
  assert.equal(await page.locator("#chain-claim").isVisible(),false);
  assert.equal(await page.locator("#coins").textContent(),"—");
  assert.equal(await page.locator("#village-travel").isDisabled(),true);
  assert.equal(await page.locator("#action").textContent(),"Check last action");
  assert.equal(await page.locator("#action").isDisabled(),true);
  await shot("pending-hash");
  await page.locator("#chain-check").click();
  await page.waitForFunction(()=>document.getElementById("coins").textContent==="20");
  await page.evaluate(async account=>{
   const {pendingJournal}=await import("./chain/pending-journal.mjs");
   const {chainScope}=await import("./chain/contract.mjs");
   const {WORLD_REALM,GNO_CHAIN_ID}=await import("./chain/gno-rpc.mjs");
   pendingJournal(sessionStorage).begin(chainScope(GNO_CHAIN_ID,WORLD_REALM,account));
  },account);
  await boot();
  await page.locator("#chain-review-link").waitFor({state:"visible"});
  assert.equal(await page.locator("#chain-check").isVisible(),false);
  assert.equal(await page.locator("#action").isDisabled(),true);
  await shot("unknown-request");
  await page.locator("#chain-review-link").click();
  await page.locator("#connect").click();
  await page.locator("#unknown-recovery").waitFor({state:"visible"});
  assert.equal(await page.locator("#features").isVisible(),false);
  await shot("recovery");
  await page.locator("#review-confirm").check();
  await page.locator("#reviewed").click();
  await page.locator("#features").waitFor({state:"visible"});
  assert.equal(await page.locator("#unknown-recovery").isVisible(),false);
  // World Full must never auto-expand a blocking wallet panel.
  state="unclaimed";await page.goto(base+"/app/play.html?mode=world-full",{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>document.querySelector("#farm-location-toggle")?.getAttribute("data-attention")==="true");
  assert.equal(await page.locator("#farm-top-navigation").isVisible(),false,"Claim must not open the menu");
  if(await page.locator("#farm-menu-toggle").isHidden())await page.locator("#farm-location-toggle").click();await page.locator("#farm-menu-toggle").click();
  assert.equal(await page.locator("#full-hud-action").textContent(),"Claim farm");
  assert.equal(await page.locator("#chain-world-panel").getAttribute("open"),null);
  assert.ok((await bounds(page,"#chain-world-panel")).height<=45);
  await shot("full-compact-claim");
  await page.evaluate(async account=>{const {pendingJournal}=await import("./chain/pending-journal.mjs");const {chainScope}=await import("./chain/contract.mjs");const {WORLD_FULL_REALM,GNO_CHAIN_ID}=await import("./chain/gno-rpc.mjs");pendingJournal(sessionStorage).begin(chainScope(GNO_CHAIN_ID,WORLD_FULL_REALM,account));},account);
  await page.reload({waitUntil:"domcontentloaded"});await page.waitForFunction(()=>document.querySelector("#farm-location-toggle")?.getAttribute("data-attention")==="true"&&document.querySelector("#full-hud-action")?.textContent==="Check last action");
  assert.equal(await page.locator("#farm-top-navigation").isVisible(),false,"Pending recovery must not open the menu");
  if(await page.locator("#farm-menu-toggle").isHidden())await page.locator("#farm-location-toggle").click();await page.locator("#farm-menu-toggle").click();
  assert.equal(await page.locator("#full-hud-action").textContent(),"Check last action");
  assert.equal(await page.locator("#chain-world-panel").getAttribute("open"),null);
  assert.equal(await page.locator("#action").isDisabled(),true);
  assert.equal(await page.locator("#actions").isVisible(),false);
  assert.equal(await page.locator("#chain-switch").isVisible(),false);
  await shot("full-compact-recovery");await page.locator("#full-hud-action").click();await page.locator("#full-recovery-dialog").waitFor({state:"visible"});
  assert.equal(await page.locator("#full-recovery-submit").isDisabled(),true);
  await page.locator("#full-recovery-confirm").check();await page.locator("#full-recovery-submit").click();await page.locator("#full-recovery-dialog").waitFor({state:"hidden"});
  assert.match(page.url(),/mode=world-full/);assert.equal(await page.locator("#full-hud-action").textContent(),"Claim farm");
  const wasCameraHidden=await page.locator("#farm-camera-dock").isHidden();if(wasCameraHidden)await page.locator("#farm-resource-toggle").click();await page.locator("#village-travel").click();assert.match(page.url(),/mode=world-full/);assert.match(await page.locator("#notice").textContent(),/Village Gate/);const toast=await bounds(page,"#notice"),camera=await bounds(page,".camera-tools");assert.ok(!intersects(toast,camera),"Full toast must not overlap camera controls");if(wasCameraHidden)await page.locator("#farm-resource-toggle").click();await page.goto(base+"/app/village.html?realm=full",{waitUntil:"domcontentloaded"});await page.locator("#village-scene canvas").waitFor({state:"visible"});assert.match(await page.locator("#return-farm").getAttribute("href"),/mode=world-full/);await page.locator("#station-toggle").click();await page.locator("#directory [data-station=market]").click();await page.getByText("Claim your World farm before trading.",{exact:true}).waitFor({state:"visible"});assert.equal(await page.locator("#village-connect").isVisible(),false);state="claimed";marketQuotaFixture=true;await page.reload({waitUntil:"domcontentloaded"});await page.locator("#village-scene canvas").waitFor({state:"visible"});await page.locator("#station-toggle").click();await page.locator("#directory [data-station=market]").click();await page.locator("[data-market-tab=buy]").waitFor({state:"visible"});assert.equal(await page.locator("#village-connect").isVisible(),false);assert.equal(await page.locator("#village-account").textContent(),account);assert.equal(await page.locator(".market-tabs [aria-pressed=true]").count(),1);const colors=await page.locator(".market-tabs button").evaluateAll(nodes=>nodes.map(x=>getComputedStyle(x).backgroundColor));assert.notEqual(colors[0],colors[1]);assert.equal(await page.locator("[data-market-item=seed] img").evaluate(x=>x.complete&&x.naturalWidth>0),true);await page.locator("[data-market-item=seed]").click();assert.match(await page.locator(".market-checkout").textContent(),/Buy for 4 Coin/);assert.equal(await page.locator(".market-checkout>button").evaluate(e=>getComputedStyle(e).minHeight),"54px");assert.equal(await page.locator("#station-panel .station-title").evaluate(e=>getComputedStyle(e).backgroundColor),"rgb(107, 74, 43)");assert.ok(await page.locator("#station-panel").evaluate(e=>e.scrollWidth<=e.clientWidth+1));assert.match(await page.locator(".npc-quota").textContent(),/12 \/ 12 remaining/);assert.equal(await page.locator(".market-items").evaluate(x=>getComputedStyle(x).gridTemplateColumns.split(" ").length),2);assert.equal(await page.locator(".quota-meter").evaluate(x=>x.value),12);await page.locator("[data-market-tab=sell]").click();await page.locator("[data-market-item=pumpkin]").click();assert.match(await page.locator(".npc-quota").textContent(),/0 \/ 12 remaining/);assert.equal(await page.locator(".market-checkout>button").isDisabled(),true);assert.match(await page.locator(".market-checkout>button").textContent(),/Daily limit reached/);await page.locator("[data-market-tab=buy]").click();assert.equal(await page.locator(".market-items").evaluate(x=>getComputedStyle(x).overflowY),"visible");await page.locator("[data-market-category=produce]").click();assert.equal(await page.locator("[data-market-item=seed]").count(),0);await page.locator("[data-market-tab=sell]").click();assert.equal(await page.locator("[data-market-item=seed]").count(),0);assert.equal(await page.locator("[data-market-tab=orders]").count(),0);assert.equal(await page.locator("[data-market-tab=barter]").count(),0);await page.locator("[data-market-tab=convert]").click();await page.getByText("No conversion season is currently open.",{exact:true}).waitFor({state:"visible"});assert.equal(await page.locator(".conversion-pair .market-metric").count(),2);assert.equal(await page.getByRole("button",{name:"Conversion unavailable",exact:true}).isDisabled(),true);await page.locator("#directory-back").click();await page.locator("#directory [data-station=quests]").click();await page.locator("[data-market-tab=orders]").waitFor({state:"visible"});assert.match(await page.locator(".market-board").textContent(),/Post request/);await page.getByRole("button",{name:"Post request",exact:true}).click();await page.locator("[data-pick-trade=item]").click();await page.locator("[data-trade-item=corn]").click();await page.getByRole("button",{name:"Increase quantity",exact:true}).click();await page.locator("[data-trade-ttl='21600']").click();assert.match(await page.locator(".board-preview").textContent(),/2 × Corn/);assert.equal(await page.locator("[data-trade-post=orders]").isEnabled(),true);await shot("request-composer");await page.locator("[data-market-tab=barter]").click();await page.getByRole("button",{name:"Create barter",exact:true}).click();await page.locator("[data-pick-trade=give]").click();await page.locator("[data-trade-item=pumpkin]").click();assert.equal(await page.locator("[data-trade-post=barter]").isEnabled(),true);assert.equal(await page.getByRole("button",{name:"Increase giveQty",exact:true}).isDisabled(),true);marketQuotaFixture=false;await page.locator("#sync").click();await page.waitForFunction(()=>document.querySelector(".board-error")?.textContent.includes("Not enough goods"));assert.equal(await page.locator("[data-trade-post=barter]").isDisabled(),true);assert.match(await page.locator(".board-preview").textContent(),/Not enough goods/);await shot("barter-composer");await page.locator("#directory-back").click();await page.locator("#directory [data-station=market]").click();await page.locator("[data-market-tab=buy]").waitFor({state:"visible"});await shot("full-village");marketQuotaFixture=false;
  await page.evaluate(async account=>{const {pendingJournal}=await import("./chain/pending-journal.mjs");const {chainScope}=await import("./chain/contract.mjs");const {WORLD_FULL_REALM,GNO_CHAIN_ID}=await import("./chain/gno-rpc.mjs");pendingJournal(sessionStorage).begin(chainScope(GNO_CHAIN_ID,WORLD_FULL_REALM,account));},account);await page.reload({waitUntil:"domcontentloaded"});await page.locator("#village-wallet-hud").waitFor({state:"visible"});assert.equal(await page.locator("#station-panel").isVisible(),false);await page.locator("#station-toggle").click();await page.locator("#directory [data-station=market]").waitFor({state:"visible"});assert.equal(await page.locator("#village-recovery-dialog").isVisible(),false);await page.locator("#directory [data-station=market]").click();await page.locator("[data-market-tab=buy]").waitFor({state:"visible"});await page.locator("[data-market-item=seed]").click();assert.equal(await page.locator(".market-checkout>button").isDisabled(),true);await page.locator("#village-header-review").click();await page.locator("#village-recovery-dialog").waitFor({state:"visible"});assert.equal(await page.locator("#village-reviewed").isDisabled(),true);assert.equal(await page.locator("#village-review-check").evaluate(e=>getComputedStyle(e).width),"28px");assert.equal(await page.locator("#village-reviewed").evaluate(e=>getComputedStyle(e).minHeight),"54px");assert.match(await page.locator("#village-recovery-dialog").evaluate(e=>getComputedStyle(e,"::backdrop").backgroundColor),/^rgba\(22, 27, 21, 0\.72/);await page.locator("#village-review-check").check();await page.locator("#village-reviewed").click();await page.locator("#village-recovery-dialog").waitFor({state:"hidden"});await page.locator("#village-header-review").waitFor({state:"hidden"});await page.locator(".market-checkout>button").waitFor({state:"visible"});assert.equal(await page.locator(".market-checkout>button").isEnabled(),true);
  state="claimed";await page.evaluate(()=>localStorage.removeItem("growhaven-farm-location-v1"));await page.goto(base+"/app/play.html?mode=world-full",{waitUntil:"domcontentloaded"});await page.waitForFunction(()=>document.querySelector("#full-hud-action")?.textContent==="Farm journal");assert.equal(await page.locator("#farm-top-navigation").isVisible(),false);const locationToggle=page.locator("#farm-location-toggle"),locationReadout=page.locator("#farm-location-readout");await locationToggle.waitFor({state:"visible"});assert.equal(await locationToggle.isVisible(),true);assert.equal(await locationReadout.isVisible(),false);assert.equal(await page.locator("#farm-menu-toggle").isVisible(),false);await locationToggle.click();assert.equal(await locationReadout.isVisible(),true);assert.equal(await page.locator("#farm-camera-dock").isVisible(),false,"Left disclosure must not reveal right tools");await page.locator("#farm-menu-toggle").click();await locationToggle.click();assert.equal(await page.locator("#farm-top-navigation").isVisible(),false);assert.equal(await page.locator("#farm-menu-toggle").isVisible(),false);await page.reload({waitUntil:"domcontentloaded"});await page.waitForFunction(()=>document.querySelector("#full-hud-action")?.textContent==="Farm journal");assert.equal(await locationReadout.isVisible(),false,"Left HUD preference survives refresh");await locationToggle.click();await page.locator("#farm-menu-toggle").click();await page.reload({waitUntil:"domcontentloaded"});await page.waitForFunction(()=>document.querySelector("#full-hud-action")?.textContent==="Farm journal");assert.equal(await page.locator("#farm-top-navigation").isVisible(),false,"Refresh must close the menu even if previously open");const resourceToggle=page.locator("#farm-resource-toggle"),resourceReadout=page.locator("#farm-resource-readout");await resourceToggle.waitFor({state:"visible"});assert.equal(await resourceToggle.isVisible(),true);assert.equal(await resourceReadout.isVisible(),false,"Right HUD starts hidden on desktop and mobile");for(const id of ["#farm-map-toggle","#farm-camera-toggle","#gameplay-session-open"])assert.equal(await page.locator(id).isVisible(),false,id+" starts hidden");await resourceToggle.click();assert.equal(await resourceReadout.isVisible(),true);
  async function checkHudCorners(){
   const size=page.viewportSize(),left=await bounds(page,"#farm-location-toggle"),right=await bounds(page,"#farm-resource-toggle");
   assert.ok(left.x<=12&&right.x+right.width>=size.width-12,"Both disclosure buttons must stay at the screen edges: "+JSON.stringify({size,left,right}));
   assert.ok(Math.abs(left.y-right.y)<1,"Disclosure buttons share the top alignment");
   if(await resourceReadout.isVisible()){
    const res=await bounds(page,"#farm-resource-readout"),buttons=await Promise.all(["#farm-map-toggle","#farm-camera-toggle","#gameplay-session-open"].map(id=>bounds(page,id)));
    assert.ok(res.x>=size.width*.37&&res.x+res.width<=size.width-8,"Resources must stay in the right column");
    assert.ok(buttons.every(b=>b.x>=size.width*.37&&b.x+b.width<=size.width-8&&Math.abs(b.y-buttons[0].y)<1),"Primary controls must stay on one right-aligned row");
   }
  }
  await checkHudCorners();await locationToggle.click();await checkHudCorners();await resourceToggle.click();await checkHudCorners();await locationToggle.click();await checkHudCorners();await resourceToggle.click();await checkHudCorners();
  const rightBefore=await bounds(page,"#farm-camera-dock");await locationToggle.click();const rightAfter=await bounds(page,"#farm-camera-dock");assert.ok(Math.abs(rightBefore.y-rightAfter.y)<1&&Math.abs(rightBefore.x-rightAfter.x)<1,"Left HUD must never move the right toolbar");await locationToggle.click();assert.equal(await page.locator("#farm-location-readout .mark").isVisible(),false);for(const id of ["#farm-map-toggle","#farm-camera-toggle","#gameplay-session-open"])assert.equal(await page.locator(id).isVisible(),true,id+" is restored");assert.ok(!intersects(await bounds(page,"#farm-resource-readout"),await bounds(page,"#farm-resource-toggle")));assert.ok(!intersects(await bounds(page,"#farm-resource-readout"),await bounds(page,"#farm-hud-dock .brand")));await page.locator("#farm-map-toggle").click();await page.locator("#farm-map-panel").waitFor({state:"visible"});await resourceToggle.click();assert.equal(await page.locator("#farm-map-toggle").getAttribute("aria-expanded"),"false","Hiding HUD closes the map");await page.reload({waitUntil:"domcontentloaded"});await page.waitForFunction(()=>document.querySelector("#full-hud-action")?.textContent==="Farm journal");await resourceToggle.waitFor({state:"visible"});assert.equal(await resourceReadout.isVisible(),false,"Hidden resources must survive refresh");assert.equal(await page.locator("#farm-camera-dock").isVisible(),false,"Hidden game tools must survive refresh");assert.equal(await resourceToggle.getAttribute("aria-expanded"),"false");await resourceToggle.click();await page.locator("#farm-menu-toggle").click();await page.locator("#full-hud-action").filter({hasText:"Farm journal"}).waitFor({state:"visible"});await bounds(page,"#farm-menu-toggle");await bounds(page,"#graphics-menu > summary");await page.locator("#farm-camera-toggle").click();await bounds(page,"#turn");await bounds(page,"#zoom");await page.locator("#farm-camera-toggle").click();assert.equal(await page.locator("#farm-top-navigation > #graphics-menu").count(),1);await page.locator("#graphics-menu > summary").click();await page.locator("#graphics-quality").waitFor({state:"visible"});assert.equal(await page.locator("#graphics-quality button").first().evaluate(e=>getComputedStyle(e).fontSize),"12px");assert.equal(await page.locator("#farm-top-navigation").isVisible(),false);const settingsBox=await bounds(page,"#farm-adventure-menu"),settingsViewport=page.viewportSize();assert.ok(settingsBox.y>=0&&settingsBox.y+settingsBox.height<=settingsViewport.height+.5,"Settings fits inside screen");await page.locator("#farm-adventure-menu [data-close]").click();await page.locator("#farm-adventure-menu").waitFor({state:"hidden"});assert.equal(await page.locator("#farm-top-navigation").isVisible(),false,"Settings must not reopen the menu");assert.equal(await page.locator("#graphics-menu").getAttribute("open"),null);await page.locator("#farm-adventure-menu").waitFor({state:"hidden"});assert.equal(await page.locator("#graphics-quality").isVisible(),false);await page.locator("#world canvas").focus();assert.equal(await page.locator("#seeds").textContent(),"11");assert.equal(await page.locator("#coins").textContent(),"20");assert.equal(await page.locator("#world canvas").getAttribute("data-workspace"),"starter");assert.equal(await page.locator("#world canvas").getAttribute("data-village-gate-z"),"24.65");assert.equal(await page.locator("#world canvas").getAttribute("data-farm-shops"),"poultry");assert.equal(JSON.parse(await page.locator("#world canvas").getAttribute("data-farmhouse")).x,20.5);assert.equal(await page.locator("#world canvas").getAttribute("data-owned-fields"),"7");await inspectGameplaySession();if(await page.locator("#farm-resource-readout").isHidden())await page.locator("#farm-resource-toggle").click();await page.getByRole("button",{name:"Open shared bag",exact:true}).click();assert.equal(await page.locator("[data-bag-item=tomatoSeed] strong").textContent(),"2");assert.equal(await page.locator("[data-bag-item=cabbageSeed] strong").textContent(),"1");await page.locator("#world-close-panel").click();assert.equal(await page.locator("#workspace-open").isVisible(),false);await page.evaluate(async account=>{const {WORLD_FULL_REALM,GNO_CHAIN_ID}=await import("./chain/gno-rpc.mjs");sessionStorage.setItem(JSON.stringify(["growhaven-workspace-v1",GNO_CHAIN_ID,WORLD_FULL_REALM,account]),"farmer");},account);assert.equal(await page.locator("#seeds").textContent(),"11");assert.equal(await page.locator("#coins").textContent(),"20");await page.goto(base+"/app/play.html?mode=world-full&session=1",{waitUntil:"domcontentloaded"});await inspectGameplaySession();await page.waitForFunction(()=>document.querySelector("#world canvas")?.dataset.workspace==="starter");if(await page.locator("#farm-top-navigation").isHidden())await page.locator("#farm-menu-toggle").click();await page.locator("#village-travel").click();assert.match(page.url(),/mode=world-full/);assert.match(await page.locator("#notice").textContent(),/Village Gate/);await page.goto(base+"/app/village.html?realm=full&session=1",{waitUntil:"domcontentloaded"});await page.locator('#village-scene canvas[data-scene-ready="true"]').waitFor({state:"visible",timeout:90000});assert.match(await page.locator("#return-farm").getAttribute("href"),/play\.html\?mode=world-full&session=1$/);if(await page.locator("#return-farm").isHidden())await page.locator("#village-location-toggle").click();await Promise.all([page.waitForURL("**/play.html?mode=world-full&session=1",{waitUntil:"domcontentloaded"}),page.locator("#return-farm").click()]);await inspectGameplaySession();await page.waitForFunction(()=>document.querySelector("#world canvas")?.dataset.workspace==="starter");await page.waitForFunction(()=>document.activeElement===document.querySelector("#world canvas"),{},{timeout:5000});const beforeMove=await page.locator("#world canvas").evaluate(c=>({x:Number(c.dataset.farmX),z:Number(c.dataset.farmZ)}));await page.keyboard.down("ArrowDown");try{await page.waitForFunction(before=>{const c=document.querySelector("#world canvas");return c&&Math.hypot(Number(c.dataset.farmX)-before.x,Number(c.dataset.farmZ)-before.z)>.35;},beforeMove,{timeout:20000});}finally{await page.keyboard.up("ArrowDown");}assert.equal(await page.locator("#seeds").textContent(),"11");assert.equal(await page.locator("#coins").textContent(),"20");if(await page.locator("#farm-top-navigation").isHidden())await page.locator("#farm-menu-toggle").click();await page.locator("#full-hud-action").click();await page.locator('[data-journal-tab="business"]').click();assert.equal(await page.locator("#world-panel .journal-tabs button:visible").count(),4);assert.equal(await page.locator("#world-panel .journal-header").evaluate(e=>getComputedStyle(e).backgroundColor),"rgb(107, 74, 43)");assert.ok(await page.locator("#world-panel").evaluate(e=>e.scrollWidth<=e.clientWidth+1));assert.equal(await page.locator("#world-panel .business-areas").count(),0);assert.equal(await page.locator("#world-panel .journal-tabs [aria-pressed=true]").count(),1);await page.locator("[data-business-area=fields]").click();assert.equal(await page.locator("#world-panel .journal-tabs [aria-pressed=true]").count(),1);await page.getByText("7 / 12 plots",{exact:false}).waitFor({state:"visible"});assert.equal(await page.locator("#world-business-content .field-journal-row").count(),7);assert.equal(await page.locator("#world-business-content button").count(),0);await shot("full-business");await page.locator("[data-business-area=settings]").click();await page.getByText("Current profession",{exact:true}).waitFor({state:"visible"});assert.equal(await page.locator("#world-business-content .journal-current-profession .profession-emblem svg").count(),1);assert.equal(await page.getByText("Farm finances",{exact:true}).count(),0);await page.locator("[data-business-area=overview]").click();
  assert.equal(await page.evaluate(()=>window.__testWrites||0),0);
  assert.equal(walletWrites,0);
  assert.deepEqual(errors,[],"fixture browser errors");
  console.log(c.name+" isolated Onyx scenarios passed (no real signing)");
  if(suite==="all"&&c.name==="desktop-1440")await cropWorkScenarios();
 }catch(e){await page.screenshot({path:out+"/"+c.name+"-fixture-failure.png"}).catch(()=>{});throw e;}
 finally{await ctx.close();}
}
try{
 if(suite!=="onyx"&&suite!=="crops")for(const c of cases){
  const ctx=await browser.newContext({viewport:{width:c.width,height:c.height},deviceScaleFactor:1,isMobile:c.mobile,hasTouch:c.mobile});
  const page=await ctx.newPage();
  const errors=[];
  page.on("pageerror",e=>{errors.push(e.message);console.error("Browser page error:",e.message);});
  await page.route("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js",r=>r.fulfill({body:three,contentType:"text/javascript",headers:{"access-control-allow-origin":"*"}}));
  try{
   await page.goto(base+"/app/",{waitUntil:"domcontentloaded"});
   await page.locator("#local-start").waitFor({state:"visible"});
   assert.equal(await page.locator("#world-full-start").isVisible(),false,"previous World stays in advanced tools");
   assert.equal(await page.locator("#wallet-start").isVisible(),false,"legacy World stays in advanced tools");
   assert.equal(await page.locator("#valley-start").isVisible(),false,"advanced tools collapsed");
   await page.locator(".advanced summary").click();
   assert.equal(await page.locator("#world-full-start").isVisible(),true,"legacy regression build preserves previous World");
    assert.equal(await page.locator("#valley-start").isVisible(),true,"legacy entry remains accessible");
   assert.equal(await page.locator("#wallet-start").isVisible(),true,"legacy World remains accessible");
   await page.locator(".advanced summary").click();
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"launcher horizontal overflow");assert.equal(await page.locator("#connect").evaluate(e=>getComputedStyle(e).minHeight),"54px");
   const appearance=page.locator(".legacy-appearance");
   await appearance.locator("summary").click();
   const female=appearance.locator('input[name="avatar"][value="female"]');
   await female.check();
   await page.reload();
   await appearance.locator("summary").click();
   assert.equal(await female.isChecked(),true,"offline avatar preference persists across reload");
   await appearance.locator("summary").click();
   assert.equal(await page.locator(".farm-view .scene-image").evaluate(img=>img.complete&&img.naturalWidth>0),true);
   await page.screenshot({path:out+"/"+c.name+"-launcher.png",fullPage:true});
   await page.locator("#local-start").click();
   await page.waitForFunction(()=>!document.body.classList.contains("entry-loading")&&!!document.querySelector("#world canvas"),{},{timeout:90000});
   await page.waitForFunction(()=>document.getElementById("coins").textContent!=="—");
   assert.equal(await page.locator("#chain-world-panel").isVisible(),false,"local chain controls must remain hidden");
   assert.equal(await page.locator("#village-travel").isVisible(),false);
   const canvas=await bounds(page,"#world canvas");
   assert.ok(canvas.width>=c.width-1&&canvas.height>=c.height-1);
   assert.ok(Number(await page.locator("#world canvas").getAttribute("data-render-ratio"))>=.8,"valid render budget");
   await page.mouse.move(c.width*.5,c.height*.45);await page.mouse.down();await page.mouse.move(c.width*.5,c.height*.45+50,{steps:4});await page.mouse.up();await page.waitForFunction(()=>Number(document.querySelector("#world canvas").dataset.cameraPitch)>.15);
   await page.mouse.move(c.width*.5,c.height*.45+50);await page.mouse.down();await page.mouse.move(c.width*.5,c.height*.45,{steps:4});await page.mouse.up();await page.waitForFunction(()=>Math.abs(Number(document.querySelector("#world canvas").dataset.cameraPitch))<.02);
   assert.ok(Number(await page.locator("#world canvas").getAttribute("data-meadow-tufts"))>1000,"farm meadow geometry present");
   assert.equal(await page.locator("#world canvas").getAttribute("data-turf-style"),"short-v2");
   assert.ok(Number(await page.locator("#world canvas").getAttribute("data-meadow-triangles"))<=60800,"farm grass geometry budget");
   const fpsBox=await bounds(page,"#graphics-menu > summary");
   assert.ok(!intersects(fpsBox,await bounds(page,"#zoom"))&&!intersects(fpsBox,await bounds(page,"#turn")),"FPS control overlaps camera buttons");
   await page.waitForFunction(()=>/^\d+ FPS$/.test(document.getElementById("fps-counter")?.textContent),null,{timeout:30000});
   console.log(c.name+" farm software-renderer sample: "+await page.locator("#fps-counter").textContent());
   await page.locator("#graphics-menu > summary").click();assert.equal(await page.locator("#graphics-quality button").count(),4);await page.locator("[data-quality=low]").click();
   assert.equal(await page.locator("#world canvas").getAttribute("data-graphics-quality"),"low");
   await page.locator("[data-quality=medium]").click();await page.locator("#graphics-menu > summary").click();
   const quest=await bounds(page,".quest"),mode=await bounds(page,".mode");
   assert.ok(!intersects(quest,mode),"quest overlaps mode");
   const hud=await bounds(page,".valley-hud"),pad=await bounds(page,"#pad"),action=await bounds(page,"#action");
   assert.ok(!intersects(hud,pad)&&!intersects(hud,action),"HUD overlaps play controls");
   assert.ok(!intersects(pad,action),"movement overlaps interaction");
   await bounds(page,"#turn");await bounds(page,"#zoom");
   await page.locator(".farm-satchel summary").click();
   await bounds(page,".satchel-contents");
   await page.locator("#basket-toggle").click();
   await page.waitForFunction(()=>JSON.parse(localStorage.getItem("growhaven-3d-v1")||"null")?.basketEquipped===true);
   await page.locator(".farm-satchel summary").click();
   await page.locator("#turn").click();
   await page.locator("#zoom").click();
   if(!c.mobile){
    const intercepted=await page.evaluate(()=>{
     let hit=false;
     window.addEventListener("keydown",e=>{hit=e.defaultPrevented},{once:true});
     window.dispatchEvent(new KeyboardEvent("keydown",{key:"w",cancelable:true,bubbles:true}));
     window.dispatchEvent(new KeyboardEvent("keyup",{key:"w",bubbles:true}));
     return hit;
    });
    assert.ok(intercepted,"desktop movement handler not active");
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("q");
    await page.mouse.move(c.width/2,c.height/2);
    await page.mouse.down();await page.mouse.move(c.width/2+40,c.height/2,{steps:4});await page.mouse.up();
   }
   const farmPng=await page.screenshot({path:out+"/"+c.name+"-farm.png"});
   // Screenshot-based rendering guard, not a DOM-only success check.
   const color=await page.evaluate(async src=>{const img=new Image();img.src=src;await img.decode();const c=document.createElement("canvas");c.width=img.width;c.height=img.height;const ctx=c.getContext("2d");ctx.drawImage(img,0,0);const x=Math.floor(c.width*.2),y=Math.floor(c.height*.28),w=Math.floor(c.width*.6),h=Math.floor(c.height*.42),p=ctx.getImageData(x,y,w,h).data;let black=0,green=0;for(let i=0;i<p.length;i+=4){if(p[i]<24&&p[i+1]<24&&p[i+2]<24)black++;if(p[i+1]>p[i]*1.08&&p[i+1]>p[i+2]*1.12&&p[i+1]>55)green++;}return {black:black/(p.length/4),green:green/(p.length/4)};},"data:image/png;base64,"+farmPng.toString("base64"));
   assert.ok(color.black<.35,"scene contains an excessive black surface: "+JSON.stringify(color));
   await page.reload({waitUntil:"domcontentloaded"});
   await page.waitForFunction(()=>!document.body.classList.contains("entry-loading")&&!!document.querySelector("#world canvas"),{},{timeout:90000});
   await page.locator(".farm-satchel summary").click();
   assert.equal(await page.locator("#basket-toggle").textContent(),"Unequip basket");
   if(!c.mobile){
    await page.goto(base+"/app/play.html?mode=world",{waitUntil:"domcontentloaded"});
    await page.locator("#entry-connect").waitFor({state:"visible",timeout:30000});
    assert.equal(await page.locator("#entry-screen").getAttribute("data-state"),"wallet");
    assert.equal(await page.locator("#entry-screen .entry-progress").isVisible(),false);assert.equal(await page.locator("#entry-connect").evaluate(e=>getComputedStyle(e).minHeight),"54px");assert.ok(await page.locator("#entry-screen").evaluate(e=>e.scrollWidth<=e.clientWidth+1));
    assert.equal(await page.locator("#entry-error-details, #entry-error-text").count(),0,"Diagnostics must stay out of the player UI");
    assert.match(page.url(),/play\.html\?mode=world/);
    assert.equal(await page.locator("#world canvas").count(),0,"wallet-free entry must not create a signed farm");
    assert.equal(await page.locator("#entry-recovery a").count(),0,"No separate wallet help link");
    await page.locator("#entry-screen .entry-back").click();
    await page.locator("#connect").waitFor({state:"visible"});
    assert.equal(await page.locator("#features").isVisible(),false,"wallet-free visit must not expose signed state");
   }
   await page.goto(base+"/app/village.html?realm=legacy",{waitUntil:"domcontentloaded"});
   await page.locator("#village-scene canvas").waitFor({state:"visible",timeout:90000});
   await page.waitForFunction(()=>Number(document.getElementById("village-position").getAttribute("cy"))>59);
   assert.ok(Number(await page.locator("#village-scene canvas").getAttribute("data-render-ratio"))>=.8,"valid village render budget");
   assert.equal(await page.locator("#village-scene canvas").getAttribute("data-boundary-sides"),"4");
   assert.equal(await page.locator("#village-scene canvas").getAttribute("data-plaza-seating"),"4");
   assert.ok(Number(await page.locator("#village-scene canvas").getAttribute("data-meadow-tufts"))>2000,"dense village meadow geometry present");
   assert.equal(await page.locator("#village-scene canvas").getAttribute("data-turf-style"),"short-v2");
   assert.equal(await page.locator("#village-scene canvas").getAttribute("data-path-vegetation-overlaps"),"0","no grass, flowers or shrubs inside pavement clearance");
   assert.ok(Number(await page.locator("#village-scene canvas").getAttribute("data-garden-shrubs"))>0,"garden shrubs retained");
   assert.equal(await page.locator("#village-scene canvas").getAttribute("data-garden-foliage"),"layered-leaves");
   assert.equal(await page.locator("#village-scene canvas").getAttribute("data-civic-hall"),null,"legacy route retains its original civic model");
   assert.ok(Number(await page.locator("#village-scene canvas").getAttribute("data-garden-leaf-instances"))>270,"garden and perimeter foliage batched");
   assert.ok(Number(await page.locator("#village-scene canvas").getAttribute("data-garden-trees"))>0,"garden trees retained");
   assert.equal(await page.locator("#village-scene canvas").getAttribute("data-path-tree-overlaps"),"0","tree canopies clear of roads");
   assert.ok(Number(await page.locator("#village-scene canvas").getAttribute("data-meadow-triangles"))<130000,"village grass geometry budget");
   assert.equal(await page.locator("#village-scene canvas").getAttribute("data-graphics-quality"),"medium","quality shared across scenes");
   await page.waitForFunction(()=>/^\d+ FPS$/.test(document.getElementById("fps-counter")?.textContent),null,{timeout:30000});
   console.log(c.name+" village software-renderer sample: "+await page.locator("#fps-counter").textContent());
   await page.locator("#graphics-menu > summary").click();await page.locator("[data-quality=high]").click();await page.locator("[data-quality=auto]").click();await page.locator("#graphics-menu > summary").click();
   await bounds(page,"#map-toggle");
   await page.locator("#map-toggle").click();assert.equal(await page.locator("#map-toggle").getAttribute("aria-expanded"),"true");await bounds(page,"#map-toggle");
   await page.locator("#map-toggle").click();assert.equal(await page.locator("#map-toggle").getAttribute("aria-expanded"),"false");
   assert.equal(await page.locator("#station-panel").isVisible(),false);
   assert.ok(!intersects(await bounds(page,".village-dock"),await bounds(page,".movement")),"village controls overlap");
   await page.locator("#station-toggle").click();
   await bounds(page,"#station-panel");
   await page.locator("#directory [data-station=market]").click();
   assert.equal(await page.locator("#station-title").textContent(),"Market");
   assert.equal(await page.locator("#directory").isVisible(),false);
   await page.locator('[data-station-view="actions"]').click();
   await page.locator("#village-connect").waitFor({state:"visible"});
   await page.locator('[data-station-view="browse"]').click();
   assert.equal(await page.locator("#village-connect").isVisible(),false);
   await page.locator("#guide-start").click();
   assert.equal(await page.locator("#station-panel").isVisible(),false);
   assert.equal(await page.locator("#map-toggle").getAttribute("aria-expanded"),"true");
   await page.locator("#guide-cancel").click();
   assert.equal(await page.locator("#guide-cancel").isVisible(),false);
   await page.locator("#map-toggle").click();
   await page.locator("#station-toggle").click();
   assert.equal(await page.locator("#directory").isVisible(),true);
   await page.locator("#station-close").click();
   assert.equal(await page.locator("#station-panel").isVisible(),false);
   await page.screenshot({path:out+"/"+c.name+"-village.png"});
   const marker=()=>page.locator("#village-position").evaluate(el=>({x:Number(el.getAttribute("cx")),y:Number(el.getAttribute("cy"))}));
   const initial=await marker(),padBox=await bounds(page,"#village-pad"),x=padBox.x+padBox.width/2,y=padBox.y+padBox.height/2;
   const moved=()=>page.waitForFunction(start=>{const e=document.getElementById("village-position");return Number(e.getAttribute("cx"))>start.x+.12&&Number(e.getAttribute("cy"))>start.y+.12;},initial,{timeout:15000});
   if(c.mobile){
    const cdp=await ctx.newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y,id:1}]});
    await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:x+padBox.width*.23,y:y+padBox.width*.23,id:1}]});
    try{await moved();}finally{await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await cdp.detach();}
   }else{
    await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+padBox.width*.23,y+padBox.width*.23,{steps:4});
    try{await moved();}finally{await page.mouse.up();}
   }
   await page.waitForFunction(()=>!document.getElementById("village-pad").classList.contains("held"));
   const stopped=await marker();await page.waitForTimeout(350);const after=await marker();
   assert.ok(Math.hypot(stopped.x-after.x,stopped.y-after.y)<.06,"joystick movement must stop on release");
   assert.equal(await page.locator("#village-knob").evaluate(el=>el.style.transform),"translate(0px, 0px)");
   await page.screenshot({path:out+"/"+c.name+"-village-walking.png"});
   // Walk toward the south perimeter in portrait, rather than only testing the spawn view.
   if(c.name==="mobile-portrait"){
    await page.locator("#village-scene canvas").focus();await page.keyboard.down("ArrowDown");
    try{await page.waitForFunction(()=>Number(document.getElementById("village-position").getAttribute("cy"))>90,null,{timeout:90000});}finally{await page.keyboard.up("ArrowDown");}
    await page.screenshot({path:out+"/"+c.name+"-village-perimeter.png"});
    // Approach the now-open livestock frontage from the south. No directory shortcut.
    await page.keyboard.down("ArrowRight");
    try{await page.waitForFunction(()=>Number(document.getElementById("village-position").getAttribute("cx"))>72.9,null,{timeout:90000});}finally{await page.keyboard.up("ArrowRight");}
    await page.keyboard.down("ArrowUp");
    try{await page.waitForFunction(()=>document.getElementById("station-toggle").dataset.facility==="assets",null,{timeout:90000});}finally{await page.keyboard.up("ArrowUp");}
    assert.match(await page.locator("#station-toggle").textContent(),/Interact · Livestock/);
    await page.locator("#station-toggle").click();assert.equal(await page.locator("#station-title").textContent(),"Livestock exchange");
    assert.equal(await page.locator("#guide-start").isVisible(),false);
    await page.locator("#livestock-product").waitFor({state:"visible"});
    assert.equal(await page.locator("#animal-buy").isDisabled(),true);
    assert.equal(await page.locator("#village-trade").isVisible(),false);
    await bounds(page,"#animal-buy");
    await page.screenshot({path:out+"/"+c.name+"-livestock-interaction.png"});
    assert.equal(await page.locator('[data-station-view="actions"]').isVisible(),false);
    await page.locator('[data-station-view="registry"]').click();await page.locator("#livestock-trade-note").waitFor({state:"visible"});await page.locator("#station-close").click();
   }
   await page.goto(base+"/app/world-play.html",{waitUntil:"domcontentloaded"});
   await page.locator(".play-world-link").waitFor({state:"visible"});
   assert.equal(await page.locator("#features").isVisible(),false,"no unsigned World controls");
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"World tools horizontal overflow");
   await page.screenshot({path:out+"/"+c.name+"-world-tools.png",fullPage:true});
   if(!c.mobile||c.name==="mobile-portrait"){
    for(const route of ["network.html","economy.html","grow.html","world.html"]){
     const response=await page.goto(base+"/app/"+route,{waitUntil:"domcontentloaded"});
     assert.ok(response?.ok(),"secondary route unavailable: "+route);
     assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"horizontal overflow on "+route);
     await page.screenshot({path:out+"/"+c.name+"-"+route.replace(".html","")+".png",fullPage:true});
    }
   }
   if(!c.mobile||c.name==="mobile-portrait"){
    await page.goto(base+"/app/asset-catalog.html",{waitUntil:"domcontentloaded"});await page.waitForURL("**/village.html?realm=full&station=assets&view=registry");
    await page.locator("#village-collection").waitFor({state:"visible"});await page.locator("[data-collection-view=guide]").click();assert.ok(await page.locator("#village-collection .asset-tile").count()>=6);await page.locator("#village-scene canvas").waitFor({state:"visible"});
   }
   assert.deepEqual(errors,[],"uncaught browser errors");
   console.log(c.name+" passed");
  }catch(e){
   await page.screenshot({path:out+"/"+c.name+"-failure.png"}).catch(()=>{});
   throw e;
  }finally{await ctx.close()}
 }
 if(suite!=="visual")for(const c of onyxCases)await worldScenarios(browser,c);
}finally{await browser.close()}
