import {readThreeModule} from "./three-module.mjs";
import assert from "node:assert/strict";
import {mkdir} from "node:fs/promises";
import {chromium} from "playwright";
const base=process.env.GROWHAVEN_TEST_URL||"http://127.0.0.1:4173";
const three=await readThreeModule();
await mkdir("browser-evidence",{recursive:true});
const browser=await chromium.launch({headless:true,args:["--enable-unsafe-swiftshader","--use-angle=swiftshader"]});
try{
 for(const viewport of [{width:390,height:844},{width:1366,height:768}]){
 const ctx=await browser.newContext({viewport,isMobile:viewport.width===390,hasTouch:viewport.width===390});
 const errors=[],network=[];
 await ctx.route("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js",r=>r.fulfill({body:three,contentType:"text/javascript",headers:{"access-control-allow-origin":"*"}}));
 await ctx.route("https://rpc.onyx.testnets.gno.land/**",r=>{network.push(r.request().url());return r.abort();});
 await ctx.route(base+"/app/panel-fixture.html",r=>r.fulfill({contentType:"text/html",body:`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="./styles/village.css"><link rel="stylesheet" href="./styles/player-ui.css"><link rel="stylesheet" href="./styles/home-warehouse-ui.css"><link rel="stylesheet" href="./styles/ranch-care-ui.css"><link rel="stylesheet" href="./styles/village-market.css"><link rel="stylesheet" href="./styles/quest-board-ui.css"><link rel="stylesheet" href="./styles/quest-trade-ui.css"><link rel="stylesheet" href="./styles/game-ui.css"><script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js"}}</script></head><body style="margin:0;background:#dce0c9"><main id="fixture" style="position:fixed;inset:8px;max-width:680px;margin:auto;overflow:auto;background:#f5e7c9;padding:12px;box-sizing:border-box;border-radius:12px"><div id="panel"></div></main></body></html>`}));
 const page=await ctx.newPage();page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());
 await page.goto(base+"/app/panel-fixture.html");
 await page.evaluate(async()=>{
  const [{mountTradeBoard},{renderWarehouse},{mountRanchProduction,mountLivestockFeed},{mountCoinServices},{WORLD_V013_REALM},{nftMarketKinds,nftMarketVisual}]=await Promise.all([import("./village/trade-board.mjs"),import("./ui/warehouse-ui.mjs"),import("./professions/rancher/ranch-production-ui.mjs"),import("./market/coin-services-v013-ui.mjs"),import("./chain/gno-rpc.mjs"),import("./market/nft-market-art-v013.mjs")]);
  const owner="g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec",other="g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v",realm=WORLD_V013_REALM;
  const root=document.querySelector("#panel"),inv={claimed:true,role:"Rancher",coins:50,locked:0,seeds:0,cornSeeds:0,wheat:2,corn:3,eggs:0,milk:0,fertilizer:0,honey:3,hay:2,grass:6,henManure:2,pancake:1},business={capacity:48,used:19,stock:{honey:3,hay:2,grass:6,henManure:2,pancake:1,parts:1},warehouse:{capacity:48,available:19,incoming:0,escrow:0},extraStockComplete:true,rules:{warehouseCost:20,maxWarehouse:240}};
  const data={realm,business,orders:[],barters:{rows:[]}},commands=[];globalThis.fixtureCommands=commands;
  const submit=c=>commands.push(c),clear=()=>{root.className="";root.replaceChildren();};
  globalThis.fixtureMount=mode=>{
   clear();
   if(mode==="orders"||mode==="barter"){root.className="market-board";const ui={compose:false,filter:"active",draft:null,pick:null},redraw=()=>{root.replaceChildren();mountTradeBoard({doc:document,container:root,kind:mode,data,inv,account:owner,locked:false,ui,redraw,submit,latest:()=>{},older:()=>{}});};redraw();}
   if(mode==="warehouse"){renderWarehouse(root,{realm,inventory:inv,business},{submit,equipment:{role:"Rancher",tools:[{kind:"milkBucket",id:7,max:50,uses:40,listed:false,equipped:false}]}});}
   if(mode==="ranch"){mountRanchProduction({root,production:{feed:{kind:"",amount:0,ready:0,stock:{hay:2,poultryFeed:0,cattleFeed:0}},compost:{pendingHen:2,pendingCow:0,hen:2,cow:1,ready:0,amount:0,fertilizer:0}},inventory:inv,free:29,now:100,submit});mountLivestockFeed({parent:root,kind:"cow",id:9,stock:inv,disabled:false,submit});}
   if(mode==="cafe"){const raw=s=>"("+JSON.stringify(s)+" string)",rpc={queryRealm:async(r,m,arg)=>{if(r!==realm)throw Error("Wrong fixture realm");if(m==="UsernameOwner")return '("'+other+'" address)';if(arg!==other)throw Error("Wrong provider");return {CharacterProfile:raw("v1|2|"+other+"|GreenFarm|male|1|100|2592100"),Inventory:raw("v2|Chef|20,0,0,0,0,0,0,0,0"),StarterPackState:raw("v1|CLAIMED|Chef"),CafeState:raw("v1|true|5|100|2|0|0|100"),CafeMenu:raw("v1|pancake,5,2,10"),CafeQueue:raw("v1|2|0|100")}[m];}};mountCoinServices({doc:document,container:root,scope:{realm,account:owner},inv,business,locked:false,submit,canSubmit:()=>true,rpc});}
   if(mode==="nft"){for(const [collection,kinds] of Object.entries(nftMarketKinds)){const section=document.createElement("section"),title=document.createElement("h3");title.textContent=collection;section.append(title);for(const kind of kinds){const img=document.createElement("img");img.src=nftMarketVisual(collection,kind);img.alt=kind;img.width=64;img.height=64;section.append(img);}root.append(section);}}
  };
 });
 const mount=mode=>page.evaluate(mode=>globalThis.fixtureMount(mode),mode);
 const check=async(action,args)=>assert.deepEqual(await page.evaluate(()=>globalThis.fixtureCommands.at(-1)),{action,args});
 const capture=async name=>{await page.locator("#fixture").evaluate(el=>el.scrollTop=0);await page.locator("#panel img").evaluateAll(async imgs=>{await Promise.all(imgs.map(img=>img.decode()));});const size=await page.locator("#fixture").evaluate(el=>({scroll:el.scrollWidth,client:el.clientWidth}));assert.ok(size.scroll<=size.client+1,name+" "+JSON.stringify(size));await page.screenshot({path:"browser-evidence/v013-"+name+"-"+viewport.width+".png"});};
 await mount("orders");await page.getByRole("button",{name:"Post request",exact:true}).click();await page.locator('[data-pick-trade="item"]').click();await capture("request-picker");await page.locator('[data-trade-item="hay"]').click();await page.locator('[data-trade-post="orders"]').click();await check("CreateOrder",["hay",1,5,3600]);
 await page.getByRole("button",{name:"Workshop order",exact:true}).click();await page.locator('[data-pick-trade="item"]').click();await page.locator('[data-trade-item="henTrough"]').click();await page.locator('[data-trade-post="orders"]').click();await check("CreateWorkshopOrder",["henTrough",1,5,3600]);
 await mount("barter");await page.getByRole("button",{name:"Create barter",exact:true}).click();await page.locator('[data-pick-trade="give"]').click();await page.locator('[data-trade-item="honey"]').click();await page.locator('[data-pick-trade="want"]').click();await page.locator('[data-trade-item="pancake"]').click();await capture("barter");await page.locator('[data-trade-post="barter"]').click();await check("CreateBarter",["honey","pancake",1,1,3600]);
 await mount("warehouse");await capture("warehouse");await page.getByRole("button",{name:"Equip",exact:true}).click();await check("EquipProfessionalTool",[7]);await page.locator('[data-stock-item="hay"]').click();await page.getByText("Discard stock (permanent)",{exact:true}).click();await page.getByRole("button",{name:"Discard 1",exact:true}).click();await check("DiscardStock",["hay",1]);
 await mount("ranch");await capture("ranch");await page.getByLabel("Hay batches",{exact:true}).selectOption("2");await page.getByRole("button",{name:"Process feed",exact:true}).first().click();await check("StartRanchFeed",["hay",2]);await page.getByLabel("Hen manure amount").selectOption("2");await page.getByLabel("Cow manure amount").selectOption("1");await page.getByRole("button",{name:"Start compost",exact:true}).click();await check("StartCompost",[2,1]);await page.getByLabel("Feed for animal 9").selectOption("hay");await page.getByRole("button",{name:"Feed animal",exact:true}).click();await check("FeedLivestock",[9,"hay"]);
 await mount("cafe");await page.getByLabel("Chef username or wallet").fill("GreenFarm");await page.getByRole("button",{name:"Load menu",exact:true}).click();await page.getByText("GreenFarm · Player #2",{exact:true}).waitFor();await capture("cafe");await page.getByRole("button",{name:"Buy to bag",exact:true}).click();await check("BuyCafeMeal",["g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v","pancake",5]);
 await mount("nft");await capture("nft");assert.deepEqual(errors,[]);assert.deepEqual(network,[]);console.log("PASS V013 component browser fixtures",viewport.width,"exact action payloads, images, layout and no blockchain requests");await ctx.close();
 }
}finally{await browser.close();}
