// Live, opt-in, two-guest browser smoke. No wallet or blockchain writes.
import assert from "node:assert/strict";
import {randomBytes,createHash} from "node:crypto";
import {mkdir} from "node:fs/promises";
import {chromium} from "playwright";
const origin="https://growhaven-pi.vercel.app",url=origin+"/app/village.html?realm=v013";
const message="[Growhaven UI check "+randomBytes(4).toString("hex")+"]";
const browser=await chromium.launch({headless:true,args:["--enable-unsafe-swiftshader","--use-angle=swiftshader"]});
const clients=[];
const isPresence=r=>r.url()===origin+"/api/village-presence"&&r.request().method()==="POST";
async function open(){
 const context=await browser.newContext({viewport:{width:900,height:650},deviceScaleFactor:1});
 const page=await context.newPage(),client={page,context,token:null,ticket:null};
 clients.push(client);
 // Observe actual production requests; never print visitor tokens or cookies.
 page.on("request",r=>{if(r.url()===origin+"/api/village-presence"&&r.method()==="POST"){try{const body=r.postDataJSON();if(body.op==="update"&&/^[a-f0-9]{64}$/.test(body.token))client.token=body.token;}catch{}}});
 page.on("response",async r=>{if(isPresence(r)&&r.ok()){try{const data=await r.json();if(typeof data.roomTicket==="string")client.ticket=data.roomTicket;}catch{}}});
 await page.goto(url,{waitUntil:"domcontentloaded",timeout:45000});
 await page.locator('#village-scene canvas[data-scene-ready="true"]').waitFor({state:"visible",timeout:90000});
 await page.locator("#village-loading").waitFor({state:"hidden",timeout:30000});
 await page.locator("#village-menu-toggle").click();
 await page.locator("#village-menu-community-open").click();
 const details=page.locator(".community-tools");if(!await details.evaluate(e=>e.open))await details.locator(":scope > summary").click();
 return client;
}
async function join(client){
 const {page}=client;
 const response=page.waitForResponse(r=>isPresence(r)&&r.request().postDataJSON()?.op==="update",{timeout:20000});
 await page.locator("#presence-toggle").click();
 const r=await response;assert.equal(r.status(),200,"Production admission failed");
 const data=await r.json();assert.equal(data.state,"ok");assert.equal(data.room,0);assert.equal(data.roomCount,1);
 await page.waitForFunction(()=>document.querySelector("#presence-status")?.textContent.includes("Village 1"),{},{timeout:20000});
 assert.ok(client.token,"No real presence token observed");
 return data;
}
const hash=t=>createHash("sha256").update(t).digest("hex");
async function cleanup(client){
 if(!client.token)return;
 const response=await client.context.request.post(origin+"/api/village-presence",{headers:{origin,"content-type":"application/json"},data:{world:"v013",op:"leave",token:client.token,...(client.ticket?{roomTicket:client.ticket}:{})},timeout:12000});
 assert.equal(response.status(),200,"Guest cleanup failed");
 assert.equal((await response.json()).state,"left");
}
let failed=false;
try{
 await mkdir("browser-evidence",{recursive:true});
 const [a,b]=await Promise.all([open(),open()]);
 await join(a);
 const snapshot=await join(b);
 assert.ok(snapshot.visitors.some(v=>v.id===hash(a.token)),"Guest A not visible in guest B's production snapshot");
 await a.page.getByRole("textbox",{name:"Local chat"}).fill(message);
 const sent=a.page.waitForResponse(r=>isPresence(r)&&r.request().postDataJSON()?.chat===message,{timeout:20000});
 const received=b.page.waitForResponse(async r=>{
  if(!isPresence(r)||!r.ok())return false;
  try{const data=await r.json();return data.visitors?.some(v=>v.id===hash(a.token)&&v.chat?.[1]===message);}catch{return false;}
 },{timeout:25000});
 await a.page.locator(".local-chat").getByRole("button",{name:"Say",exact:true}).click();
 const ack=await sent;assert.equal(ack.status(),200);assert.equal((await ack.json()).sentChat?.[1],message);
 await received;
 await b.page.getByText("Chat safety",{exact:true}).click();
 await b.page.waitForFunction(text=>[...document.querySelectorAll('select[aria-label="Recent chat message"] option')].some(o=>o.textContent.includes(text)),message,{timeout:10000});
 console.log("PASS production Village UI: two real Chromium sessions, same room, position snapshot, anonymous chat in recipient UI.");
 await b.page.locator("#village-game-menu [data-close]").click();
 await b.page.screenshot({path:"browser-evidence/production-village-chat.png"});
 // Explicitly stop both clients to avoid continued writes while leaving.
 for(const c of [a,b]){
  if(c===b){await c.page.locator("#village-menu-toggle").click();await c.page.locator("#village-menu-community-open").click();const details=c.page.locator(".community-tools");if(!await details.evaluate(e=>e.open))await details.locator(":scope > summary").click();}
  await c.page.locator("#presence-toggle").click();
  await c.page.waitForFunction(()=>document.querySelector("#presence-status")?.textContent.includes("Solo"),{},{timeout:10000});
 }
}catch(error){failed=true;console.error("Production Village browser smoke failed:",String(error.message).split("\n")[0]);}
finally{
 // Close pages first so no heartbeat can resurrect a cleaned-up session.
 for(const c of clients)try{await c.page.close();}catch{}
 for(const c of clients)try{await cleanup(c);}catch{failed=true;console.error("Guest cleanup not confirmed; normal presence TTL applies.");}
 await browser.close();
}
if(failed)process.exitCode=1;else console.log("PASS both browser guests cleaned up.");
