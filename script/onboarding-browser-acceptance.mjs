// UI evidence from real production HTML and isolated RPC/wallet fixtures. No blockchain writes.
import assert from "node:assert/strict";
import {mkdir} from "node:fs/promises";
import {chromium} from "playwright";
import {WORLD_V013_REALM} from "../gno3d/chain/gno-rpc.mjs";
const base=process.env.GROWHAVEN_TEST_URL||"http://127.0.0.1:4173";
const owner="g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec";
const typed=s=>"("+JSON.stringify(s)+" string)";
const out="browser-evidence/onboarding";
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true});
async function proof(page,width,label,primary){
 const actual=page.locator(primary);
 await actual.waitFor({state:"visible"});
 const info=await page.evaluate(selector=>{
  const b=document.querySelector(selector),r=b.getBoundingClientRect(),s=getComputedStyle(b);
  return {viewport:[innerWidth,innerHeight],scroll:document.documentElement.scrollWidth,button:[r.left,r.top,r.right,r.bottom,r.height],edge:s.borderBottomWidth,blocked:document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)!==b&&!b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))};
 },primary);
 await page.screenshot({path:out+"/"+width+"-"+label+".png",animations:"disabled"});
 assert.ok(info.scroll<=info.viewport[0]+1,JSON.stringify(info));
 assert.ok(info.button[0]>=0&&info.button[1]>=0&&info.button[2]<=info.viewport[0]+1&&info.button[3]<=info.viewport[1]+1&&info.button[4]>=54&&!info.blocked,JSON.stringify(info));
 assert.equal(info.edge,"6px");
 if(!primary.startsWith("#entry")&&!primary.startsWith("#confirmation")&&!primary.startsWith("#social"))assert.ok(await page.locator(".secondary-links").evaluate(e=>[...e.children].every(c=>{const r=c.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1;})),"Secondary navigation is clipped");
}
try{
 for(const viewport of [{width:360,height:800},{width:768,height:1024},{width:1440,height:900}]){
  const ctx=await browser.newContext({viewport,deviceScaleFactor:1,reducedMotion:"reduce"});
  let stage="create",writes=0;
  await ctx.addInitScript(owner=>{
   globalThis.adena={GetAccount:async()=>({status:"success",code:0,data:{address:owner,chainId:"onyx-1"}}),AddEstablish:async()=>({status:"success",code:0,data:{}}),DoContract:async()=>{await globalThis.fixtureWrite();throw Error("Unexpected wallet write");}};
  },owner);
  await ctx.exposeBinding("fixtureWrite",()=>{writes++;});
  await ctx.route("https://rpc.onyx.testnets.gno.land/**",async route=>{
   const u=new URL(route.request().url());let result;
   if(u.pathname==="/status")result={node_info:{network:"onyx-1"},sync_info:{catching_up:false,latest_block_height:"1749836"}};
   else if(u.pathname==="/abci_query"){
    const expr=Buffer.from(u.searchParams.get("data").slice(2),"hex").toString("utf8"),m=expr.match(/^(.+)\.([A-Za-z]+)\((.*)\)$/);
    assert.ok(m&&m[1]===WORLD_V013_REALM,expr);
    const claimed=["harvest","unlocked","locked","play"].includes(stage),sold=["unlocked","play"].includes(stage),role=stage==="play"?"Farmer":"",plot=stage==="harvest"?Math.floor(Date.now()/1000)-1+",true":"0,false";
    const values={CharacterProfile:typed(stage==="create"?"uncreated":"v1|2|"+owner+"|Kiwkiw|female|1|100|2592100"),Snapshot:typed(claimed?"v1|20,6,0|"+plot+"|0,false".repeat(5):"unclaimed"),Inventory:typed(claimed?"v2|"+role+"|20,0,6,0,0,0,0,0,0":"unclaimed"),StarterPackState:typed(claimed?(role?"v1|CLAIMED|Farmer":"v1|LOCKED|"):"unclaimed"),TutorialState:typed(claimed?(sold?"v1|true|true|true":"v1|false|false|false"):"unclaimed"),StarterPropertyID:role?"(1 int)":"(0 int)"};
    if(!Object.hasOwn(values,m[2]))throw Error("Unexpected fixture query "+expr);
    result={response:{ResponseBase:{Error:null,Data:Buffer.from(values[m[2]]).toString("base64")}}};
   }else throw Error("Unexpected request "+u.pathname);
   await route.fulfill({json:{result},headers:{"access-control-allow-origin":"*"}});
  });
  const page=await ctx.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));
  const home=()=>page.goto(base+"/gno3d/",{waitUntil:"domcontentloaded"});
  await home();await page.locator("#create").waitFor({state:"visible"});
  assert.equal(await page.locator("#roles button:disabled").count(),4);
  assert.notEqual(await page.locator("#create .avatars img").nth(0).getAttribute("src"),await page.locator("#create .avatars img").nth(1).getAttribute("src"));
  await page.locator("#create .avatars input[value=female]").check();
  await page.locator("#username").fill("Kiwkiw");await proof(page,viewport.width,"create","#create button[type=submit]");
  await page.locator("#create button[type=submit]").click();await proof(page,viewport.width,"confirm","#confirmation-approve");
  assert.match(await page.locator("#confirmation-message").textContent(),/creating Kiwkiw on the Onyx testnet/);
  await page.keyboard.press("Escape");await page.locator("#confirmation-sheet").waitFor({state:"hidden"});assert.equal(writes,0);
  await page.waitForFunction(()=>!document.querySelector("#create button").disabled);
  assert.equal(await page.locator("#create button").evaluate(e=>e===document.activeElement),true);
  stage="created";await home();await page.locator("#identity").filter({hasText:"Kiwkiw"}).waitFor({state:"visible"});
  assert.equal(await page.locator("#identity").textContent(),"Kiwkiw");await proof(page,viewport.width,"created","#claim");
  await page.locator("#social-open").click();await page.waitForFunction(()=>[...document.querySelectorAll("#social-sheet img")].every(i=>i.complete&&i.naturalWidth>0));assert.equal(await page.locator("#social-sheet button:disabled").count(),3);await proof(page,viewport.width,"link-accounts","#social-sheet .account-primary");await page.locator("#social-sheet .account-primary").click();
  stage="harvest";await home();await page.locator('[data-act="Harvest"]').waitFor({state:"visible"});assert.equal(await page.locator("#harvest-count").textContent(),"2 of 4");await proof(page,viewport.width,"first-harvest",'[data-act="Harvest"]');
  stage="locked";await home();await page.locator('[data-act="Plant"]').waitFor({state:"visible"});assert.equal(await page.locator("#roles button:disabled").count(),4);await proof(page,viewport.width,"profession-locked",'[data-act="Plant"]');
  stage="unlocked";await home();await page.locator('[data-role="Rancher"]:enabled').waitFor({state:"visible"});await page.locator('[data-role="Rancher"]').click();assert.equal(writes,0);assert.equal(await page.locator("#choose-role").textContent(),"Choose Rancher");await proof(page,viewport.width,"profession-open","#choose-role");
  stage="play";await home();await page.locator("#enter-link").waitFor({state:"visible"});await proof(page,viewport.width,"play","#enter-link");assert.equal(writes,0);assert.deepEqual(errors,[]);
  await ctx.close();
  // Entry states exercised with actual play-entry controller and a deliberately delayed wallet read.
  const entry=await browser.newContext({viewport,deviceScaleFactor:1,reducedMotion:"reduce"});
  await entry.addInitScript(()=>{let first=true;const error=type=>({status:"failure",code:2000,type,message:type==="WALLET_LOCKED"?"Adena is Locked.":"Not connected"});globalThis.adena={GetAccount:async()=>{if(first){first=false;await new Promise(r=>setTimeout(r,1800));return error("WALLET_LOCKED");}return error("NOT_CONNECTED");},AddEstablish:async()=>{await new Promise(r=>setTimeout(r,4000));return error("CONNECTION_REJECTED");}};});
  await entry.route("https://rpc.onyx.testnets.gno.land/**",r=>r.abort());
  const ep=await entry.newPage();await ep.goto(base+"/gno3d/play.html?mode=world-v013",{waitUntil:"domcontentloaded"});
  await ep.locator('#entry-screen[data-state="loading"]').waitFor({state:"visible"});
  await ep.screenshot({path:out+"/"+viewport.width+"-loading.png",animations:"disabled"});
  assert.equal(await ep.locator(".entry-progress").getAttribute("aria-valuenow"),null);
  await ep.locator('#entry-screen[data-state="wallet"]').waitFor({state:"visible"});
  assert.match(await ep.locator("#entry-title").textContent(),/Unlock your wallet/);await proof(ep,viewport.width,"wallet-locked","#entry-connect");
  await ep.locator("#entry-connect").click();await ep.locator('#entry-screen[data-state="approval"]').waitFor({state:"visible"});
  assert.equal(await ep.locator("#entry-connect").isDisabled(),true);await proof(ep,viewport.width,"wallet-approval","#entry-connect");
  await entry.close();
  console.log("PASS onboarding "+viewport.width+" CSS px: loading, wallet, character, confirmation, harvest, professions, account links; zero writes");
 }
}finally{await browser.close();}
