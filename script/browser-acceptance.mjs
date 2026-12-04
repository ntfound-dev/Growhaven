import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { chromium } from "playwright";

const base=process.env.GROWHAVEN_TEST_URL||"http://127.0.0.1:4173";
const out="browser-evidence";
await mkdir(out,{recursive:true});
const three=await readFile(new URL("../node_modules/three/build/three.module.js",import.meta.url));
const browser=await chromium.launch({headless:true,args:["--enable-unsafe-swiftshader","--use-angle=swiftshader"]});
const cases=[
 {name:"desktop-1440",width:1440,height:900,mobile:false},
 {name:"desktop-1280",width:1280,height:720,mobile:false},
 {name:"mobile-portrait",width:390,height:844,mobile:true},
 {name:"mobile-landscape",width:844,height:390,mobile:true}
];
function intersects(a,b){return a.x<b.x+b.width-.5&&a.x+a.width>b.x+.5&&a.y<b.y+b.height-.5&&a.y+a.height>b.y+.5}
async function bounds(page,selector){
 const b=await page.locator(selector).boundingBox();
 assert.ok(b&&b.width>0&&b.height>0,selector+" visible");
 const v=page.viewportSize();
 assert.ok(b.x>=-1&&b.y>=-1&&b.x+b.width<=v.width+1&&b.y+b.height<=v.height+1,selector+" exceeds viewport: "+JSON.stringify(b));
 return b;
}
try{
 for(const c of cases){
  const ctx=await browser.newContext({viewport:{width:c.width,height:c.height},deviceScaleFactor:1,isMobile:c.mobile,hasTouch:c.mobile});
  const page=await ctx.newPage();
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js",r=>r.fulfill({body:three,contentType:"text/javascript",headers:{"access-control-allow-origin":"*"}}));
  try{
   await page.goto(base+"/gno3d/",{waitUntil:"domcontentloaded"});
   await page.locator("#local-start").waitFor({state:"visible"});
   await page.locator("#wallet-start").waitFor({state:"visible"});
   assert.equal(await page.locator("#valley-start").isVisible(),false,"advanced tools collapsed");
   await page.locator(".advanced summary").click();
   assert.equal(await page.locator("#valley-start").isVisible(),true,"legacy entry remains accessible");
   await page.locator(".advanced summary").click();
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"launcher horizontal overflow");
   await page.locator(".hero-cta").click();
   await page.waitForFunction(()=>location.hash==="#choose-title");
   await page.screenshot({path:out+"/"+c.name+"-launcher.png",fullPage:true});
   await page.locator("#local-start").click();
   await page.waitForFunction(()=>!document.body.classList.contains("entry-loading")&&!!document.querySelector("#world canvas"),{},{timeout:90000});
   await page.waitForFunction(()=>document.getElementById("coins").textContent!=="—");
   assert.equal(await page.locator("#chain-world-panel").isVisible(),false,"local chain controls must remain hidden");
   const canvas=await bounds(page,"#world canvas");
   assert.ok(canvas.width>=c.width-1&&canvas.height>=c.height-1);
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
    await page.goto(base+"/gno3d/play.html?mode=world",{waitUntil:"domcontentloaded"});
    await page.locator("#entry-connect").waitFor({state:"visible",timeout:30000});
    assert.match(page.url(),/play\.html\?mode=world/);
    assert.equal(await page.locator("#world canvas").count(),0,"wallet-free entry must not create a signed farm");
    await page.locator("#entry-recovery a").click();
    await page.locator("#connect").waitFor({state:"visible"});
    assert.equal(await page.locator("#features").isVisible(),false,"wallet-free visit must not expose signed state");
   }
   await page.goto(base+"/gno3d/village.html",{waitUntil:"domcontentloaded"});
   await page.locator("#village-scene canvas").waitFor({state:"visible",timeout:90000});
   assert.equal(await page.locator("#station-panel").isVisible(),false);
   assert.ok(!intersects(await bounds(page,".village-dock"),await bounds(page,".movement")),"village controls overlap");
   await page.locator("#station-toggle").click();
   await bounds(page,"#station-panel");
   await page.locator("#directory [data-station=market]").click();
   assert.equal(await page.locator("#station-title").textContent(),"Market");
   await page.locator("#station-close").click();
   assert.equal(await page.locator("#station-panel").isVisible(),false);
   await page.screenshot({path:out+"/"+c.name+"-village.png"});
   await page.goto(base+"/gno3d/world-play.html",{waitUntil:"domcontentloaded"});
   await page.locator(".play-world-link").waitFor({state:"visible"});
   assert.equal(await page.locator("#features").isVisible(),false,"no unsigned World controls");
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"World tools horizontal overflow");
   await page.screenshot({path:out+"/"+c.name+"-world-tools.png",fullPage:true});
   if(!c.mobile||c.name==="mobile-portrait"){
    for(const route of ["network.html","economy.html","grow.html","asset-catalog.html","world.html"]){
     const response=await page.goto(base+"/gno3d/"+route,{waitUntil:"domcontentloaded"});
     assert.ok(response?.ok(),"secondary route unavailable: "+route);
     assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"horizontal overflow on "+route);
     await page.screenshot({path:out+"/"+c.name+"-"+route.replace(".html","")+".png",fullPage:true});
    }
   }
   assert.deepEqual(errors,[],"uncaught browser errors");
   console.log(c.name+" passed");
  }catch(e){
   await page.screenshot({path:out+"/"+c.name+"-failure.png"}).catch(()=>{});
   throw e;
  }finally{await ctx.close()}
 }
}finally{await browser.close()}
