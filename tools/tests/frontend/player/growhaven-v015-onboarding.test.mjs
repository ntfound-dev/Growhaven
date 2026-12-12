import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {parseProfessionStart,parseGrowPackCatalog,parseCosmeticPortfolio,professionOptions,candidateReleaseReady,candidateWorldCall,WORLD_V015_REALM} from "../../../../app/chain/onboarding-v015.mjs";
const account="g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v";
const ready={world:"live",market:"live",marketInitialized:true};
// Generate the response from the actual checked-in contract catalogue,
// not a second manually maintained price or inventory list.
function catalogResponse(){
 const source=readFileSync(new URL("../../../../contracts/gno/modules/onboarding/grow-pack-catalog.gno",import.meta.url),"utf8");
 const rows=source.split("\n").flatMap(line=>{
  const m=/^\s*\{"([^"]+)","([^"]+)","([^"]*)","([^"]+)",(\d+),\[\]growPackItem\{(.*?)\},\[\]growPackItem\{(.*?)\}\},$/.exec(line);
  if(!m)return [];
  const [,id,category,role,title,price,nft,stock]=m;
  const items=x=>[...x.matchAll(/\{"([^"]+)",(\d+)\}/g)].map(y=>[y[1],Number(y[2])]);
  const n=items(nft),c=items(stock);
  return [[id,category,role,title,price,n.reduce((a,x)=>a+x[1],0),n.map(x=>x.join(",")).join(";"),c.map(x=>x.join(",")).join(";")].join("|")];
 });
 return ["v1|AVAILABLE",...rows].join("\n");
}
test("V015 reads exact 15-pack catalogue and permanent-role onboarding",()=>{
 const catalog=parseGrowPackCatalog(catalogResponse());
 assert.equal(catalog.packs.length,15);
 assert.equal(catalog.packs.filter(p=>p.category==="cosmetic").length,3);
 for(const role of ["Farmer","Rancher","Chef","Craftsman"]){
  const available=professionOptions(parseProfessionStart("v1|AVAILABLE||false"),catalog,role);
  assert.equal(available.free.available,true);
  assert.equal(available.upgrades.length,3);
  assert.ok(available.upgrades.every(p=>!p.available));
  const claimed=professionOptions(parseProfessionStart("v1|CLAIMED|"+role+"|true"),catalog,role);
  assert.equal(claimed.free.claimed,true);
  assert.ok(claimed.upgrades.every(p=>p.available));
  const other=role==="Farmer"?"Chef":"Farmer";
  const locked=professionOptions(parseProfessionStart("v1|CLAIMED|"+role+"|true"),catalog,other);
  assert.equal(locked.locked,true);
  assert.ok(locked.upgrades.every(p=>!p.available));
 }
 assert.throws(()=>parseProfessionStart("v1|CLAIMED|Farmer|false"));
 assert.throws(()=>parseGrowPackCatalog(catalogResponse().replace("founder|","adventurer|")));
 assert.throws(()=>parseGrowPackCatalog(catalogResponse().replace("villageShirt,1","villageShirt,2")));
});
test("V015 rejects malformed wardrobe, unready signing and forbidden role actions",()=>{
 assert.equal(parseCosmeticPortfolio("v1|1,strawHat,head,true").items[0].equipped,true);
 assert.throws(()=>parseCosmeticPortfolio("v1|1,strawHat,head,true|2,founderHat,head,true"));
 assert.throws(()=>parseCosmeticPortfolio("v1|1,strawHat,unknown,true"));
 assert.equal(candidateReleaseReady({...ready,world:"inert"}),false);
 assert.equal(candidateReleaseReady({...ready,marketInitialized:false}),false);
 assert.throws(()=>candidateWorldCall({account,action:"StartProfession",args:["Farmer"],readiness:{...ready,market:"absent"}}));
 const call=candidateWorldCall({account,action:"StartProfession",args:["Farmer"],readiness:ready});
 assert.equal(call.messages[0].value.pkg_path,WORLD_V015_REALM);
 assert.deepEqual(call.messages[0].value.args,["Farmer"]);
 for(const action of ["ChangeProfession","OpenSecondBusiness","CloseSecondBusiness","BuyGrowPack"])assert.throws(()=>candidateWorldCall({account,action,readiness:ready}));
 assert.throws(()=>candidateWorldCall({account,action:"CosmeticUnequip",args:[6],readiness:ready}));
});

import {reviewPack,verifyPackReceipt,PACK_TREASURY} from "../../../../app/chain/pack-checkout-v015.mjs";
test("V015 pack checkout requires exact quote, treasury, allowance and committed receipt",()=>{
 const catalog=catalogResponse(),id="farmer-basic";
 const row=catalog.split("\n").find(x=>x.startsWith(id+"|"));
 const args={catalog,id,terms:"v1|AVAILABLE|"+row,owner:account,treasury:PACK_TREASURY,preview:"eligible",receipt:"missing",balance:15000000n,allowance:0n,readiness:ready};
 assert.equal(reviewPack(args).status,"review-approval");
 assert.equal(reviewPack({...args,allowance:15000000n}).status,"review-payment");
 assert.equal(reviewPack({...args,allowance:15000001n}).status,"revoke-existing-allowance");
 assert.equal(reviewPack({...args,balance:14999999n}).status,"insufficient-balance");
 for(const change of [{terms:args.terms.replace("15000000","1")},{treasury:account},{preview:"warehouse full"},{receipt:"v1|farmer-basic|15000000"},{readiness:{...ready,world:"inert"}}])assert.throws(()=>reviewPack({...args,...change}));
 const settled={id,amount:15000000n,receipt:"v1|farmer-basic|15000000",allowance:0n,transactionConfirmed:true};
 assert.equal(verifyPackReceipt(settled),true);
 assert.throws(()=>verifyPackReceipt({...settled,transactionConfirmed:false}));
 assert.throws(()=>verifyPackReceipt({...settled,allowance:1n}));
});

import {createCandidateReader,decodeCandidateString,parseCandidateMetadata} from "../../../../app/chain/reader-v015.mjs";
import {createCandidatePackWallet} from "../../../../app/chain/pack-wallet-v015.mjs";
import {GROW_REALM,GNO_CHAIN_ID,isWorldRealm} from "../../../../app/chain/gno-rpc.mjs";
test("V015 typed reads and metadata do not enable production realm",()=>{
 assert.equal(decodeCandidateString('("v1|AVAILABLE\\nrow" string)'),"v1|AVAILABLE\nrow");
 assert.equal(isWorldRealm(WORLD_V015_REALM),false);
 const meta={name:"Straw hat",image:"data:image/svg+xml;base64,PHN2Zy8+",properties:{collection:"GH_COS",kind:"strawHat",slot:"head",transferable:true}};
 const typed=x=>"("+JSON.stringify(x)+" string)";
 assert.equal(parseCandidateMetadata(typed(JSON.stringify(meta)),"GH_COS",1).name,"Straw hat");
 assert.throws(()=>parseCandidateMetadata(typed(JSON.stringify({...meta,image:"https://example.com/hat.svg"})),"GH_COS",1));
 assert.throws(()=>parseCandidateMetadata(typed(JSON.stringify(meta)),"GH_CHAR",1));
});
test("V015 manual pack wallet refuses inactive release and requires separate confirmed exact approval",async()=>{
 const actor="g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec",id="farmer-basic",catalog=catalogResponse();
 const terms="v1|AVAILABLE|"+catalog.split("\n").find(x=>x.startsWith(id+"|"));
 const typed=x=>"("+JSON.stringify(x)+" string)";
 let allowance=0n,receipt="missing",live=false,connected=0;const calls=[];
 const hash="AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
 const rpc={status:async()=>({chainId:GNO_CHAIN_ID}),transaction:async()=>({hash,status:"confirmed",height:1}),queryRealm:async(realm,fn,arg)=>{
  if(realm===GROW_REALM){
   if(fn==="BalanceOf")return "(60000000 int64)";
   if(fn==="Allowance"){assert.deepEqual(arg,[account,actor]);return "("+allowance+" int64)";}
  }else if(realm===WORLD_V015_REALM){
   if(fn==="GrowPackCatalog")return typed(catalog);
   if(fn==="GrowPackTerms")return typed(terms);
   if(fn==="GrowPackTreasury")return "("+PACK_TREASURY+" address)";
   if(fn==="GrowPackPreview")return typed("eligible");
   if(fn==="GrowPackReceipt")return typed(receipt);
  }
  throw Error("Unexpected query "+fn);
 }};
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
 const wallet={connect:async()=>{connected++;return account;},account:async()=>account,supportsBeforeRequest:true,submit:async(owner,realm,command,{beforeRequest})=>{beforeRequest();calls.push({owner,realm,command});return hash;}};
 const api=createCandidatePackWallet({rpc,verifiedWorldActor:actor,readiness:async()=>live?ready:{...ready,world:"inert"},storage,wallet});
 await assert.rejects(api.connect(),/Verified/);assert.equal(connected,0);
 live=true;await api.connect();
 await assert.rejects(api.purchase(id,true,15000000n),/allowance/);
 await assert.rejects(api.approve(id,false,15000000n),/approval/);
 await assert.rejects(api.approve(id,true,14999999n),/price changed/);
 await api.approve(id,true,15000000n);
 assert.equal(calls[0].realm,GROW_REALM);assert.deepEqual(calls[0].command,{action:"Approve",args:[actor,"15000000"]});
 await assert.rejects(api.purchase(id,true,15000000n),/approval/);
 await api.receipt();allowance=15000000n;
 await api.purchase(id,true,15000000n);
 assert.equal(calls[1].realm,WORLD_V015_REALM);assert.deepEqual(calls[1].command,{action:"BuyGrowPack",args:[id,"1","15000000"]});
 const result=await api.receipt();
 await assert.rejects(api.verifyDelivery(id,15000000n,result),/not verified/);
 allowance=0n;receipt="v1|"+id+"|15000000";
 assert.equal(await api.verifyDelivery(id,15000000n,result),true);
});

import {outfitFromPortfolio,attachCosmeticRig} from "../../../../app/player/cosmetic-rig-v015.mjs";
import * as THREE from "three";
test("V015 all cosmetic classes map to their actual SC slots",()=>{
 const catalog=parseGrowPackCatalog(catalogResponse());
 const slots={founderHair:"hair",strawHat:"head",adventurerHat:"head",founderHat:"head",villageShirt:"top",adventurerJacket:"top",founderJacket:"top",villageBottom:"bottom",adventurerTrousers:"bottom",founderBottom:"bottom",adventurerBoots:"feet",founderBoots:"feet",adventurerBackpack:"accessory",adventurerGlasses:"accessory",founderBackpack:"accessory",founderGlasses:"accessory",founderBadge:"accessory",founderCape:"accessory"};
 const kinds=catalog.packs.filter(x=>x.category==="cosmetic").flatMap(x=>x.nfts.map(y=>y.kind));
 assert.equal(new Set(kinds).size,18);
 for(const kind of kinds){
  const slot=slots[kind];const item={kind,slot,equipped:true};
  assert.equal(outfitFromPortfolio({created:true,items:[item]})[slot].kind,kind);
  assert.deepEqual(outfitFromPortfolio({created:true,items:[{...item,equipped:false}]}),{});
 }
 assert.throws(()=>outfitFromPortfolio({created:true,items:[{kind:"founderCape",slot:"top",equipped:true}]}));
});
test("V015 cosmetic rig preserves NPC materials, motion and resets default outfit",()=>{
 const body=new THREE.Group(),shared=new THREE.MeshStandardMaterial({color:0x123456});
 const shirt=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),shared),npc=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),shared);
 body.add(shirt);body.rotation.y=.5;shirt.position.y=1;
 const mesh=(g,geo,color,x,y,z)=>{const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color}));m.position.set(x,y,z);g.add(m);return m;};
 const box=(g,x,y,z,w,h,d,c)=>mesh(g,new THREE.BoxGeometry(w,h,d),c,x,y,z);
 const rig=attachCosmeticRig(THREE,{body,parts:{top:[shirt]},mesh,box});
 rig.apply({created:true,items:[{kind:"founderJacket",slot:"top",equipped:true},{kind:"founderCape",slot:"accessory",equipped:true}]});
 assert.equal(shirt.material.color.getHex(),0x527b79);
 assert.equal(npc.material.color.getHex(),0x123456);
 assert.equal(body.rotation.y,.5);assert.equal(shirt.position.y,1);
 assert.equal(body.children[1].children.length,1);
 rig.apply({created:true,items:[]});
 assert.equal(shirt.material.color.getHex(),0x123456);
 assert.equal(body.children[1].children.length,0);
 rig.destroy();assert.equal(body.children.length,1);
});

