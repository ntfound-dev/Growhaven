// Full Village scene using real browser sockets and disposable Redis.
import assert from "node:assert/strict";
import {mkdir} from "node:fs/promises";
import {chromium} from "playwright";
import {openLocalRedis} from "../../fixtures/local-redis-client.mjs";
import {createLocalPresenceGateway} from "../../../../server/realtime/local-gateway.mjs";
import {regionalPresenceNamespace} from "../../../../server/realtime/regional-scope.mjs";
import {presenceNamespace,roomKeys} from "../../../../server/village-presence.mjs";
const redis=await openLocalRedis(),store=redis.command,region="apac",keys=roomKeys(regionalPresenceNamespace(presenceNamespace("preview","v013"),region),0);
const gateway=createLocalPresenceGateway({store,region,roomCount:1,frontendOrigin:"http://127.0.0.1:4173"});
const url="http://127.0.0.1:4173/app/village.html?realm=v013&realtime=local";
let browser;
try{
 await store(["DEL",...keys]);await gateway.listen(4175);await mkdir("browser-evidence",{recursive:true});
 browser=await chromium.launch({headless:true,args:["--enable-unsafe-swiftshader","--use-angle=swiftshader"]});
 async function open(){
  const ctx=await browser.newContext({viewport:{width:900,height:650},deviceScaleFactor:1});
  await ctx.addInitScript(()=>localStorage.setItem("growhaven-graphics-v1","low"));
  await ctx.route("https://**/*",r=>r.abort());
  const page=await ctx.newPage();await page.goto(url,{waitUntil:"domcontentloaded"});
  await page.locator('#village-scene canvas[data-scene-ready="true"]').waitFor({state:"visible",timeout:90000});
  await page.locator("#village-loading").waitFor({state:"hidden"});
  await page.locator("#village-menu-toggle").click();await page.locator("#village-menu-community-open").click();
  const details=page.locator(".community-tools");if(!await details.evaluate(e=>e.open))await details.locator(":scope > summary").click();
  await page.locator("#presence-toggle").click();
  await page.waitForFunction(()=>document.querySelector("#presence-status")?.textContent.includes("Village 1"),{},{timeout:20000});
  return {page,ctx};
 }
 const a=await open(),b=await open();
 const canvas=p=>p.locator("#village-scene canvas");
 await b.page.waitForFunction(()=>document.querySelector("#village-scene canvas")?.dataset.peerCount==="1",{},{timeout:20000});
 await a.page.waitForFunction(()=>document.querySelector("#village-scene canvas")?.dataset.peerCount==="1",{},{timeout:20000});
 await a.page.getByRole("textbox",{name:"Local chat"}).fill("Hello Growhaven");
 await a.page.locator(".local-chat").getByRole("button",{name:"Say",exact:true}).click();
 await b.page.waitForFunction(()=>document.querySelector("#village-scene canvas")?.dataset.peerBubbles==="1",{},{timeout:20000});
 await b.page.locator('#village-game-menu [data-close]').click();
 await b.page.screenshot({path:"browser-evidence/v013-multiplayer-scene.png"});
 await a.page.locator("#presence-toggle").click();
 await b.page.waitForFunction(()=>document.querySelector("#village-scene canvas")?.dataset.peerCount==="0",{},{timeout:20000});
 assert.equal(await canvas(b.page).getAttribute("data-peer-bubbles"),"0");
 console.log("Full Village 3D: two real socket clients, remote avatar, chat sprite and leave.");
}finally{try{await browser?.close();await gateway.close();await store(["DEL",...keys]);}finally{redis.close();}}
