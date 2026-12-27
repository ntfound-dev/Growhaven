import test from "node:test";
import assert from "node:assert/strict";
import {findEstateVisitStellar,readEstateSceneStellar,readOwnVisitPermissionStellar,validStellarAccount} from "../../../../app/chain/estate-visit-stellar.mjs";
import {validVisitScene} from "../../../../app/world/estate-visit-scene.mjs";

const visitor="GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF";
const owner="GDQJXM5LHL3NRACAI44C474XSJ7BYMDR3RRHTAH2P4H4GLUUVIASD3RL";
const farmer={username:"demo_farmer_02",role:["Selected",["Farmer"]],starter:["Claimed",{}],property_nft:7,crop:["Active",{item:"wheat",ready:200}],extra_crops:{},land_nfts:{},jobs:{},animals:{},animal_nfts:{}};

function wallet({allowed=true,player=farmer,lookup=owner}={}){
 return {
  lookupUsername:async name=>{assert.equal(name.toLowerCase(),"demo_farmer_02");return {owner:lookup,ledger:12};},
  visitAllowed:async account=>{assert.equal(account,owner===account?owner:account);return {allowed,ledger:12};},
  read:async(op,args)=>{assert.equal(op,"player");assert.equal(args[0],owner);return {value:player,ledger:12};}
 };
}

test("Stellar visit lookup resolves username and wallet to a read-only estate snapshot",async()=>{
 assert.equal(validStellarAccount(owner),true);
 const found=await findEstateVisitStellar({account:visitor,search:"Demo_Farmer_02",wallet:wallet()});
 assert.equal(found.realm,"stellar");
 assert.equal(found.owner,owner);
 assert.equal(found.username,"demo_farmer_02");
 assert.equal(found.role,"Farmer");
 assert.equal(found.canProduce,false);
 const byWallet=await findEstateVisitStellar({account:visitor,search:owner,wallet:wallet()});
 assert.equal(byWallet.owner,owner);
 const scene=await readEstateSceneStellar({account:visitor,owner,wallet:wallet()});
 assert.equal(scene.visual.plots[0].item,"wheat");
 assert.equal(validVisitScene(scene,visitor,owner),true);
 assert.equal(await readOwnVisitPermissionStellar({realm:"stellar",chainId:"stellar-testnet",account:owner},{visitAllowed:async()=>({allowed:false})}),false);
});

test("Stellar visits stay closed without permission and reject Gno routing scopes",async()=>{
 await assert.rejects(findEstateVisitStellar({account:visitor,search:owner,wallet:wallet({allowed:false})}),/closed to visitors/);
 await assert.rejects(findEstateVisitStellar({account:visitor,search:visitor,wallet:wallet()}),/Choose another player/);
 await assert.rejects(readOwnVisitPermissionStellar({realm:"v013",chainId:"onyx-1",account:owner},{visitAllowed:async()=>({allowed:true})}),/Invalid estate owner scope/);
 assert.equal(validVisitScene({realm:"stellar",visitor,owner,access:"visitor",canProduce:false,role:"Farmer",height:12,visual:{plots:[]}},visitor,owner),true);
 assert.equal(validVisitScene({realm:"v013",visitor,owner,access:"visitor",canProduce:false,role:"Farmer",height:12,visual:{plots:[]}},visitor,owner),false);
});

test("public fields keep the confirmed growth clock and water state for each owned slot",async()=>{
 const player={...farmer,land_nfts:{2:77},extra_crops:{2:["Active",{item:"corn",ready:"350",started:"230",watered:true,fertilized:true}]}};
 const scene=await readEstateSceneStellar({account:visitor,owner,wallet:wallet({player})});
 assert.deepEqual(scene.visual.plots,[
  {slot:0,item:"wheat",ready:200,started:0,watered:false,fertilized:false},
  {slot:2,item:"corn",ready:350,started:230,watered:true,fertilized:true}
 ]);
 assert.equal(scene.canProduce,false);
});