import {bindSceneCosmetics} from "../../../../app/player/scene-cosmetics-v015.mjs";
test("V015 scene binding ignores legacy realms and stale reads after account changes",async()=>{
 const body=new THREE.Group(),material=new THREE.MeshStandardMaterial({color:0x123456});
 const shirt=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),material);body.add(shirt);
 const pending=[];const rpc={queryRealm:(realm,fn,owner)=>new Promise(resolve=>pending.push({realm,fn,owner,resolve}))};
 const rig=bindSceneCosmetics(THREE,{body,parts:{top:[shirt]}},{rpc});
 const old={chainId:GNO_CHAIN_ID,realm:"gno.land/r/test/world",account};
 const scope={...old,realm:WORLD_V015_REALM};
 rig.sync(old,1,true);assert.equal(pending.length,0);
 rig.sync(scope,1,false);assert.equal(pending.length,0);
 rig.sync(scope,1,true);rig.sync(scope,1,true);assert.equal(pending.length,1);
 const next={...scope,account:PACK_TREASURY};rig.sync(next,2,true);assert.equal(pending.length,2);
 pending[0].resolve('("v1|1,founderJacket,top,true" string)');
 await new Promise(resolve=>setImmediate(resolve));assert.equal(shirt.material,material);
 pending[1].resolve('("v1|2,villageShirt,top,true" string)');
 await new Promise(resolve=>setImmediate(resolve));assert.equal(shirt.material.color.getHex(),0x83a66b);
 rig.sync(old,3,true);assert.equal(shirt.material,material);assert.equal(body.children.length,1);
 rig.destroy();
});

