import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {parseProfessionStart,parseGrowPackCatalog,parseCosmeticPortfolio,professionOptions,candidateReleaseReady,candidateWorldCall,WORLD_V015_REALM} from "../gno3d/chain/onboarding-v015.mjs";
const account="g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v";
const ready={world:"live",market:"live",marketInitialized:true};
// Generate the response from the actual checked-in contract catalogue,
// not a second manually maintained price or inventory list.
function catalogResponse(){
 const source=readFileSync(new URL("../contracts/v014/grow-pack-catalog.gno",import.meta.url),"utf8");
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

import {reviewPack,verifyPackReceipt,PACK_TREASURY} from "../gno3d/chain/pack-checkout-v015.mjs";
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
