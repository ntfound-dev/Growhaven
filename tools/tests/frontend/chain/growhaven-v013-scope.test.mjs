import test from "node:test";
import assert from "node:assert/strict";
import {WORLD_V012_REALM,WORLD_V013_REALM,MARKET_V013_REALM,MARKET_V013_ACTOR,isFullWorldRealm,isStarterWorldRealm,isMarketRealm} from "../../../../app/chain/gno-rpc.mjs";
import {worldCall} from "../../../../app/chain/world-contract.mjs";
import {gameplayGrant,v012SessionActionAllowed} from "../../../../app/chain/gameplay-session.mjs";
import {parseLand,parseLandCrops} from "../../../../app/chain/world-business.mjs";
import {marketCall} from "../../../../app/chain/market-v01-contract.mjs";
const owner="g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v";
test("verified V013 realm and actor preserve legacy scopes",()=>{
 assert.notEqual(WORLD_V012_REALM,WORLD_V013_REALM);
 assert.equal(isFullWorldRealm(WORLD_V013_REALM),true);
 assert.equal(isStarterWorldRealm(WORLD_V012_REALM),true);
 assert.equal(isMarketRealm(MARKET_V013_REALM),true);
 assert.equal(MARKET_V013_ACTOR,"g1yk8hgwgtrqr5pnvp3hx3cdtf2ae74f7pte0n0l");
 assert.equal(marketCall(owner,MARKET_V013_REALM,{action:"CancelNFT",args:[1]}).messages[0].value.pkg_path,MARKET_V013_REALM);
});
test("one NFT plot accepted only when V013 parser scope requested",()=>{
 assert.equal(parseLand('("v1|1|0,false" string)',24,1).length,1);
 assert.throws(()=>parseLand('("v1|1|0,false" string)',24));
 assert.equal(parseLandCrops('("v1|1|,0,false,false" string)',1).length,1);
 assert.throws(()=>parseLandCrops('("v1|1|,0,false,false" string)'));
});
test("new World actions stay explicit and equipment is not auto-signed",()=>{
 const m=worldCall(owner,WORLD_V013_REALM,{action:"InstallFenceNFT",args:[2,0]}).messages[0].value;
 assert.equal(m.pkg_path,WORLD_V013_REALM);assert.deepEqual(m.args,["2","0"]);assert.equal(m.send,"");
 assert.throws(()=>worldCall(owner,WORLD_V013_REALM,{action:"InstallFenceNFT",args:[2,12]}));
 assert.equal(v012SessionActionAllowed("PlantLandCrop"),true);
 assert.equal(v012SessionActionAllowed("EquipProfessionalTool"),false);
 assert.equal(v012SessionActionAllowed("ClaimReferralCosmetic"),false);
 const pk=new Uint8Array(35);pk[0]=10;pk[1]=33;pk[2]=2;
 const grant=gameplayGrant(owner,{type_url:"/tm.PubKeySecp256k1",value:pk},2000000000,1000000n,WORLD_V013_REALM);
 assert.deepEqual(grant.messages[0].value.allow_paths,["vm/exec:"+WORLD_V013_REALM]);
});