import {previewCatalog} from "../../../../app/chain/catalog-preview-v015.mjs";
test("V015 preview catalogue matches actual SC exactly and never enables checkout",()=>{
 assert.equal(previewCatalog,catalogResponse().replace("v1|AVAILABLE","v1|COMING_SOON"));
 const preview=parseGrowPackCatalog(previewCatalog);
 const options=professionOptions(parseProfessionStart("v1|CLAIMED|Farmer|true"),preview,"Farmer");
 assert.ok(options.upgrades.every(p=>!p.available));
});

test("V015 surfaces use existing game pages, not a standalone HTML preview",()=>{
 const source=p=>readFileSync(new URL("../../../../"+p,import.meta.url),"utf8");
 assert.throws(()=>source("app/v015-preview.html"),/ENOENT/);
 assert.match(source("app/index.html"),/id="v015-account" hidden/);
 for(const page of ["play","village"])assert.match(source("app/"+page+".html"),/id="game-wardrobe-v015"[^>]*hidden/);
 assert.match(source("app/pages/onboarding-v012.mjs"),/mountCandidateOnboarding\(el\("v015-account"\),\{onStart:role=>submit\("StartProfession",\[role\]\),onClaim:\(\)=>submit\("ClaimProfessionStarter"\)\}\)/);
 assert.match(source("app/player/world-profile-panel.mjs"),/mountGameWardrobe\(el\("game-wardrobe-v015"\)\)/);
 assert.match(source("app/village/village-hud.mjs"),/mountGameWardrobe\(el\("game-wardrobe-v015"\)\)/);
});

