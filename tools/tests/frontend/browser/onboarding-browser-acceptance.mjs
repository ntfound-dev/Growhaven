// UI evidence from real production HTML and isolated RPC/wallet fixtures. No blockchain writes.
import assert from "node:assert/strict";
import {mkdir,writeFile} from "node:fs/promises";
import {chromium} from "playwright";
import {WORLD_V013_REALM} from "../../../../app/chain/gno-rpc.mjs";
const base=process.env.GROWHAVEN_TEST_URL||"http://127.0.0.1:4173";
const owner="g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec";
const typed=s=>"("+JSON.stringify(s)+" string)";
const out="browser-evidence/onboarding";
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:["--enable-unsafe-swiftshader","--use-angle=swiftshader"]});
const metrics=[];
async function inspectTextAndLayout(page,width,label,primary=null){
 const detail=await page.evaluate(({primary})=>{
  const root=document.querySelector("dialog[open]")??(document.body.classList.contains("entry-loading")?document.querySelector("#entry-screen"):document.querySelector(".shell"));
  const visible=e=>e&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=="hidden"&&getComputedStyle(e).display!=="none"&&!e.closest("[hidden]");
  const texts=[],walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  for(let n=walker.nextNode();n;n=walker.nextNode()){
   const e=n.parentElement;if(!n.textContent.trim()||!visible(e)||e.closest("script,style,svg"))continue;
   const range=document.createRange();range.selectNodeContents(n);if(!range.getClientRects().length)continue;
   texts.push({text:n.textContent.trim().slice(0,75),px:parseFloat(getComputedStyle(e).fontSize)});
  }
  for(const e of root.querySelectorAll('input:not([type=radio])'))if(visible(e))texts.push({text:e.id||e.placeholder,px:parseFloat(getComputedStyle(e).fontSize)});
  const rect=e=>{if(!e)return null;const r=e.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height};};
  const left=document.querySelector(".farm-view"),right=document.querySelector(".farm-entry"),button=primary?document.querySelector(primary):null,screen=document.querySelector("#entry-screen");
  return {viewport:[innerWidth,innerHeight],minFont:Math.min(...texts.map(t=>t.px)),fontViolations:texts.filter(t=>t.px<12),dialogMin:root.tagName==="DIALOG"?Math.min(...texts.map(t=>t.px)):null,columns:left&&right?{left:rect(left),right:rect(right),display:getComputedStyle(document.querySelector(".entry")).display}:null,primary:button?{rect:rect(button),position:getComputedStyle(button).position}:null,loading:screen&&document.body.classList.contains("entry-loading")?{board:rect(screen.querySelector(".entry-shell")),background:getComputedStyle(screen).backgroundImage,innerBackground:getComputedStyle(screen.querySelector(".entry-content")).backgroundColor,progressValue:screen.querySelector(".entry-progress").getAttribute("aria-valuenow")}:null};
 },{primary});
 metrics.push({width,label,...detail});
 console.log("UI METRIC "+JSON.stringify({width,label,...detail}));
 assert.ok(Number.isFinite(detail.minFont)&&detail.fontViolations.length===0,JSON.stringify(detail));
 if(detail.dialogMin!==null)assert.ok(detail.dialogMin>=14,JSON.stringify(detail));
 if(detail.columns){
  if(width>=900){assert.equal(detail.columns.display,"grid");assert.ok(detail.columns.left.right<=detail.columns.right.x+1&&detail.columns.left.height>=detail.viewport[1]-1&&detail.columns.right.width<=440,JSON.stringify(detail));}
  else if(await page.locator("#character-stage").isVisible())assert.ok(detail.columns.left.height>=220&&detail.columns.left.height<=300,JSON.stringify(detail));else assert.ok(detail.columns.left.height<=96,JSON.stringify(detail));
 }
 if(detail.primary&&width<900&&await page.locator(primary).evaluate(e=>e.classList.contains("flow-primary")))assert.equal(detail.primary.position,"fixed");
 if(detail.loading){assert.ok(detail.loading.board.width<=420&&detail.loading.background.includes("valley.webp")&&detail.loading.progressValue===null,JSON.stringify(detail));assert.equal(detail.loading.innerBackground,"rgba(0, 0, 0, 0)");}
 return detail;
}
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
 await inspectTextAndLayout(page,width,label,primary);
 if(!primary.startsWith("#entry")&&!primary.startsWith("#confirmation")&&!primary.startsWith("#social"))assert.ok(await page.locator(".secondary-links").evaluate(e=>[...e.children].every(c=>{const r=c.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1;})),"Secondary navigation is clipped");
}
try{
 for(const viewport of [{width:360,height:800},{width:768,height:1024},{width:1440,height:900}]){
  const ctx=await browser.newContext({viewport,deviceScaleFactor:1,reducedMotion:viewport.width===360?"no-preference":"reduce",locale:"en-US"});
  let stage="create",writes=0,connections=0;
  await ctx.addInitScript(owner=>{
   globalThis.adena={GetAccount:async()=>sessionStorage.getItem("fixture-connected")==="1"?({status:"success",code:0,data:{address:owner,chainId:"onyx-1"}}):({status:"failure",code:4000,type:"NOT_CONNECTED"}),AddEstablish:async()=>{await globalThis.fixtureConnection();sessionStorage.setItem("fixture-connected","1");return {status:"success",code:0,data:{}};},DoContract:async()=>{await globalThis.fixtureWrite();throw Error("Unexpected wallet write");}};
  },owner);
  await ctx.exposeBinding("fixtureWrite",()=>{writes++;});await ctx.exposeBinding("fixtureConnection",()=>{connections++;});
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
  const home=()=>page.reload({waitUntil:"domcontentloaded"});
  await page.goto(base+"/app/",{waitUntil:"domcontentloaded"});
  await page.locator("#main-menu").waitFor({state:"visible"});
  assert.equal(await page.locator("#main-menu #privacy-open").count(),1);assert.equal(await page.locator(".shell #privacy-open,.shell #storage-notice").count(),0);
  await page.locator("#main-menu #storage-dismiss").click();assert.equal(await page.locator("#storage-notice").isVisible(),false);assert.equal(await page.evaluate(()=>localStorage.getItem("growhaven-storage-notice-v2")),"1");
  await page.reload({waitUntil:"domcontentloaded"});await page.locator("#main-menu").waitFor({state:"visible"});assert.equal(await page.locator("#storage-notice").isVisible(),false);
  await page.locator("#privacy-open").click();await page.locator("#privacy-dialog").waitFor({state:"visible"});await page.locator("#privacy-dialog header button").click();await page.locator("#privacy-dialog").waitFor({state:"hidden"});
  assert.equal(await page.locator(".discover-banner").count(),3);await page.waitForFunction(()=>[...document.querySelectorAll(".discover-banner img")].every(i=>i.complete&&i.naturalWidth>0));await page.locator("#menu-landscape[data-scene=ready] canvas").waitFor({state:"visible",timeout:30000});
  assert.equal(await page.locator("#menu-landscape").getAttribute("data-landmarks"),"market,civic,livestock,quest-board,fountain");assert.equal(await page.locator(".menu-community [data-provider]").count(),3);assert.equal(await page.locator(".discover-art").count(),3);await page.waitForFunction(()=>[...document.querySelectorAll(".discover-art")].every(i=>i.dataset.rendered==="true"&&i.complete&&i.naturalWidth===640));
  const discoverCards=await page.locator(".menu-slide").evaluateAll(es=>es.map(e=>({h:e.getBoundingClientRect().height,images:e.querySelectorAll("img").length})));assert.ok(discoverCards.every(c=>c.h<=200&&c.images===1),JSON.stringify(discoverCards));
  await page.locator(".menu-top [data-menu-dialog=menu-settings]").click();assert.equal(await page.locator("#menu-language").inputValue(),"en");await page.locator("#menu-language").selectOption("id");assert.equal(await page.locator("[data-dock=home]").innerText(),"Beranda");assert.equal(await page.locator("#start-grow-card .start-pack-price").textContent(),"Segera hadir");assert.equal(await page.locator("#start-grow-status").textContent(),"Isi dan harga paket belum tersedia.");assert.equal(await page.locator("#start-grow").isDisabled(),true);await page.locator("#menu-language").selectOption("en");await page.locator("#menu-settings form button").click();await page.locator("#menu-settings").waitFor({state:"hidden"});
  assert.equal(await page.locator(".shell").isVisible(),false);assert.equal(await page.locator("#menu-play").isVisible(),true);assert.equal(await page.locator("#menu-village").isVisible(),true);assert.equal(await page.locator(".menu-dock").isVisible(),true);
  const layout=await page.evaluate(()=>({w:innerWidth,scroll:document.documentElement.scrollWidth,dock:document.querySelector(".menu-dock").getBoundingClientRect().toJSON()}));assert.ok(layout.scroll<=layout.w+1&&layout.dock.left>=0&&layout.dock.right<=layout.w+1,JSON.stringify(layout));
  await page.locator("#menu-next").click();await page.waitForFunction(()=>document.querySelector("[data-slide=\"1\"]").getAttribute("aria-current")==="true");assert.equal(await page.locator("#main-menu [data-menu-dialog=menu-region]").count(),0);await page.locator(".menu-dock [data-menu-dialog=menu-guide]").click();await page.locator("#menu-guide").waitFor({state:"visible"});await page.locator("#menu-guide form button").click();await page.locator("#menu-guide").waitFor({state:"hidden"});
  await page.screenshot({path:out+"/"+viewport.width+"-main-menu.png",animations:"disabled"});
  // Reproduce a slow module download; controls must be disabled until their handlers exist.
  let releaseController;const controllerGate=new Promise(resolve=>{releaseController=resolve;});
  let controllerRequested;const requested=new Promise(resolve=>{controllerRequested=resolve;});
  const controllerRoute="**/pages/onboarding-v012.mjs";
  await page.route(controllerRoute,async route=>{controllerRequested();await controllerGate;await route.continue();});
  try{await page.locator("#menu-play").click();await requested;assert.equal(await page.locator("#connect").isDisabled(),true);assert.equal(await page.locator('[data-wallet-mode="register"]').isDisabled(),true);assert.equal(await page.locator('[data-wallet-mode="signin"]').isDisabled(),true);assert.equal(await page.locator("#account-setup").getAttribute("aria-busy"),"true");assert.equal(writes,0);assert.equal(connections,0);}
  finally{releaseController();}
  await page.locator('#account-setup[data-controller="ready"] #connect:not(:disabled)').waitFor({state:"visible"});await page.unroute(controllerRoute);assert.equal(connections,0);
  // Login buttons belong to the card, not a fixed mobile footer. Exercise
  // both presentation modes without opening a wallet or changing its state.
  const walletLayout=await page.evaluate(()=>{
   const card=document.querySelector(".farm-entry"),primary=document.querySelector("#appkit-connect"),direct=document.querySelector("#connect"),links=document.querySelector(".secondary-links");
   const was=primary.hidden;primary.hidden=false;direct.classList.remove("account-primary","flow-primary");direct.classList.add("text-action");
   const r=card.getBoundingClientRect(),a=primary.getBoundingClientRect(),b=direct.getBoundingClientRect(),n=links.getBoundingClientRect();
   const result={primaryPosition:getComputedStyle(primary).position,alternatePosition:getComputedStyle(direct).position,inside:a.left>=r.left&&a.right<=r.right&&a.top>=r.top&&a.bottom<=r.bottom,ordered:a.bottom<=b.top+1&&b.bottom<=n.top+1,overflow:document.documentElement.scrollWidth>innerWidth+1};
   primary.hidden=was;direct.classList.remove("text-action");if(was)direct.classList.add("account-primary","flow-primary");else direct.classList.add("text-action");return result;
  });
  assert.equal(walletLayout.primaryPosition,"static");assert.equal(walletLayout.alternatePosition,"static");assert.equal(walletLayout.inside,true);assert.equal(walletLayout.ordered,true);assert.equal(walletLayout.overflow,false);
  await page.locator('[data-wallet-mode="register"]').click();assert.match(await page.locator("#wallet-mode-title").textContent(),/Create your character/);assert.equal(await page.locator('[data-wallet-mode="register"]').getAttribute("aria-pressed"),"true");assert.equal(connections,0);
  await page.locator("#connect").click();await page.locator("#create").waitFor({state:"visible"});assert.equal(connections,1);assert.equal(writes,0);assert.equal(await page.locator("#referral-field").isVisible(),true);assert.equal(await page.locator("#referral-code").isDisabled(),true);assert.equal(await page.locator("#referral-code").getAttribute("required"),null);assert.match(await page.locator("#referral-help").innerText(),/coming soon/);
  assert.equal(await page.locator("#roles button:disabled").count(),4);
  assert.notEqual(await page.locator("#create .avatars img").nth(0).getAttribute("src"),await page.locator("#create .avatars img").nth(1).getAttribute("src"));
  await page.waitForFunction(()=>[...document.querySelectorAll("#create .avatars img")].every(i=>i.complete&&i.naturalWidth>0));
  await page.locator("#character-scene[data-scene=ready] canvas.character-stage-canvas[data-avatar=male]").waitFor({state:"visible"});await page.locator("#avatar-portrait-male[data-portrait=male][data-avatar-facing=front]").waitFor({state:"visible"});await page.locator("#avatar-portrait-female[data-portrait=female][data-avatar-facing=front]").waitFor({state:"visible"});
  const portraits=await page.locator("#create .avatar-portrait").evaluateAll(nodes=>nodes.map(node=>{const image=node.querySelector("img"),canvas=node.querySelector("canvas");return {gender:canvas.dataset.avatarPortrait,painted:canvas.dataset.portrait,canvasHidden:canvas.hidden,imageHidden:image.hidden,canvasDisplay:getComputedStyle(canvas).display,imageDisplay:getComputedStyle(image).display,width:canvas.width,height:canvas.height};}));
  assert.deepEqual(portraits.map(p=>({gender:p.gender,painted:p.painted,canvasHidden:p.canvasHidden,imageHidden:p.imageHidden,canvasDisplay:p.canvasDisplay,imageDisplay:p.imageDisplay,width:p.width,height:p.height})),["male","female"].map(gender=>({gender,painted:gender,canvasHidden:false,imageHidden:true,canvasDisplay:"block",imageDisplay:"none",width:192,height:192})),JSON.stringify(portraits));
  assert.equal(await page.locator("#character-preview-fallback").evaluate(e=>e.hidden),true,"legacy large portrait must stay hidden when the 3D stage is ready");
  assert.equal(await page.locator("#menu-landscape canvas").count(),0,"account preview must not retain menu WebGL context");
  await page.locator("#create .avatars input[value=female]").check();await page.locator("#character-scene canvas[data-avatar=female][data-avatar-facing=front]").waitFor({state:"visible"});await page.locator("#character-rotate-right").click();await page.locator("#character-zoom-in").click();
  await page.locator("#username").fill("Kiwkiw");await proof(page,viewport.width,"create","#create button[type=submit]");
  await page.locator("#create button[type=submit]").click();await proof(page,viewport.width,"confirm","#confirmation-approve");
  assert.match(await page.locator("#confirmation-message").textContent(),/creating Kiwkiw on the Onyx testnet/);
  await page.keyboard.press("Escape");await page.locator("#confirmation-sheet").waitFor({state:"hidden"});assert.equal(writes,0);
  await page.waitForFunction(()=>!document.querySelector("#create button").disabled);
  assert.equal(await page.locator("#create button").evaluate(e=>e===document.activeElement),true);
  stage="created";await home();await page.locator("#identity").filter({hasText:"Kiwkiw"}).waitFor({state:"visible"});assert.equal(connections,1);assert.equal(await page.locator("#create").isVisible(),false);
  assert.equal(await page.locator("#identity").textContent(),"Kiwkiw");
  assert.equal(await page.locator("#start-free").isChecked(),true);assert.equal(await page.locator("#start-grow").isDisabled(),true);
  assert.deepEqual(await page.locator("#start-free-items li").allTextContents(),["20 Coin","6 wheat seeds","2 corn seeds"]);
  assert.equal(await page.locator("#start-grow-card .start-pack-price").textContent(),"Coming soon");assert.equal(await page.locator("#start-grow-status").textContent(),"Package details and price are not available yet.");
  const unavailableLabel=page.locator("#start-grow-label");await unavailableLabel.scrollIntoViewIfNeeded();assert.equal(await page.locator("#start-grow").isEnabled(),false);const target=await unavailableLabel.boundingBox();assert.ok(target&&target.width>0&&target.height>0);await page.mouse.click(target.x+target.width/2,target.y+target.height/2);assert.equal(await page.locator("#start-free").isChecked(),true);assert.equal(writes,0);assert.equal(await page.locator("#confirmation-sheet").isVisible(),false);
  const cards=await page.locator(".start-pack-card").evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect(),label=e.querySelector("strong"),s=getComputedStyle(e),t=getComputedStyle(label);return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom,font:t.fontSize,ink:s.color,bg:s.backgroundColor,opacity:s.opacity};}));
  assert.equal(cards.length,2);assert.ok(Math.abs(cards[0].w-cards[1].w)<=1&&Math.abs(cards[0].h-cards[1].h)<=1,JSON.stringify(cards));assert.equal(cards[0].font,cards[1].font);assert.equal(cards[0].ink,cards[1].ink);assert.equal(cards[0].bg,cards[1].bg);assert.equal(cards[0].opacity,cards[1].opacity);
  if(viewport.width<600)assert.ok(cards[0].bottom<=cards[1].y);else assert.ok(cards[0].right<=cards[1].x);
  console.log("PACK METRIC "+JSON.stringify({width:viewport.width,cards}));
  await proof(page,viewport.width,"created","#claim");
  await page.locator("#claim").click();await page.locator("#confirmation-sheet").waitFor({state:"visible"});assert.match(await page.locator("#confirmation-message").textContent(),/claiming your farm on the Onyx testnet/);assert.equal(writes,0);await page.keyboard.press("Escape");await page.locator("#confirmation-sheet").waitFor({state:"hidden"});assert.equal(writes,0);await page.waitForFunction(()=>!document.querySelector("#claim").disabled);
  await page.locator("#social-open").click();await page.waitForFunction(()=>[...document.querySelectorAll("#social-sheet img")].every(i=>i.complete&&i.naturalWidth>0));const providers=page.locator("#social-sheet [data-social-provider]");assert.deepEqual(await providers.evaluateAll(es=>es.map(e=>e.dataset.socialProvider)),["google","telegram","discord","x"]);for(const provider of await providers.all()){assert.equal(await provider.locator("button").isVisible(),false);assert.equal(await provider.locator("button").isDisabled(),true);assert.equal(await provider.locator("small").isVisible(),false);}const verification=page.locator("#social-sheet .player-verification");assert.equal(await verification.count(),1);assert.equal(await verification.isVisible(),false);assert.equal(await verification.locator("button:disabled").count(),2);await proof(page,viewport.width,"link-accounts","#social-sheet .account-primary");await page.locator("#social-sheet .account-primary").click();
  // Explicit wallet proof and a server-confirmed session, without a real signature or chain write.
  let verifiedSession=false,signatures=0;
  await page.route("**/api/player-auth",async route=>{const body=route.request().postDataJSON();let response;
   if(body.op==="begin"){const nonce="a".repeat(43);response={nonce,signer:owner,world:"v013",purpose:"growhaven/auth/SignIn",data:"Sign in to Growhaven (v013). No transaction or wallet permission is granted. Nonce: "+nonce};}
   else if(body.op==="finish"){assert.equal(body.nonce,"a".repeat(43));verifiedSession=true;response={character:{playerId:2,username:"Kiwkiw"}};}
   else if(body.op==="status")response={character:verifiedSession?{playerId:2,username:"Kiwkiw"}:null};
   else if(body.op==="logout"){verifiedSession=false;response={character:null};}
   else throw Error("Unexpected auth operation");
   await route.fulfill({json:response});
  });
  await page.route("**/api/social-accounts",route=>route.fulfill({status:503,json:{error:"Account linking is not open yet"}}));
  await page.exposeFunction("fixtureProof",()=>{signatures++;return {status:"success",code:0,data:{signed:{fixture:true},signature:{fixture:true}}};});
  await page.evaluate(()=>{globalThis.adena.SignArbitrary=()=>globalThis.fixtureProof();});
  await page.locator("#social-open").click();
  const verificationPanel=page.locator("#social-sheet .player-verification");
  await verificationPanel.locator('button').first().click();
  await verificationPanel.locator('p').filter({hasText:"Wallet verified"}).waitFor({state:"visible"});
  assert.equal(signatures,1);assert.equal(verifiedSession,true);
  await page.locator("#social-status").filter({hasText:"Account linking is coming soon"}).waitFor({state:"visible"});
  assert.equal(await page.locator("#social-sheet [data-social-provider] small:visible").count(),0);assert.equal(await page.locator("#social-sheet [data-social-provider] button:visible").count(),0);assert.equal(await page.locator("#social-status").innerText(),"Account linking is coming soon.");
  assert.equal(await page.locator("#social-sheet [data-social-provider] button:disabled").count(),4);
  await page.locator("#social-sheet .account-primary").click();await page.locator("#social-sheet").waitFor({state:"hidden"});assert.equal(writes,0);
  stage="harvest";await home();await page.locator("#identity-card").waitFor({state:"visible"});await page.locator("#enter-link").waitFor({state:"visible"});assert.equal(await page.locator("#tutorial").isVisible(),false);assert.equal(await page.locator("#onboarding-progress").isVisible(),false,JSON.stringify(await page.evaluate(()=>({step:document.body.dataset.accountStep,title:document.querySelector("#account-title")?.textContent,subtitle:document.querySelector("#account-subtitle")?.textContent,tutorialHidden:document.querySelector("#tutorial")?.hidden,progressHidden:document.querySelector("#onboarding-progress")?.hidden,enterHidden:document.querySelector("#enter")?.hidden,role:document.querySelector("#roles")?.textContent}))));assert.match(await page.locator("#account-subtitle").textContent(),/Continue in the Starter Farm/);await page.locator("#enter-link").waitFor({state:"visible"});await proof(page,viewport.width,"continue-to-starter-farm","#enter-link");
  stage="locked";await home();await page.locator("#identity-card").waitFor({state:"visible"});await page.locator("#enter-link").waitFor({state:"visible"});assert.equal(await page.locator("#tutorial").isVisible(),false);assert.equal(await page.locator("#roles button:disabled").count(),4);await page.locator("#enter-link").waitFor({state:"visible"});await proof(page,viewport.width,"profession-locked","#enter-link");
  stage="unlocked";await home();await page.locator('[data-role="Rancher"]:enabled').waitFor({state:"visible"});await page.locator('[data-role="Rancher"]').click();assert.equal(writes,0);assert.equal(await page.locator("#choose-role").textContent(),"Choose Rancher");assert.equal(await page.locator("#profession-detail-title").textContent(),"Rancher");assert.equal(await page.locator("#enter").isVisible(),false);await proof(page,viewport.width,"profession-open","#choose-role");
  stage="play";await home();await page.locator("#enter-link").waitFor({state:"visible"});await proof(page,viewport.width,"play","#enter-link");await page.locator("#enter-link").click();await page.locator("#menu-region").waitFor({state:"visible"});assert.match(await page.locator("#menu-region").textContent(),/Not available/);await page.locator("#menu-region [value=cancel]").click();await page.locator("#menu-region").waitFor({state:"hidden"});assert.match(page.url(),/#account-setup$/);assert.equal(writes,0);assert.equal(connections,1);await page.evaluate(()=>{sessionStorage.removeItem("fixture-connected");window.dispatchEvent(new Event("focus"));});await page.locator("#connect:not(:disabled)").waitFor({state:"visible"});assert.equal(await page.locator("#identity-card").isVisible(),false);assert.equal(await page.locator("#enter").isVisible(),false);assert.equal(writes,0);assert.deepEqual(errors,[]);
  await ctx.close();
  // Entry states exercised with actual play-entry controller and a deliberately delayed wallet read.
  const entry=await browser.newContext({viewport,deviceScaleFactor:1,reducedMotion:"reduce"});
  await entry.addInitScript(()=>{let first=true;const error=type=>({status:"failure",code:2000,type,message:type==="WALLET_LOCKED"?"Adena is Locked.":"Not connected"});globalThis.adena={GetAccount:async()=>{if(first){first=false;await new Promise(r=>setTimeout(r,1800));return error("WALLET_LOCKED");}return error("NOT_CONNECTED");},AddEstablish:async()=>{await new Promise(r=>setTimeout(r,4000));return error("CONNECTION_REJECTED");}};});
  await entry.route("https://rpc.onyx.testnets.gno.land/**",r=>r.abort());
  const ep=await entry.newPage();const diagnostics=[];ep.on("console",m=>{if(m.type()==="warning"&&m.text().startsWith("Growhaven entry:"))diagnostics.push(m.text());});const boardStyle=()=>ep.locator("#entry-screen .entry-shell").evaluate(e=>{const s=getComputedStyle(e);return [s.backgroundColor,s.borderColor,s.borderRadius,s.width];});await ep.goto(base+"/app/play.html?mode=world-v013",{waitUntil:"domcontentloaded"});
  await ep.locator('#entry-screen[data-state="loading"]').waitFor({state:"visible"});
  await ep.screenshot({path:out+"/"+viewport.width+"-loading.png",animations:"disabled"});
  await inspectTextAndLayout(ep,viewport.width,"loading");
  assert.equal(await ep.locator(".entry-progress").getAttribute("aria-valuenow"),null);
  const loadingStyle=await boardStyle();
  await ep.locator('#entry-screen[data-state="wallet"]').waitFor({state:"visible"});
  assert.deepEqual(await boardStyle(),loadingStyle);assert.equal(await ep.locator("#entry-recovery a").count(),0);assert.equal(await ep.locator("#entry-screen .entry-back").isVisible(),true);assert.equal(await ep.locator("#entry-error-details, #entry-error-text").count(),0);assert.ok(diagnostics.some(m=>/locked/i.test(m)),"Wallet error retained in console");
  assert.match(await ep.locator("#entry-title").textContent(),/Unlock your wallet/);await proof(ep,viewport.width,"wallet-locked","#entry-connect");
  await ep.locator("#entry-connect").click();await ep.locator('#entry-screen[data-state="approval"]').waitFor({state:"visible"});
  assert.equal(await ep.locator("#entry-connect").isDisabled(),true);assert.deepEqual(await boardStyle(),loadingStyle);assert.equal(await ep.locator(".entry-progress").isVisible(),true);await proof(ep,viewport.width,"wallet-approval","#entry-connect");
  await entry.close();
  console.log("PASS onboarding "+viewport.width+" CSS px: loading, wallet, character, confirmation, harvest, professions, account links; zero writes");
 }
}finally{await writeFile(out+"/layout-metrics.json",JSON.stringify(metrics,null,2));await browser.close();}
