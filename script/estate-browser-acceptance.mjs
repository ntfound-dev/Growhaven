import assert from "node:assert/strict";
import {mkdir,readFile} from "node:fs/promises";
import {chromium} from "playwright";
const base=process.env.GROWHAVEN_TEST_URL||"http://127.0.0.1:4173";
const three=await readFile(new URL("../node_modules/three/build/three.module.js",import.meta.url));
await mkdir("browser-evidence",{recursive:true});
const browser=await chromium.launch({headless:true,args:["--enable-unsafe-swiftshader","--use-angle=swiftshader"]});
try{
 for(const viewport of [{name:"desktop",width:1440,height:900},{name:"mobile",width:844,height:390}]){
  const ctx=await browser.newContext({viewport:{width:viewport.width,height:viewport.height},isMobile:viewport.name==="mobile",hasTouch:viewport.name==="mobile",deviceScaleFactor:1});
  await ctx.route("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js",r=>r.fulfill({body:three,contentType:"text/javascript",headers:{"access-control-allow-origin":"*"}}));
  await ctx.route("https://rpc.onyx.testnets.gno.land/**",r=>r.abort());
  const page=await ctx.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));
  try{
   await page.goto(base+"/gno3d/",{waitUntil:"domcontentloaded"});assert.equal(await page.locator("#world-full-start,#wallet-start,#valley-start,#local-start").count(),0);assert.equal(await page.locator("#enter-link").getAttribute("href"),"./play.html?mode=world-v012");
   await page.goto(base+"/gno3d/play.html?mode=world-full",{waitUntil:"domcontentloaded"});assert.equal(new URL(page.url()).searchParams.get("mode"),"world-v012");
   await page.goto(base+"/gno3d/village.html?realm=full",{waitUntil:"domcontentloaded"});
   const village=page.locator("#village-scene canvas[data-profession-gates]");await village.waitFor({state:"visible",timeout:45000});assert.equal(await village.getAttribute("data-profession-gates"),"chef,craftsman");assert.equal(await village.getAttribute("data-world-version"),"v012");assert.equal(await village.getAttribute("data-quest-boards"),"leaderboard,referral");assert.equal(await village.getAttribute("data-fountain-style"),"stone-cascade");assert.equal(await village.getAttribute("data-road-style"),"continuous-sandstone");assert.equal(await village.getAttribute("data-plaza-decor-road-overlaps"),"0");assert.equal(await village.getAttribute("data-plaza-seating"),"4");assert.ok(Number(await village.getAttribute("data-fountain-jets"))>=6);assert.equal(await page.locator("#village-map").isVisible(),false);await page.locator("#village-map-trigger").click();assert.equal(await page.locator("#village-map").isVisible(),true);await page.locator("#village-map-trigger").click();assert.equal(await page.locator("#village-map").isVisible(),false);assert.equal(new URL(page.url()).searchParams.get("realm"),"v012");
   await page.locator("#village-menu-toggle").click();await page.locator("#village-menu-directory").click();
   assert.equal(await page.locator("#station-panel").evaluate(e=>e.classList.contains("directory-mode")),true);assert.equal(await page.locator("#directory .directory-group").count(),2);assert.equal(await page.locator("#directory .directory-row").count(),8);assert.equal(await page.locator("#directory .directory-row:visible").count(),4);assert.equal(await page.locator("#station-panel .community-tools").count(),0);assert.equal(await page.locator("#village-menu-community .community-tools").count(),1);const directoryBox=await page.locator("#station-panel").boundingBox();assert.ok(directoryBox.height<=410);await page.locator('[data-directory-tab="1"]').click();assert.equal(await page.locator("#directory .directory-row:visible").count(),4);assert.equal(await page.locator("#station-emblem").isVisible(),false);assert.match(await page.locator("#directory [data-station=well]").textContent(),/Chef Gate/);assert.match(await page.locator("#directory [data-station=workshop]").textContent(),/Craftsman Gate/);
   await page.locator('[data-directory-tab="0"]').click();await page.locator("#directory [data-station=ranks]").click();assert.equal(await page.locator("#station-title").textContent(),"Civic Hall");assert.equal(await page.locator(".rank-tab").count(),0);assert.equal(await page.locator("#civic-market-link").getAttribute("href"),"./market-v012.html");await page.locator("#directory-back").click();await page.locator("#directory [data-station=quests]").click();assert.equal(await page.locator("#station-title").textContent(),"Quest Board");assert.equal(await page.locator("#village-trade").isVisible(),true);await page.locator('[data-quest-view="rankings"]').click();assert.equal(await page.locator("#station-panel.leaderboard-mode").isVisible(),true);assert.equal(await page.locator("#village-trade").isVisible(),false);assert.equal(await page.locator(".rank-tab").count(),7);assert.equal(await page.locator("#quest-board-tabs button").count(),4);await page.locator('[data-rank-category="Chef"]').click();assert.match(await page.locator(".rank-unreleased").textContent(),/Not available yet/);await page.locator('[data-rank-category="Weekly Earnings"]').click();assert.match(await page.locator(".rank-unreleased").textContent(),/future World contract/);await page.locator('[data-quest-view="referral"]').click();await page.getByRole("button",{name:"All time",exact:true}).click();assert.equal(await page.getByRole("button",{name:"All time",exact:true}).getAttribute("aria-pressed"),"true");await page.getByRole("button",{name:"My invitations",exact:true}).click();assert.equal(await page.getByRole("button",{name:"Copy link",exact:true}).isDisabled(),true);assert.equal(await page.getByRole("button",{name:"Share",exact:true}).isDisabled(),true);await page.screenshot({path:"browser-evidence/"+viewport.name+"-referral.png"});await page.locator('[data-quest-view="rankings"]').click();await page.locator("[data-rank-category=Rancher]").click();assert.equal(await page.locator("[data-rank-category=Rancher]").getAttribute("aria-pressed"),"true");assert.equal(await page.locator(".station-intro").isVisible(),false);await page.screenshot({path:"browser-evidence/"+viewport.name+"-leaderboard.png"});await page.locator('[data-quest-view="barter"]').click();assert.equal(await page.locator('[data-quest-view="barter"]').getAttribute("aria-pressed"),"true");await page.locator('[data-quest-view="orders"]').click();assert.equal(await page.locator("#village-trade .market-link").count(),0);await page.screenshot({path:"browser-evidence/"+viewport.name+"-quest-requests.png"});assert.equal(await page.locator("#village-trade").isVisible(),true);assert.equal(await page.locator(".rank-tab").count(),0);await page.locator("#directory-back").click();await page.locator('[data-directory-tab="1"]').click();
   await page.locator("#directory [data-station=well]").click();await page.locator("#guide-start").click();assert.equal(new URL(page.url()).searchParams.get("realm"),"v012");
   await page.screenshot({path:"browser-evidence/"+viewport.name+"-profession-gates.png"});
   for(const role of ["chef","craftsman"]){
   await page.goto(base+"/gno3d/village.html?realm=v012&estate="+role,{waitUntil:"domcontentloaded"});
   const canvas=page.locator("#village-scene canvas[data-estate]");
   await canvas.waitFor({state:"visible",timeout:45000});
   await page.waitForFunction(()=>document.querySelector("#village-scene canvas")?.dataset.estateZ!==undefined,null,{timeout:45000});
   assert.equal(await canvas.getAttribute("data-world-size"),"50");
   assert.equal(await canvas.getAttribute("data-path-vegetation-overlaps"),"0");
   assert.equal(await canvas.getAttribute("data-estate-path-fixture-overlaps"),"0");
   assert.ok(Number(await canvas.getAttribute("data-estate-fixtures"))>=3);
   assert.equal(await page.locator("[data-map-station=home]").count(),1);
   assert.equal(await page.locator("#map-stations [data-map-station]").count(),3);
   await page.locator("#village-menu-toggle").click();assert.equal(await page.locator("#village-game-menu").isVisible(),true);assert.equal(await page.locator("#village-game-menu #graphics-menu").count(),1);await page.locator("#village-game-menu [data-close]").click();
   await page.locator("#village-camera-toggle").click();const actions=page.locator("#village-camera-actions");assert.equal(await actions.isVisible(),true);assert.equal(await actions.locator("button").count(),2);assert.equal(await page.locator("#village-camera-zoom svg path").getAttribute("d"),"M9 3H3v6M15 3h6v6M3 15v6h6M15 21h6v-6");assert.equal(await page.locator("#village-camera-dialog").count(),0);await page.locator("#village-camera-turn").click();await page.locator("#village-camera-zoom").click();await page.waitForFunction(()=>Number(document.querySelector("#village-scene canvas").dataset.cameraYaw)>1.5&&Number(document.querySelector("#village-scene canvas").dataset.cameraZoom)<.8);assert.equal(await actions.isVisible(),true);await page.locator("#village-camera-zoom").click();await page.locator("#village-camera-toggle").click();assert.equal(await actions.isVisible(),false);
   await page.locator("#village-session-toggle").click();assert.equal(await page.locator("#village-session-dialog").isVisible(),true);assert.equal(await page.locator("#v012-session-enable").isDisabled(),true);await page.locator("#village-session-dialog [data-close]").click();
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
  }assert.deepEqual(errors,[]);}finally{await ctx.close();}
 }
}finally{await browser.close();}