test("V015 missing readiness never enables an action",()=>{
 for(const proof of [undefined,null,{},false])assert.equal(candidateReleaseReady(proof),false);
});

import {gameplayV015Allowed,gameplayV015Call} from "../../../../app/chain/gameplay-v015.mjs";
test("V015 permanent professions keep production separate but share care and commerce",()=>{
 const cases=[
  ["Farmer",{action:"PlantLandCrop",args:[0,"wheat"]}],
  ["Rancher",{action:"FeedLivestock",args:[1,"corn"]}],
  ["Chef",{action:"StartRecipe",args:[0,"breakfast"]}],
  ["Craftsman",{action:"StartCraft",args:[0,"fence"]}]
 ];
 for(const [role,own] of cases){
  const profession={state:"CLAIMED",claimed:true,role};
  const call=command=>gameplayV015Call({account,profession,command,readiness:ready});
  assert.equal(call(own).messages[0].value.pkg_path,WORLD_V015_REALM);
  assert.equal(call({action:"Recover",args:["water"]}).messages[0].value.func,"Recover");
  assert.equal(call({action:"EatFood",args:["bread"]}).messages[0].value.func,"EatFood");
  assert.equal(call({action:"BuySupply",args:["cornSeed",1]}).messages[0].value.pkg_path,WORLD_V015_REALM);
  for(const [other,command] of cases)if(other!==role)assert.throws(()=>call(command),/permanent profession/);
  for(const action of ["ChangeProfession","OpenSecondBusiness","ChangeSecondBusiness","CloseSecondBusiness","SelectProfession","BuyGrowPack","CosmeticEquip"])assert.equal(gameplayV015Allowed(profession,{action,args:[]}),false);
  assert.equal(gameplayV015Allowed({...profession,state:"SELECTED",claimed:false},own),false);
  assert.throws(()=>gameplayV015Call({account,profession,command:own,readiness:{...ready,world:"inert"}}),/Verified/);
 }
});

