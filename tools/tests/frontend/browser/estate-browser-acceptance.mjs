import {readThreeModule} from "./three-module.mjs";
import assert from "node:assert/strict";
import {villageMapCoordinate} from "../../../../app/village/village-layout.mjs";
import {professionScene} from "../../../../app/world/profession-estates.mjs";
import {mkdir} from "node:fs/promises";
import {chromium} from "playwright";
const base=process.env.GROWHAVEN_TEST_URL||"http://127.0.0.1:4173";
const three=await readThreeModule();
await mkdir("browser-evidence",{recursive:true});
async function walkToQuest(page){
 await page.locator("#village-loading").waitFor({state:"hidden",timeout:90000});
 const canvas=page.locator("#village-scene canvas");
 await canvas.focus();
 // Follow the game's marked road using real keyboard input. Read the route
 // and walk its waypoints; collision geometry is never bypassed.
 await page.waitForFunction(()=>document.querySelector("#station-toggle").dataset.facility==="quests"||document.querySelector("#map-guide-line").getAttribute("points").trim().length>0,null,{timeout:30000});
 const read=()=>page.evaluate(()=>{
  const marker=document.querySelector("#village-position"),line=document.querySelector("#map-guide-line");
  return {x:Number(marker.getAttribute("cx")),y:Number(marker.getAttribute("cy")),yaw:Number(document.querySelector("#village-scene canvas").dataset.cameraYaw||0),near:document.querySelector("#station-toggle").dataset.facility,route:line.getAttribute("points").trim().split(/\s+/).filter(Boolean).map(p=>p.split(",").map(Number))};
 });
 // Keep following the route actually shown by the game. The router refreshes
 // after movement; a saved polyline can become stale around a tight corner.
 let waypoints=(await read()).route,stalls=0;
 const deadline=Date.now()+120000;
 for(let step=0;step<240&&Date.now()<deadline;step++){
  const s=await read();if(s.near==="quests")break;
  while(waypoints.length&&Math.hypot(waypoints[0][0]-s.x,waypoints[0][1]-s.y)<=.38)waypoints.shift();
  if(!waypoints.length)waypoints=s.route.filter(([x,y])=>Math.hypot(x-s.x,y-s.y)>.38);
  if(!waypoints.length)throw Error("Quest route ended before arrival: "+JSON.stringify(s));
  const [tx,ty]=waypoints[0],dx=tx-s.x,dy=ty-s.y,distance=Math.hypot(dx,dy);
  const u=dx*Math.cos(s.yaw)-dy*Math.sin(s.yaw),v=dx*Math.sin(s.yaw)+dy*Math.cos(s.yaw);
  const keys=[];
  if(Math.abs(u)>=Math.abs(v)*.45&&Math.abs(u)>.10)keys.push(u>0?"ArrowRight":"ArrowLeft");
  if(Math.abs(v)>=Math.abs(u)*.45&&Math.abs(v)>.10)keys.push(v>0?"ArrowDown":"ArrowUp");
  if(!keys.length)throw Error("Missing movement direction");
  const stride=Math.min(.65,Math.max(.15,distance-.2));
  // Reacquire the scene's keyboard focus after any HUD or viewport update.
  await canvas.focus();
  let stalled=false;
  try{
   for(const key of keys)await page.keyboard.down(key);
   await page.waitForFunction(({x,y,stride})=>{const m=document.querySelector("#village-position");return document.querySelector("#station-toggle").dataset.facility==="quests"||Math.hypot(Number(m.getAttribute("cx"))-x,Number(m.getAttribute("cy"))-y)>=stride;},{x:s.x,y:s.y,stride},{timeout:5000});
  }catch(error){
   if(error.name!=="TimeoutError")throw error;
   stalled=true;
  }finally{for(const key of keys)await page.keyboard.up(key);}
  const after=await read();
  if(after.near==="quests")break;
  if(stalled){
   stalls++;
   const diagnostic=await page.evaluate(()=>({focus:document.activeElement?.tagName,ready:document.querySelector("#village-scene canvas")?.dataset.sceneReady,visible:!document.hidden,stationOpen:!document.querySelector("#station-panel").hidden,dialogs:[...document.querySelectorAll("dialog[open]")].map(d=>d.id)}));
   console.warn("Quest movement stalled",JSON.stringify({position:after,waypoint:[tx,ty],diagnostic,stalls}));
   if(stalls>=3)throw Error("Quest road blocked: "+JSON.stringify({position:after,waypoint:[tx,ty],diagnostic}));
   // Release all keys before retrying a freshly observed guide. No teleport,
   // direct coordinates, collision bypass or relaxed arrival assertion.
   waypoints=after.route;
  }else{
   stalls=0;
   // Refresh the route at each reached waypoint instead of keeping an old turn.
   if(Math.hypot(tx-after.x,ty-after.y)<=.38)waypoints=after.route;
  }
 }
 const position=await read(),layout=professionScene(true,true,null),quest=layout.approach(layout.stations.find(s=>s.id==="quests"));
 assert.equal(position.near,"quests","Reach Quest Board by walking the real route: "+JSON.stringify(position));
 assert.ok(Math.abs(position.x-villageMapCoordinate(quest.x))<=villageMapCoordinate(2.65+1.8)-50&&Math.abs(position.y-villageMapCoordinate(quest.z))<=villageMapCoordinate(2.65)-50+.1,JSON.stringify(position));
}
async function captureDialog(page,id,name){const modal=page.locator(id);await modal.waitFor({state:"visible"});const layout=await modal.evaluate(e=>{const r=e.getBoundingClientRect(),header=e.querySelector("header"),style=getComputedStyle(e),primary=[...e.querySelectorAll(".game-primary,.game-primary-fallback")].filter(b=>b.getClientRects().length&&getComputedStyle(b).backgroundColor==="rgb(86, 115, 75)");return {width:innerWidth,left:r.left,right:r.right,scroll:e.scrollWidth,client:e.clientWidth,font:style.fontSize,header:getComputedStyle(header).backgroundColor,backdrop:getComputedStyle(e,"::backdrop").backgroundColor,modal:e.matches(":modal"),primary:primary.length,primaryHeight:primary[0]?.getBoundingClientRect().height??0};});assert.equal(layout.width,360);assert.ok(layout.left>=0&&layout.right<=360&&layout.scroll<=layout.client+1,JSON.stringify(layout));assert.equal(layout.font,id==="#village-game-menu"?"13px":"14px");assert.equal(layout.header,"rgb(107, 74, 43)");assert.match(layout.backdrop,/^rgba\(22, 27, 21, 0\.72/);assert.equal(layout.modal,true);assert.ok(layout.primary<=1);if(layout.primary)assert.ok(layout.primaryHeight>=54);await page.screenshot({path:"browser-evidence/round1-"+name+"-360.png"});}

async function showHud(page){
 for(const [toggle,control] of [["#village-location-toggle","#village-menu-toggle"],["#village-resource-toggle","#village-map-trigger"]]){
  await page.locator(toggle).waitFor({state:"visible"});if(await page.locator(control).isHidden())await page.locator(toggle).click();
 }
}
async function captureHud(page,name,viewport={width:360,height:800}){
 await showHud(page);
 const info=await page.locator("#village-game-hud").evaluate(e=>{
  const visible=b=>b.getClientRects().length&&getComputedStyle(b).visibility!=="hidden";
  const rect=b=>{const r=b.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height};};
  const buttons=[...e.querySelectorAll("#village-menu-toggle,#village-right-tools button")].filter(visible).map(b=>{
   const s=getComputedStyle(b),icon=b.querySelector("svg");
   return {id:b.id,...rect(b),bg:s.backgroundColor,border:s.borderTopWidth,edge:s.borderBottomWidth,font:s.fontSize,icon:icon?rect(icon):null};
  });
  const title=document.querySelector(".village-header>div"),heading=title.querySelector("h1"),brand=title.querySelector(".village-brand"),titleStyle=getComputedStyle(title);
  const plaques=[...document.querySelectorAll(".destination-hint,#village-next-hint")].filter(visible).map(b=>{const s=getComputedStyle(b);return {bg:s.backgroundColor,border:s.borderTopWidth,edge:s.borderTopColor};});
  const wallet=document.querySelector("#village-wallet-hud");
  return {width:innerWidth,height:innerHeight,compact:!document.body.hasAttribute("data-estate"),walletVisible:!!wallet&&visible(wallet),buttons,dock:rect(document.querySelector(".village-dock")),header:rect(document.querySelector(".village-header")),gate:rect(document.querySelector("#return-farm")),titleRect:rect(title),title:{bg:titleStyle.backgroundColor,border:titleStyle.borderTopWidth,edge:titleStyle.borderTopColor,font:getComputedStyle(heading).fontSize,brand:brand?.textContent,brandVisible:!!brand&&!!visible(brand),brandFont:brand?getComputedStyle(brand).fontSize:null,brandAbove:!!brand&&rect(brand).bottom<=rect(heading).top},plaques};
 });
 // Preserve real browser evidence even if a design invariant fails.
 await page.screenshot({path:"browser-evidence/round2-hud-"+name+"-"+viewport.width+".png"});
 assert.equal(info.width,viewport.width);assert.equal(info.height,viewport.height);
 for(const b of info.buttons){
  assert.equal(b.bg,"rgb(107, 74, 43)");assert.equal(b.border,"2px");assert.equal(b.edge,"4px");
  assert.equal(b.font,"12px",b.id+" font");
  assert.ok(b.left>=0&&b.right<=info.width&&b.bottom<=info.height,JSON.stringify(b));
  if(info.compact){assert.equal(b.height,38,b.id+" height");assert.equal(b.icon?.width,16);assert.equal(b.icon?.height,16);}
 }
 assert.ok(info.dock.left>=0&&info.dock.right<=info.width);
 assert.equal(await page.locator("#near-station").evaluate(e=>e.closest("button")===null),true);
 if(info.compact){
  const top=info.buttons.filter(b=>["village-menu-toggle","village-map-trigger","village-camera-toggle","village-session-toggle"].includes(b.id));
  assert.equal(top.length,4);
  for(const b of top){assert.ok(b.top>=0&&b.bottom<=info.height,"HUD must fit on screen");}
  for(let i=0;i<top.length;i++)for(let j=i+1;j<top.length;j++){const a=top[i],b=top[j];assert.ok(a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top,"HUD controls must not overlap");}
  assert.ok(info.titleRect.left>=0&&info.titleRect.right<=info.width,"Location plaque fits");
  assert.deepEqual(info.title,{bg:"rgb(107, 74, 43)",border:"2px",edge:"rgb(59, 42, 20)",font:"10px",brand:"Growhaven",brandVisible:true,brandFont:info.width<=400?"14px":"15px",brandAbove:true});
  for(const plaque of info.plaques)assert.deepEqual(plaque,{bg:"rgb(251, 239, 201)",border:"2px",edge:"rgb(107, 74, 43)"});
 }
 for(const selector of ["#station-toggle:not(.near-facility)","#phone-shortcut"]){
  const control=page.locator(selector);
  if(await control.isVisible()){
   const dimensions=await control.evaluate(e=>{
    const r=e.getBoundingClientRect(),s=getComputedStyle(e),icon=getComputedStyle(e,"::before");
    const node=[...e.childNodes].find(n=>n.nodeType===Node.TEXT_NODE&&n.textContent.trim());
    const range=document.createRange();if(node)range.selectNodeContents(node);
    const label=node?range.getBoundingClientRect():null;
    return {w:r.width,h:r.height,radius:s.borderTopLeftRadius,bottom:r.bottom,font:s.fontSize,icon:icon.width,label:label?{top:label.top,bottom:label.bottom,left:label.left,right:label.right}:null};
   });
   assert.ok(Math.abs(dimensions.w-dimensions.h)<=1,JSON.stringify(dimensions));assert.equal(dimensions.radius,"999px");
   if(info.compact){
    assert.equal(dimensions.w,56);assert.equal(dimensions.h,56);assert.equal(dimensions.font,"12px");assert.equal(dimensions.icon,"22px");
    assert.ok(dimensions.label&&dimensions.label.top>=dimensions.bottom&&dimensions.label.bottom<=info.height&&dimensions.label.left>=0&&dimensions.label.right<=info.width,JSON.stringify(dimensions));
   }
  }
 }
}
const shard=process.env.GROWHAVEN_ESTATE_SHARD||"all";
assert.ok(["all","locked","connected","desktop","mobile"].includes(shard),"Invalid estate shard");
console.log("Estate shard: "+shard);
const browser=await chromium.launch({headless:true,args:["--enable-unsafe-swiftshader","--use-angle=swiftshader"]});
try{
 if(shard==="all"||shard==="locked"){
 // Real village panel at 360 CSS pixels, with an isolated locked wallet.
 const lockedContext=await browser.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 try{
  await lockedContext.addInitScript(()=>{const failure=()=>({status:"failure",code:2000,type:"WALLET_LOCKED",message:"Adena is Locked."});globalThis.adena={GetAccount:async()=>failure(),AddEstablish:async()=>failure()};localStorage.setItem("growhaven-farm-location-v1","closed");localStorage.setItem("growhaven-farm-resources-v1","closed");});
  await lockedContext.route("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js",r=>r.fulfill({body:three,contentType:"text/javascript",headers:{"access-control-allow-origin":"*"}}));
  await lockedContext.route("https://rpc.onyx.testnets.gno.land/**",r=>r.abort());
  const page=await lockedContext.newPage();await page.goto(base+"/app/village.html?realm=v012",{waitUntil:"domcontentloaded"});await page.locator("#village-scene canvas").waitFor({state:"visible",timeout:45000});await page.locator("#village-next-hint").waitFor({state:"visible"});assert.equal(await page.locator("#village-scene canvas").getAttribute("data-livestock-facing"),String(-Math.PI/2));assert.equal(await page.locator("#village-scene canvas").getAttribute("data-civic-hall"),"two-storey");assert.equal(await page.locator("#village-scene canvas").getAttribute("data-market-hall"),"walkable");assert.equal(await page.locator("#village-scene canvas").getAttribute("data-market-stalls"),"6");assert.equal(await page.locator("#village-scene canvas").getAttribute("data-market-architecture"),"arcade-market");assert.equal(await page.locator("#village-scene canvas").getAttribute("data-livestock-building"),"livestock-trading-hall");assert.equal(await page.locator("#village-scene canvas").getAttribute("data-livestock-counters"),"3");assert.equal(await page.locator("#village-scene canvas").getAttribute("data-livestock-display-pens"),null);assert.equal(await page.locator("#village-next-hint").textContent(),"Next: visit the Quest Board");assert.equal(await page.locator("#village-menu-toggle").isVisible(),true);assert.equal(await page.locator("#village-map-trigger").isVisible(),true);assert.equal(await page.locator("#village-scene canvas").getAttribute("data-avatar-presentation"),"preview");assert.equal(await page.locator("#village-appearance-status").isVisible(),true);await showHud(page);const assertCorners=async()=>{const a=await page.locator("#village-location-toggle").boundingBox(),b=await page.locator("#village-resource-toggle").boundingBox(),w=page.viewportSize().width;assert.ok(a.x<=10&&b.x+b.width>=w-10,"Village toggles stay at opposite edges");};await assertCorners();for(const size of [{width:800,height:360},{width:360,height:800}]){await page.setViewportSize(size);await page.waitForFunction(({width,height})=>{const r=document.querySelector("#village-scene").getBoundingClientRect(),p=document.querySelector("#village-pad").getBoundingClientRect(),d=document.querySelector(".village-dock").getBoundingClientRect();return Math.abs(r.width-width)<2&&Math.abs(r.height-height)<2&&p.bottom>height-50&&p.bottom<=height&&d.right<=width&&d.bottom<=height;},size);await assertCorners();}const rightBefore=await page.locator("#village-right-tools").boundingBox();await page.locator("#village-location-toggle").click();const rightAfter=await page.locator("#village-right-tools").boundingBox();await assertCorners();assert.ok(Math.abs(rightBefore.y-rightAfter.y)<1&&Math.abs(rightBefore.x-rightAfter.x)<1,JSON.stringify({rightBefore,rightAfter}));await page.locator("#village-location-toggle").click();await captureHud(page,"first-visit");await showHud(page);await page.locator("#village-map-trigger").click();await captureHud(page,"map-open");await showHud(page);await page.locator("#village-map-trigger").click();await page.locator("#village-camera-toggle").click();await captureHud(page,"photo-open");await page.locator("#village-camera-toggle").click();await page.setViewportSize({width:844,height:390});await captureHud(page,"landscape",{width:844,height:390});await showHud(page);await page.locator("#village-map-trigger").click();await captureHud(page,"landscape-map",{width:844,height:390});await showHud(page);await page.locator("#village-map-trigger").click();await page.setViewportSize({width:360,height:800});await page.locator("#phone-shortcut").click();await page.locator("#town-feed").waitFor({state:"visible"});await page.locator("#feed-close").click();await page.locator("#station-toggle").click();await page.locator("#station-panel").waitFor({state:"visible"});await page.locator("#station-close").click();await page.goto(base+"/app/village.html?realm=v012&station=quests",{waitUntil:"domcontentloaded"});await walkToQuest(page);await page.locator("#station-toggle").click();
  const card=page.locator("#village-wallet-card.quest-wallet-locked");await card.waitFor({state:"visible",timeout:45000});
  assert.equal(await page.locator("#village-wallet-label").textContent(),"Your wallet is locked");assert.equal(await page.locator("#village-wallet-status").textContent(),"Unlock Adena to see village requests.");
  assert.equal(await page.locator("#village-connect").isEnabled(),true);
  const geometry=await card.evaluate(e=>{const button=e.querySelector("#village-connect"),panel=e.closest("#station-panel"),rect=panel.getBoundingClientRect(),style=getComputedStyle(button);return {icon:getComputedStyle(e,"::before").width,height:button.getBoundingClientRect().height,width:button.getBoundingClientRect().width,card:e.clientWidth,border:style.borderBottomWidth,radius:style.borderTopLeftRadius,left:rect.left,right:rect.right,viewport:innerWidth,scroll:panel.scrollWidth,client:panel.clientWidth};});
  assert.equal(geometry.icon,"56px");assert.equal(geometry.height,54);assert.ok(Math.abs(geometry.width-geometry.card)<=1);assert.equal(geometry.border,"6px");assert.equal(geometry.radius,"14px");assert.equal(geometry.viewport,360);assert.ok(geometry.left>=0&&geometry.right<=360&&geometry.scroll<=geometry.client+1);
  await page.screenshot({path:"browser-evidence/quest-wallet-locked-360.png"});
  await page.locator("#village-connect").click();await card.waitFor({state:"visible"});assert.doesNotMatch(await card.textContent(),/WALLET_LOCKED|2000/);
  for(const [view,name] of [["orders","requests"],["barter","barter"],["rankings","leaderboard"],["referral","referral"]]){
   await page.locator('[data-quest-view="'+view+'"]').click();
   const panel=page.locator("#station-panel");
   assert.ok(await panel.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
   assert.equal(await page.locator("#quest-board-tabs").evaluate(e=>getComputedStyle(e).position),"sticky");
   assert.equal(await page.locator("#quest-board-tabs button").first().evaluate(e=>getComputedStyle(e,"::before").width),"40px");
   assert.equal(await page.locator(".station-title .station-navigation").count(),1);
   assert.equal(await page.locator("#directory-back").isVisible(),false);
   assert.equal(await page.locator("#guide-start").isVisible(),true);
   const sticky=await panel.evaluate(e=>{const h=e.querySelector(".station-title"),t=e.querySelector("#quest-board-tabs"),s=getComputedStyle(e);return {header:h.getBoundingClientRect().height,tabs:t.getBoundingClientRect().height,padding:parseFloat(s.scrollPaddingTop),tabTop:parseFloat(getComputedStyle(t).top),inset:parseFloat(getComputedStyle(h).top)};});assert.ok(sticky.padding>=sticky.header+sticky.tabs&&Math.abs(sticky.tabTop-sticky.header-sticky.inset)<=1);assert.ok(sticky.header<=48,"Locked Quest Board header must fit one row");
   if(view==="orders"||view==="barter"){const fits=await page.locator("#village-connect").evaluate(e=>{const r=e.getBoundingClientRect(),p=e.closest("#station-panel").getBoundingClientRect();return r.bottom<=p.bottom-6&&r.top>=0&&r.bottom<=innerHeight;});assert.ok(fits,"Connect Adena must fit without scrolling");}
   if(view==="referral"){assert.equal(await page.locator(".rank-empty strong").textContent(),"Invitations coming soon");assert.equal(await page.locator(".rank-subtabs,.rank-period").count(),0);assert.equal(await page.locator(".rank-empty svg path").getAttribute("d"),"M3 11l9-8 9 8M5 10v11h14V10M10 21v-7h4v7");}
   if(view==="rankings"){assert.equal(await page.locator(".rank-tab").count(),7);assert.equal(await page.locator('.rank-tab[aria-pressed=true]').evaluate(e=>getComputedStyle(e).backgroundColor),"rgb(242, 193, 78)");}
   await page.screenshot({path:"browser-evidence/quest-"+name+"-360.png"});
  }
  await page.locator("#station-close").click();await showHud(page);await page.locator("#village-menu-toggle").click();await captureDialog(page,"#village-game-menu","menu-locked");await page.locator("#village-menu-wallet").click();await page.locator("#village-wallet-details summary").click();await captureDialog(page,"#village-game-menu","menu-locked-details");await page.locator("#village-game-menu [data-close]").click();await showHud(page);await page.locator("#village-session-toggle").click();await captureDialog(page,"#village-session-dialog","auto-sign-locked");await page.locator("#village-session-dialog [data-close]").click();
 }finally{await lockedContext.close();}
 console.log("PASS locked estate and HUD");
 }
 if(shard==="all"||shard==="connected"){
 // Render the genuine v012 Quest UI with a read-only wallet session fixture.
 // The fixture supplies inventory only; no write method can submit a transaction.
 const connectedContext=await browser.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 try{
  await connectedContext.route("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js",r=>r.fulfill({body:three,contentType:"text/javascript",headers:{"access-control-allow-origin":"*"}}));
  await connectedContext.route("https://rpc.onyx.testnets.gno.land/**",r=>r.abort());
  // Match the application module regardless of its cache-busting revision.
  // Exclude the fixture's own import to avoid intercepting it recursively.
  let tradeFixtureRequests=0;
  await connectedContext.route(url=>url.pathname==="/app/village/village-trade.mjs"&&!url.searchParams.has("fixture-original"),r=>{tradeFixtureRequests++;return r.fulfill({contentType:"text/javascript",body:`
   export * from "./village-trade.mjs?fixture-original";
   import {createVillageSession as original} from "./village-trade.mjs?fixture-original";
   export function createVillageSession(){
    const scope={account:"g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec",realm:"gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/growhaven_v0_1_2"};
    const data={account:scope.account,character:{id:2,owner:scope.account,username:"Kiwkiw",gender:"female"},inventory:{claimed:true,coins:56,wheat:8,corn:12},business:{used:20,capacity:48,stock:{}},orders:[],barters:{rows:[]}};
    let grant=false,expiresAt=0;const state=new URLSearchParams(location.search).get("fixturePending"),pending=state==="hash"?{state:"hash",hash:"A".repeat(64)}:state==="request"?{state:"request"}:null;const expired=new URLSearchParams(location.search).has("fixtureExpired");if(expired){grant=true;expiresAt=Math.floor(Date.now()/1000)-60;}return original({resume:async()=>scope,connect:async()=>scope,recovery:()=>pending,read:async()=>{if(new URLSearchParams(location.search).has("fixtureSlowAvatar"))await new Promise(resolve=>setTimeout(resolve,1800));return data;},receipt:async()=>({status:"pending",hash:pending?.hash}),sessionStatus:()=>grant?{available:true,active:!expired&&Date.now()/1000<expiresAt,address:"fixture-session",expiresAt}:{available:true},enableGameplay:async()=>{grant=true;expiresAt=Math.floor(Date.now()/1000)+600;},endGameplay:async()=>{grant=false;},submit:async()=>{throw Error("Read-only fixture");}});
   }
  `});});
  const page=await connectedContext.newPage();await page.addInitScript(()=>{window.addEventListener("growhaven:village-ready",()=>{const c=document.querySelector("#village-scene canvas");window.firstAvatarAtReveal={gender:c?.dataset.avatarGender,hair:c?.dataset.avatarFemaleHair};},{once:true});});await page.goto(base+"/app/village.html?realm=v012&station=quests&fixtureSlowAvatar=1",{waitUntil:"domcontentloaded"});await walkToQuest(page);assert.ok(tradeFixtureRequests>0,"Connected wallet fixture must intercept the application trade module");assert.deepEqual(await page.evaluate(()=>window.firstAvatarAtReveal),{gender:"female",hair:"3"},"The first revealed frame must contain the verified avatar");await page.locator("#station-toggle").click();
  await page.locator("#quest-header-balance").waitFor({state:"visible",timeout:45000});
  assert.ok(await page.locator("#station-panel .station-title").evaluate(e=>e.getBoundingClientRect().height<=72));assert.equal(await page.locator(".quest-balance-coin").textContent(),"56 Coin");assert.equal(await page.locator(".quest-balance-bag").textContent(),"Bag 20/48");assert.doesNotMatch(await page.locator("#quest-header-balance").textContent(),/·/);
  for(const [view,name] of [["orders","requests"],["barter","barter"],["rankings","leaderboard"],["referral","referral"]]){
   await page.locator('[data-quest-view="'+view+'"]').click();
   const panel=page.locator("#station-panel");
   await panel.evaluate(e=>{e.scrollTop=0;});
   assert.ok(await panel.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
   if(view==="orders"||view==="barter"){
    const action=page.locator(".market-board .board-primary").first();await action.waitFor({state:"visible"});
    assert.match(await action.textContent(),view==="orders"?/Post request/:/Create barter/);
    const layout=await action.evaluate(e=>{const r=e.getBoundingClientRect(),p=e.closest("#station-panel"),bounds=p.getBoundingClientRect(),tabs=p.querySelector("#quest-board-tabs").getBoundingClientRect(),title=p.querySelector(".board-filters").getBoundingClientRect();return {actionTop:r.top,actionBottom:r.bottom,headingTop:title.top,tabsBottom:tabs.bottom,panelBottom:bounds.bottom,scrollTop:p.scrollTop,viewport:innerHeight};});
    assert.ok(layout.scrollTop===0&&layout.headingTop>=layout.tabsBottom-1&&layout.actionTop>=layout.tabsBottom&&layout.actionBottom<=Math.min(layout.panelBottom-6,layout.viewport),"Primary action and filters must be fully visible at 360px: "+JSON.stringify(layout));
   }
   await page.screenshot({path:"browser-evidence/quest-connected-"+name+"-360.png"});
  }
  // Close Quest Board before opening the real Auto-sign dialog with the simulated grant.
  await page.locator("#station-close").click();await showHud(page);await page.locator("#village-menu-toggle").click();await captureDialog(page,"#village-game-menu","menu-connected");await page.locator("#village-menu-inventory").click();await page.locator("[data-bag-grid]").waitFor({state:"visible"});assert.ok(await page.locator(".adventure-slot").count()>0);await page.locator("[data-bag-filter=Seeds]").click();await page.locator("[data-bag-filter=All]").click();await captureDialog(page,"#village-game-menu","inventory");await page.locator('[data-menu-page="inventory"] [data-menu-back]').click();await page.locator("#village-menu-character").click();await page.locator(".character-stage").waitFor({state:"visible"});assert.equal(await page.locator(".character-need").count(),3);await page.locator("#adventure-character-art[data-portrait=female]").waitFor({state:"visible"});assert.equal(await page.locator("#village-scene canvas").getAttribute("data-avatar-gender"),"female");assert.equal(await page.locator("#village-scene canvas").getAttribute("data-avatar-female-hair"),"3");await captureDialog(page,"#village-game-menu","character");await page.locator('[data-menu-page="character"] [data-menu-back]').click();await page.locator("#village-menu-settings").click();assert.equal(await page.locator("#graphics-quality").isVisible(),true);assert.equal(await page.locator("[data-player-setting]").count(),3);const motion=page.locator("[data-player-setting=motion]");await motion.click();assert.equal(await motion.getAttribute("aria-checked"),"true");assert.equal(await page.locator("html").getAttribute("data-reduce-ui-motion"),"true");assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem("growhaven-player-settings-v1")).motion),true);await captureDialog(page,"#village-game-menu","settings");await motion.click();assert.equal(await page.locator("html").getAttribute("data-reduce-ui-motion"),"false");await page.locator('[data-menu-page="settings"] [data-menu-back]').click();await page.locator("#village-menu-wallet").click();assert.equal(await page.locator(".wallet-currencies [data-currency-art]").count(),2);assert.equal(await page.locator("#adventure-wallet-coin").textContent(),await page.locator("#village-menu-coins").textContent());await page.locator("#village-wallet-details summary").click();await captureDialog(page,"#village-game-menu","menu-connected-details");await page.locator("#village-wallet-details summary").click();await page.locator('[data-menu-page="wallet"] [data-menu-back]').click();await page.locator("#village-menu-community-open").click();await page.locator("#village-menu-feed").click();await captureDialog(page,"#town-feed","feed-first");await page.locator("#feed-play").click();await captureDialog(page,"#town-feed","feed-playing");await page.locator("#feed-play").filter({hasText:"Replay clip"}).waitFor({state:"visible",timeout:12000});await captureDialog(page,"#town-feed","feed-replay");await page.locator("#feed-next").click();await captureDialog(page,"#town-feed","feed-middle");await page.locator("#feed-next").click();await captureDialog(page,"#town-feed","feed-last");await page.emulateMedia({reducedMotion:"reduce"});await captureDialog(page,"#town-feed","feed-reduced-motion");await page.locator("#feed-close").click();await page.emulateMedia({reducedMotion:"no-preference"});await showHud(page);await page.locator("#village-session-toggle").click();
  const dialog=page.locator("#village-session-dialog"),consent=page.locator("#village-session-consent"),enable=page.locator("#v012-session-enable"),revoke=page.locator("#v012-session-end");
  assert.equal(await dialog.isVisible(),true);assert.equal(await enable.isDisabled(),true);assert.equal(await revoke.isVisible(),false);assert.equal(await dialog.locator(".village-session-warning li").count(),5);
  assert.equal(await consent.evaluate(e=>e.getBoundingClientRect().width),28);assert.equal(await page.locator("#village-session-hint").isVisible(),true);
  const captureSession=async name=>{await page.screenshot({path:"browser-evidence/auto-sign-"+name+"-360.png"});assert.ok(await dialog.evaluate(e=>e.scrollWidth<=e.clientWidth+1));assert.equal(await dialog.locator(".village-session-warning").isVisible(),name!=="active");assert.ok(await dialog.evaluate(e=>e.getBoundingClientRect().width<=320));if(name==="unchecked"||name==="checked"){const size=await dialog.evaluate(e=>{const r=e.getBoundingClientRect(),risks=e.querySelector(".game-risk-list"),button=e.querySelector("#v012-session-enable"),tiles=[...e.querySelectorAll(".village-session-limits>div")];return {height:r.height,riskCount:risks.children.length,allRisksVisible:[...risks.children].every(n=>n.getBoundingClientRect().bottom<=r.bottom),buttonVisible:button.getBoundingClientRect().bottom<=r.bottom,tilesSameRow:Math.abs(tiles[0].getBoundingClientRect().top-tiles[1].getBoundingClientRect().top)<1};});assert.ok(size.height<=550&&size.riskCount===5&&size.allRisksVisible&&size.buttonVisible&&size.tilesSameRow,JSON.stringify(size));}await captureDialog(page,"#village-session-dialog","auto-sign-"+name);};
  await captureSession("unchecked");await consent.check();assert.equal(await enable.isEnabled(),true);assert.equal(await page.locator("#village-session-hint").isVisible(),false);await captureSession("checked");
  await enable.click();await revoke.waitFor({state:"visible"});assert.equal(await enable.isVisible(),false);assert.equal(await consent.isVisible(),false);assert.equal(await dialog.locator("#village-session-active-summary").isVisible(),true);
   const countdown=dialog.locator("#village-session-countdown"),initial=await countdown.textContent();assert.match(initial,/^\d{2}:\d{2}$/);
   await page.waitForFunction(previous=>document.querySelector("#village-session-countdown").textContent!==previous,initial,{timeout:4000});
   await captureSession("active");const security=dialog.locator("#village-session-security-toggle");await security.click();assert.equal(await security.getAttribute("aria-expanded"),"true");assert.equal(await dialog.locator(".village-session-warning").isVisible(),true);assert.equal(await dialog.locator(".village-session-warning li").count(),5);await page.screenshot({path:"browser-evidence/auto-sign-active-permissions-360.png"});await security.click();assert.equal(await revoke.evaluate(e=>getComputedStyle(e).borderColor),"rgb(163, 68, 50)");await page.locator("#village-session-dialog [data-close]").click();await page.locator("#village-session-toggle[data-active=true]").waitFor({state:"visible"});assert.equal(await page.locator("#village-session-toggle svg").evaluate(e=>getComputedStyle(e).color),"rgb(242, 193, 78)");assert.equal(await page.locator("#village-session-toggle").evaluate(e=>getComputedStyle(e,"::after").backgroundColor),"rgb(242, 193, 78)");await captureHud(page,"auto-sign-active");await showHud(page);await page.locator("#village-session-toggle").click();
  page.once("dialog",d=>d.accept());await revoke.click();await enable.waitFor({state:"visible"});assert.equal(await enable.isDisabled(),true);assert.equal(await consent.isVisible(),true);assert.equal(await consent.isChecked(),false);assert.equal(await dialog.locator("#village-session-active-summary").isVisible(),false);
  assert.doesNotMatch(await dialog.textContent(),/Manual approval|Bag updated\./);
  await captureSession("revoked");await page.locator("#village-session-dialog [data-close]").click();assert.equal(await page.locator("#village-next-hint").isVisible(),false);await captureHud(page,"auto-sign-revoked");
  // A recovery dialog is not an empty modal when there is no unresolved trade.
  assert.equal(await page.locator("#village-recovery-dialog").isVisible(),false);assert.equal(await page.locator("#village-wallet-hud").isVisible(),false);
  for(const state of ["request","hash"]){
   await page.goto(base+"/app/village.html?realm=v012&fixturePending="+state,{waitUntil:"domcontentloaded"});
   await page.locator("#village-wallet-hud").waitFor({state:"visible",timeout:45000});
   await captureHud(page,"pending-"+state);await showHud(page);await page.locator("#village-menu-toggle").click();await captureDialog(page,"#village-game-menu","menu-pending-"+state);
   await page.locator("#village-menu-wallet-review").click();await captureDialog(page,"#village-recovery-dialog","recovery-"+state);
   if(state==="request"){assert.equal(await page.locator("#village-reviewed").isDisabled(),true);await page.locator("#village-review-check").check();assert.equal(await page.locator("#village-reviewed").isEnabled(),true);await captureDialog(page,"#village-recovery-dialog","recovery-checked");}
   else{assert.equal(await page.locator("#village-receipt").isVisible(),true);await page.locator(".recovery-details summary").click();await captureDialog(page,"#village-recovery-dialog","recovery-hash-details");}
   await page.locator("#village-recovery-close").click();
  }
  await page.goto(base+"/app/village.html?realm=v012&fixtureExpired=1",{waitUntil:"domcontentloaded"});await showHud(page);await page.locator("#village-session-toggle").click();await page.locator("#v012-session-end").waitFor({state:"visible"});assert.equal(await page.locator("#v012-session-end").evaluate(e=>e.classList.contains("game-danger")),false);assert.equal(await page.locator("#village-session-active-summary").isVisible(),false);assert.equal(await page.locator(".village-session-warning").isVisible(),true);await captureDialog(page,"#village-session-dialog","auto-sign-expired");await page.locator("#village-session-dialog [data-close]").click();await captureHud(page,"auto-sign-expired");
 }finally{await connectedContext.close();}
 console.log("PASS connected estate and session");
 }
 for(const viewport of [{name:"desktop",width:1440,height:900},{name:"mobile",width:844,height:390}].filter(v=>shard==="all"||shard===v.name)){
  console.log("Estate viewport: "+viewport.name);
  const ctx=await browser.newContext({viewport:{width:viewport.width,height:viewport.height},isMobile:viewport.name==="mobile",hasTouch:viewport.name==="mobile",deviceScaleFactor:1});
  await ctx.route("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js",r=>r.fulfill({body:three,contentType:"text/javascript",headers:{"access-control-allow-origin":"*"}}));
  await ctx.route("https://rpc.onyx.testnets.gno.land/**",r=>r.abort());
  const page=await ctx.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));
  try{
   await page.goto(base+"/app/",{waitUntil:"domcontentloaded"});assert.equal(await page.locator("#world-full-start,#wallet-start,#valley-start,#local-start").count(),0);assert.equal(await page.locator("#enter-link").getAttribute("href"),"./play.html?mode=world-v012");
   await page.goto(base+"/app/play.html?mode=world-full",{waitUntil:"domcontentloaded"});assert.equal(new URL(page.url()).searchParams.get("mode"),"world-v012");
   await page.goto(base+"/app/village.html?realm=full",{waitUntil:"domcontentloaded"});
   const village=page.locator("#village-scene canvas[data-profession-gates]");await village.waitFor({state:"visible",timeout:45000});assert.equal(await village.getAttribute("data-profession-gates"),"chef,craftsman");assert.equal(await village.getAttribute("data-world-version"),"v012");assert.equal(await village.getAttribute("data-quest-boards"),"leaderboard,referral");assert.equal(await village.getAttribute("data-fountain-style"),"stone-cascade");assert.equal(await village.getAttribute("data-road-style"),"continuous-sandstone");assert.equal(await village.getAttribute("data-plaza-decor-road-overlaps"),"0");assert.equal(await village.getAttribute("data-plaza-seating"),"4");assert.ok(Number(await village.getAttribute("data-fountain-jets"))>=6);assert.equal(await page.locator("#village-map").isVisible(),false);await showHud(page);await page.locator("#village-map-trigger").click();assert.equal(await page.locator("#village-map").isVisible(),true);await showHud(page);await page.locator("#village-map-trigger").click();assert.equal(await page.locator("#village-map").isVisible(),false);assert.equal(new URL(page.url()).searchParams.get("realm"),"v012");
   await showHud(page);await page.locator("#village-menu-toggle").click();const menu=page.locator("#village-game-menu"),menuBox=await menu.boundingBox();assert.equal(await menu.locator("header").evaluate(e=>getComputedStyle(e).backgroundColor),"rgb(107, 74, 43)");assert.equal(await menu.locator("#village-menu-wallet-status").evaluate(e=>getComputedStyle(e).fontSize),"12px");assert.ok(await menu.evaluate(e=>e.scrollWidth<=e.clientWidth+1));assert.ok(menuBox.height<=(viewport.height<=480?viewport.height-24:Math.min(420,viewport.height*.78+2)));assert.equal(await menu.locator("#village-wallet-details").getAttribute("open"),null);assert.equal(await menu.locator("#village-menu-community .community-tools").getAttribute("open"),null);assert.equal(await menu.locator("#open-feed").isVisible(),false);assert.equal(await menu.locator(".menu-destinations button:visible").count(),6);await page.screenshot({path:"browser-evidence/"+viewport.name+"-compact-menu.png"});await menu.locator("#village-menu-wallet").click();await menu.locator("#village-wallet-details summary").click();assert.equal(await menu.locator("#village-menu-account").isVisible(),true);await menu.locator("#village-wallet-details summary").click();await menu.locator("[data-close]").click();
   await page.emulateMedia({reducedMotion:"reduce"});
   await showHud(page);await page.locator("#village-menu-toggle").click();
   await page.locator("#village-menu-community-open").click();await page.locator("#village-menu-feed").click();
   const feed=page.locator("#town-feed");await feed.waitFor({state:"visible"});
   assert.equal(await feed.locator("header").evaluate(e=>getComputedStyle(e).backgroundColor),"rgb(107, 74, 43)");
   assert.equal(await feed.locator("#feed-play").textContent(),"View illustration");
   assert.equal(await feed.locator("#feed-prev").isDisabled(),true);
   await feed.locator("#feed-next").click();assert.equal(await feed.locator("#feed-count").textContent(),"2 / 3");
   await feed.locator("#feed-next").click();assert.equal(await feed.locator("#feed-next").isDisabled(),true);
   assert.ok(await feed.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
   await feed.locator("#feed-close").click();await page.emulateMedia({reducedMotion:"no-preference"});
   await showHud(page);await page.locator("#village-menu-toggle").click();await page.locator("#village-menu-directory").click();
   assert.equal(await page.locator("#station-panel").evaluate(e=>e.classList.contains("directory-mode")),true);assert.equal(await page.locator("#station-title").textContent(),"Navigation");assert.equal(await page.locator("#directory .directory-group").count(),2);assert.equal(await page.locator("#directory .directory-row").count(),8);assert.equal(await page.locator("#directory .directory-row:visible").count(),4);assert.equal(await page.locator("#station-panel .community-tools").count(),0);assert.equal(await page.locator("#village-menu-community .community-tools").count(),1);const directoryBox=await page.locator("#station-panel").boundingBox();assert.ok(directoryBox.height<=410);assert.equal(await page.locator("#station-panel .station-title").evaluate(e=>getComputedStyle(e).backgroundColor),"rgb(107, 74, 43)");assert.equal(await page.locator("#directory .directory-copy small").first().evaluate(e=>getComputedStyle(e).fontSize),"12px");assert.ok(await page.locator("#station-panel").evaluate(e=>e.scrollWidth<=e.clientWidth+1));await page.locator('[data-directory-tab="1"]').click();assert.equal(await page.locator("#directory .directory-row:visible").count(),4);assert.equal(await page.locator("#station-emblem").isVisible(),false);assert.match(await page.locator("#directory [data-station=well]").textContent(),/Chef Gate/);assert.match(await page.locator("#directory [data-station=workshop]").textContent(),/Craftsman Gate/);
   await page.locator('[data-directory-tab="0"]').click();
   const before=await page.locator("#village-position").evaluate(n=>[n.getAttribute("cx"),n.getAttribute("cy")]);
   await page.locator("#directory [data-station=ranks]").click();
   assert.equal(await page.locator("#station-panel").isVisible(),false);
   assert.equal(await page.locator("#civic-exchange").isVisible(),false);
   assert.equal(await page.locator("#grow-exchange").isVisible(),false);
   assert.equal(await page.locator("#village-map").evaluate(n=>n.classList.contains("map-expanded")),true);
   assert.deepEqual(await page.locator("#village-position").evaluate(n=>[n.getAttribute("cx"),n.getAttribute("cy")]),before);
   await page.waitForFunction(()=>document.querySelector("#map-guide-line").getAttribute("points").trim().split(/\s+/).length>2);
   await page.locator("#guide-cancel").click();
   await showHud(page);await page.locator("#village-menu-toggle").click();await page.locator("#village-menu-directory").click();
   await page.locator("#directory [data-station=quests]").click();
   assert.equal(await page.locator("#station-panel").isVisible(),false);
   // Walk around the central fountain with actual keyboard input, not a test teleport.
   await walkToQuest(page);
   await page.waitForFunction(()=>document.querySelector("#station-toggle").dataset.facility==="quests");
   await page.locator("#station-toggle").click();
   assert.equal(await page.locator("#station-title").textContent(),"Quest Board");assert.equal(await page.locator("#village-trade").isVisible(),true);await page.locator('[data-quest-view="rankings"]').click();assert.equal(await page.locator("#station-panel.leaderboard-mode").isVisible(),true);assert.equal(await page.locator("#village-trade").isVisible(),false);assert.equal(await page.locator(".rank-tab").count(),7);assert.equal(await page.locator("#quest-board-tabs button").count(),4);await page.locator('[data-rank-category="Chef"]').click();assert.match(await page.locator(".rank-unreleased").textContent(),/Coming soon/);await page.locator('[data-rank-category="Weekly Earnings"]').click();assert.match(await page.locator(".rank-unreleased").textContent(),/preparing this ranking/);await page.locator('[data-quest-view="referral"]').click();assert.equal(await page.locator(".rank-empty strong").textContent(),"Invitations coming soon");assert.equal(await page.locator(".rank-subtabs").count(),0);assert.equal(await page.locator(".rank-period").count(),0);await page.screenshot({path:"browser-evidence/"+viewport.name+"-referral.png"});await page.locator('[data-quest-view="rankings"]').click();if(viewport.name==="mobile"){assert.ok(await page.locator("#station-panel").evaluate(e=>e.getBoundingClientRect().width<=325));assert.equal(await page.locator(".keyboard").isVisible(),false);}await page.locator("[data-rank-category=Rancher]").click();assert.equal(await page.locator("[data-rank-category=Rancher]").getAttribute("aria-pressed"),"true");assert.equal(await page.locator(".station-intro").isVisible(),false);await page.screenshot({path:"browser-evidence/"+viewport.name+"-leaderboard.png"});await page.locator('[data-quest-view="barter"]').click();assert.equal(await page.locator('[data-quest-view="barter"]').getAttribute("aria-pressed"),"true");await page.locator('[data-quest-view="orders"]').click();assert.equal(await page.locator("#village-trade .market-link").count(),0);await page.screenshot({path:"browser-evidence/"+viewport.name+"-quest-requests.png"});assert.equal(await page.locator("#village-trade").isVisible(),true);assert.equal(await page.locator(".rank-tab").count(),0);await page.locator("#station-close").click();await showHud(page);await page.locator("#village-menu-toggle").click();await page.locator("#village-menu-directory").click();await page.locator('[data-directory-tab="1"]').click();
   await page.locator("#directory [data-station=well]").click();assert.equal(await page.locator("#station-panel").isVisible(),false);assert.equal(new URL(page.url()).searchParams.get("realm"),"v012");
   await page.screenshot({path:"browser-evidence/"+viewport.name+"-profession-gates.png"});
   for(const role of ["chef","craftsman"]){
   await page.goto(base+"/app/village.html?realm=v012&estate="+role,{waitUntil:"domcontentloaded"});
   const canvas=page.locator("#village-scene canvas[data-estate]");
   await canvas.waitFor({state:"visible",timeout:45000});
   await page.waitForFunction(()=>document.querySelector("#village-scene canvas")?.dataset.estateZ!==undefined,null,{timeout:45000});
   assert.equal(await canvas.getAttribute("data-world-size"),"50");
   assert.equal(await canvas.getAttribute("data-path-vegetation-overlaps"),"0");
   assert.equal(await canvas.getAttribute("data-estate-path-fixture-overlaps"),"0");
   assert.ok(Number(await canvas.getAttribute("data-estate-fixtures"))>=3);
   assert.equal(await page.locator("[data-map-station=home]").count(),1);
   assert.equal(await page.locator("#map-stations [data-map-station]").count(),3);
   await showHud(page);await page.locator("#village-menu-toggle").click();assert.equal(await page.locator("#village-game-menu").isVisible(),true);assert.equal(await page.locator("#village-game-menu #graphics-menu").count(),1);await page.locator("#village-game-menu [data-close]").click();
   assert.equal(await page.locator("#village-menu-feed").isVisible(),false);


   await page.locator("#village-camera-toggle").click();const actions=page.locator("#village-camera-actions");assert.equal(await actions.isVisible(),true);assert.equal(await actions.locator("button").count(),2);assert.equal(await page.locator("#village-camera-zoom svg path").getAttribute("d"),"M9 3H3v6M15 3h6v6M3 15v6h6M15 21h6v-6");assert.equal(await page.locator("#village-camera-dialog").count(),0);await page.locator("#village-camera-turn").click();await page.locator("#village-camera-zoom").click();await page.waitForFunction(()=>Number(document.querySelector("#village-scene canvas").dataset.cameraYaw)>1.5&&Number(document.querySelector("#village-scene canvas").dataset.cameraZoom)>1.6);assert.equal(await actions.isVisible(),true);await page.locator("#village-camera-zoom").click();await page.waitForFunction(()=>Number(document.querySelector("#village-scene canvas").dataset.cameraZoom)<.8);await page.locator("#village-camera-zoom").click();await page.locator("#village-camera-toggle").click();assert.equal(await actions.isVisible(),false);
   const surface=page.locator("#village-scene canvas"),beforeYaw=Number(await surface.getAttribute("data-camera-yaw"));
   const swipe=(delta,dy=0)=>surface.evaluate((e,{delta,dy})=>{const x=innerWidth*.48,y=innerHeight*.42;const emit=(type,dx)=>e.dispatchEvent(new PointerEvent(type,{pointerId:19,pointerType:"touch",button:0,clientX:x+dx,clientY:y+(type==="pointerdown"?0:dy),bubbles:true}));const capture=e.setPointerCapture,release=e.releasePointerCapture,has=e.hasPointerCapture;e.setPointerCapture=()=>{};e.releasePointerCapture=()=>{};e.hasPointerCapture=()=>false;try{emit("pointerdown",0);emit("pointermove",delta);emit("pointerup",delta);}finally{e.setPointerCapture=capture;e.releasePointerCapture=release;e.hasPointerCapture=has;}},{delta,dy});
   await swipe(70);
   await page.waitForFunction(before=>Math.abs(Number(document.querySelector("#village-scene canvas").dataset.cameraYaw)-(before-.49))<.001,beforeYaw);assert.equal(await page.locator("#station-panel").isVisible(),false);
   // Reverse the tested gesture before the independent 90-degree movement check.
   await swipe(-70);await page.waitForFunction(before=>Math.abs(Number(document.querySelector("#village-scene canvas").dataset.cameraYaw)-before)<.001,beforeYaw);
   await swipe(0,65);await page.waitForFunction(()=>Number(document.querySelector("#village-scene canvas").dataset.cameraPitch)>.30);assert.equal(await page.locator("#station-panel").isVisible(),false);
   await swipe(0,-65);await page.waitForFunction(()=>Math.abs(Number(document.querySelector("#village-scene canvas").dataset.cameraPitch))<.01);
   await showHud(page);await page.locator("#village-session-toggle").click();assert.equal(await page.locator("#village-session-dialog").isVisible(),true);assert.equal(await page.locator("#v012-session-enable").isDisabled(),true);await page.locator("#village-session-dialog [data-close]").click();
   await page.screenshot({path:"browser-evidence/"+viewport.name+"-"+role+".png"});
   // Movement is camera-relative: after the 90-degree turn, screen-right is world north.
   const yaw=Number(await canvas.getAttribute("data-camera-yaw"));
   assert.ok(Math.abs(yaw-Math.PI/2)<.001,"camera remains rotated before walking");
   const z=Number(await canvas.getAttribute("data-estate-z"));
   console.log(viewport.name+" "+role+" walking north with rotated camera; yaw="+yaw+" z="+z);
   await canvas.focus();await page.keyboard.down("ArrowRight");
   try{
    await page.waitForFunction(z=>Number(document.querySelector("#village-scene canvas")?.dataset.estateZ)<z-1,z,{timeout:30000});
   }catch(error){
    console.error("Movement evidence",await canvas.evaluate(e=>({x:e.dataset.estateX,z:e.dataset.estateZ,yaw:e.dataset.cameraYaw,focus:document.activeElement?.tagName,panelOpen:!document.getElementById("station-panel").hidden,sessionOpen:document.getElementById("village-session-dialog").open})));
    await page.screenshot({path:"browser-evidence/"+viewport.name+"-"+role+"-walking-failed.png"});
    throw error;
   }finally{await page.keyboard.up("ArrowRight");}
   await page.screenshot({path:"browser-evidence/"+viewport.name+"-"+role+"-walking.png"});
  }assert.deepEqual(errors,[]);console.log("PASS estate "+viewport.name);}finally{await ctx.close();}
 }
}finally{await browser.close();}