import {createWorldReader} from "../../../../app/chain/world-reader.mjs";
import {createRpc,isMarketRealm} from "../../../../app/chain/gno-rpc.mjs";
import {MARKET_V015_REALM} from "../../../../app/chain/onboarding-v015.mjs";
test("V015 inherited read methods target only the exact new realm",async()=>{
 const calls=[];
 const rpc=createRpc(async url=>{
  const u=new URL(url);
  const raw=u.searchParams.get("data");
  assert.equal(u.pathname,"/abci_query");
  const expression=Buffer.from(raw.slice(2),"hex").toString("utf8");
  calls.push(expression);
  return {ok:true,json:async()=>({result:{response:{ResponseBase:{Error:null,Data:Buffer.from('(0 int)').toString("base64")}}}})};
 });
 await rpc.queryRealm(WORLD_V015_REALM,"BusinessState",account);
 await rpc.queryRealm(MARKET_V015_REALM,"ListingCount");
 assert.deepEqual(calls,[WORLD_V015_REALM+'.BusinessState("'+account+'")',MARKET_V015_REALM+".ListingCount()"]);
 assert.equal(isWorldRealm(WORLD_V015_REALM),false);
 assert.equal(isMarketRealm(MARKET_V015_REALM),false);
 await assert.rejects(rpc.queryRealm(WORLD_V015_REALM,"StartProfession","Farmer"),/Unsupported realm read/);
 const reads=[];
 const reader=createWorldReader({status:async()=>({height:10}),queryRealm:async(realm,method,arg)=>{reads.push({realm,method,arg});return '("unclaimed" string)';}},WORLD_V015_REALM);
 const profile=await reader.landProfile(account);
 assert.equal(profile.inventory.claimed,false);
 assert.deepEqual(reads,[{realm:WORLD_V015_REALM,method:"Inventory",arg:account}]);
});

import {createV015WorldAdapter} from "../../../../app/chain/world-adapter-v015.mjs";
test("V015 controller reuses one transport and rejects writes from other realms",async()=>{
 const scope={chainId:GNO_CHAIN_ID,realm:WORLD_V015_REALM,account},calls=[];
 const transport={scope:()=>scope,connect:async()=>scope,resume:async()=>scope,pending:()=>null,gameplay:async(command,confirmed)=>{calls.push({command,confirmed});return "pending";}};
 const adapter=createV015WorldAdapter({transport,rpc:{}});
 const command={action:"PlantLandCrop",args:[0,"wheat"]};
 assert.equal(await adapter.resume(),scope);
 assert.equal(adapter.sessionStatus().available,false);
 assert.equal(adapter.isDelegated(command),false);
 assert.throws(()=>adapter.submit({...scope,realm:"gno.land/r/test/world"},command),/scope changed/);
 assert.equal(await adapter.submit(scope,command),"pending");
 assert.deepEqual(calls,[{command,confirmed:true}]);
 await assert.rejects(adapter.receipt(scope,"00".repeat(32)),/Unknown V015 transaction/);
});

import {marketCommand as marketV015Command,marketCall as marketV015Call,marketPayment as marketV015Payment,validateMarketQuote as validateV015MarketQuote} from "../../../../app/chain/market-v01-contract.mjs";
import {preflightGrowV013 as preflightV015Market} from "../../../../app/chain/grow-market-preflight-v013.mjs";
import {createMarketV015Adapter} from "../../../../app/chain/market-v01-adapter.mjs";
test("V015 cosmetic market validates exact collection, ownership snapshot and realm",async()=>{
 const listing={action:"ListNFT",args:["GH_COS",1,"5000000",3600]};
 assert.throws(()=>marketV015Command(listing));
 assert.equal(marketV015Call(account,MARKET_V015_REALM,listing).messages[0].value.pkg_path,MARKET_V015_REALM);
 assert.throws(()=>marketV015Command({...listing,args:["GH_CHAR",1,"5000000",3600]},MARKET_V015_REALM));
 const seller=PACK_TREASURY,command={action:"BuyNFT",args:[1,seller,"GH_COS",1,"strawHat,0","5000000","2000000000"]};
 assert.equal(marketV015Payment(command,MARKET_V015_REALM),5000000n);
 const raw='("v1|1|OPEN|'+seller+'|GH_COS|1|strawHat,0|5000000|2000000000" string)';
 assert.equal(validateV015MarketQuote(command,raw,100,MARKET_V015_REALM).action,"BuyNFT");
 const calls=[];
 const rpc={queryRealm:async(realm,method,args)=>{calls.push({realm,method,args});return '("strawHat,0" string)';}};
 await preflightV015Market(rpc,account,command,WORLD_V015_REALM);
 assert.deepEqual(calls,[{realm:WORLD_V015_REALM,method:"GrowNFTQuote",args:[seller,"GH_COS",1]}]);
 await assert.rejects(preflightV015Market({queryRealm:async()=> '("founderBadge,0" string)'},account,listing,WORLD_V015_REALM),/Non-transferable/);
 await assert.rejects(preflightV015Market({queryRealm:async()=> '("strawHat,1" string)'},account,command,WORLD_V015_REALM),/changed/);
});
test("V015 market cannot connect before verified readiness",async()=>{
 let connected=false;
 const adapter=createMarketV015Adapter({enabled:true,verifiedActor:PACK_TREASURY,storage:{},wallet:{connect:async()=>{connected=true;return account;}},readiness:async()=>null});
 await assert.rejects(adapter.connect(),/Verified V015/);
 assert.equal(connected,false);
});

import {v015SessionActionAllowed} from "../../../../app/chain/gameplay-session.mjs";
test("V015 delegated production excludes paid, ownership and permanent role operations",()=>{
 const cases=[["Farmer","PlantLandCrop",[0,"wheat"]],["Rancher","FeedLivestock",[1,"corn"]],["Chef","StartRecipe",[0,"breakfast"]],["Craftsman","StartCraft",[0,"fence"]]];
 for(const [role,action,args] of cases){
  const profile={role,state:"CLAIMED",claimed:true};
  assert.equal(v015SessionActionAllowed(profile,{action,args}),true);
  for(const [other,act,a] of cases)if(other!==role)assert.equal(v015SessionActionAllowed(profile,{action:act,args:a}),false);
  for(const act of ["BuyGrowPack","Approve","BuyNFT","ListNFT","CosmeticEquip","CosmeticTransfer","StartProfession","ClaimProfessionStarter","BuySupply","SellProduce","CreateOrder","CreateBarter","OpenSecondBusiness","ChangeProfession"])assert.equal(v015SessionActionAllowed(profile,{action:act,args:[]}),false);
  assert.equal(v015SessionActionAllowed({...profile,claimed:false},{action,args}),false);
 }
});

import {parseMarketPageV012 as parseV015MarketPage} from "../../../../app/chain/market-v012-reader.mjs";
import {exchangeReview as reviewV015Exchange} from "../../../../app/market/grow-exchange-review.mjs";
test("V015 existing exchange parses and reviews cosmetic NFTs without changing legacy scope",()=>{
 const raw=JSON.stringify("v1|0\nv1|1|OPEN|"+account+"|GH_COS|3|strawHat,0|5000000|2000000000");
 const typed="("+raw+" string)";
 assert.throws(()=>parseV015MarketPage(typed,"nft"));
 const page=parseV015MarketPage(typed,"nft",MARKET_V015_REALM);
 assert.equal(page.rows.length,1);
 const review=reviewV015Exchange(page.rows[0].command,MARKET_V015_REALM);
 assert.ok(review.rows.some(([k,v])=>k==="Collection"&&v==="Cosmetic"));
 assert.ok(review.rows.some(([k,v])=>k==="Total payment"&&v==="5.0 GROW"));
});

import {characterV012Call,createCharacterV015Adapter} from "../../../../app/chain/character-v012.mjs";
test("V015 character creation and direct profession selection use the existing identity transport",async()=>{
 for(const command of [{action:"CreateCharacter",args:["NewFarmer","male",1]},{action:"CreateCharacterWithReferral",args:["NewFarmer","male",1,"GH-1"]},{action:"StartProfession",args:["Farmer"]}]){
  assert.equal(characterV012Call(account,WORLD_V015_REALM,command).messages[0].value.pkg_path,WORLD_V015_REALM);
 }
 for(const action of ["Claim","SelectProfession","ChangeProfession","OpenSecondBusiness"])assert.throws(()=>characterV012Call(account,WORLD_V015_REALM,{action,args:[]}));
 let connected=false;
 const api=createCharacterV015Adapter({wallet:{connect:async()=>{connected=true;return account;}},storage:{},readiness:async()=>null});
 await assert.rejects(api.connect(),/Verified V015/);
 assert.equal(connected,false);
});

import {releaseVersion,professionEntryV015,verifiedV015Release,referralRegistrationReady} from "../../../../app/chain/release-route.mjs";
test("V015 direct profession navigation is locked until release proof",()=>{
 assert.equal(verifiedV015Release,null);
 assert.equal(releaseVersion("v015"),"v013");
 const paths={Farmer:"./play.html?mode=world-v015&workspace=starter",Rancher:"./play.html?mode=world-v015&workspace=rancher",Chef:"./village.html?realm=v015&estate=chef",Craftsman:"./village.html?realm=v015&estate=craftsman"};
 for(const [role,path] of Object.entries(paths)){
  const profile={role,state:"CLAIMED",claimed:true};
  assert.equal(professionEntryV015(profile,ready),path);
  assert.equal(professionEntryV015(profile,null),null);
  assert.equal(professionEntryV015({...profile,claimed:false},ready),null);
 }
});

import {estateAccessV015,readEstateVisitV015} from "../../../../app/chain/estate-visit-v015.mjs";
test("V015 estate visitors retain their own profession and have no host production rights",async()=>{
 const owner=PACK_TREASURY,profession={state:"CLAIMED",role:"Farmer",claimed:true};
 assert.equal(estateAccessV015({account,owner:account,profession,role:"Farmer"}),"owner");
 assert.equal(estateAccessV015({account,owner:account,profession,role:"Chef"}),"closed");
 assert.equal(estateAccessV015({account,owner,profession,role:"Chef",allowVisits:true}),"visitor");
 assert.equal(estateAccessV015({account,owner,profession,role:"Chef",allowVisits:false}),"closed");
 assert.equal(gameplayV015Allowed(profession,{action:"StartRecipe",args:[0,"breakfast"]}),false);
 const reads=[];
 let open=true;
 const rpc={status:async()=>({chainId:GNO_CHAIN_ID,height:12}),queryRealm:async(realm,method,arg)=>{
  reads.push({realm,method,arg});
  if(method==="CanVisit")return open?"(true bool)":"(false bool)";
  if(method==="CharacterProfile")return '("v1|1|'+owner+'|HostChef|male|1|100|2592100" string)';
  if(method==="ProfessionStartState")return '("v1|CLAIMED|Chef|true" string)';
  throw Error("Unexpected visit query");
 }};
 const view=await readEstateVisitV015({account,owner,rpc});
 assert.equal(view.role,"Chef");
 assert.equal(view.visitor,account);
 assert.equal(view.owner,owner);
 assert.equal(view.canProduce,false);
 assert.equal(view.access,"visitor");
 assert.ok(reads.every(x=>x.realm===WORLD_V015_REALM&&x.arg===owner));
 open=false;
 await assert.rejects(readEstateVisitV015({account,owner,rpc}),/closed to visitors/);
});

import {readEstateSceneV015} from "../../../../app/chain/estate-visit-v015.mjs";
test("V015 estate scene uses host visual state only and rechecks visit permission",async()=>{
 const owner=PACK_TREASURY,reads=[];let permissionReads=0,closeAfter=Infinity;
 const rpc={status:async()=>({chainId:GNO_CHAIN_ID,height:12}),queryRealm:async(realm,method,arg)=>{
  reads.push({realm,method,arg});
  if(method==="CanVisit")return ++permissionReads<closeAfter?"(true bool)":"(false bool)";
  if(method==="CharacterProfile")return '("v1|1|'+owner+'|HostFarm|male|1|100|2592100" string)';
  if(method==="ProfessionStartState")return '("v1|CLAIMED|Farmer|true" string)';
  if(method==="LandCropState")return '("v1|2|wheat,100,true,false|,0,false,false" string)';
  throw Error("Unexpected visit query "+method);
 }};
 const view=await readEstateSceneV015({account,owner,rpc});
 assert.equal(view.visitor,account);assert.equal(view.owner,owner);
 assert.equal(view.canProduce,false);assert.equal(view.visual.plots.length,2);
 assert.equal(view.visual.plots[0].item,"wheat");assert.equal(view.visual.plots[1].ready,0);
 assert.ok(!("inventory" in view)&&!("scope" in view)&&!("wallet" in view));
 assert.ok(reads.every(x=>x.realm===WORLD_V015_REALM&&x.arg===owner));
 assert.equal(permissionReads,3);
 permissionReads=0;closeAfter=3;
 await assert.rejects(readEstateSceneV015({account,owner,rpc}),/closed to visitors/);
});

test("Referral signup is optional and requires explicit audited release support",()=>{
 const ready={world:"live",market:"live",marketInitialized:true,referralRegistration:true};
 assert.equal(referralRegistrationReady("v013",ready),false);
 assert.equal(referralRegistrationReady("v015"),false);
 assert.equal(referralRegistrationReady("v015",{...ready,referralRegistration:false}),false);
 assert.equal(referralRegistrationReady("v015",{...ready,marketInitialized:false}),false);
 assert.equal(referralRegistrationReady("v015",ready),true);
});
