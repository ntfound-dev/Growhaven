import test from "node:test";
import assert from "node:assert/strict";
import {WORLD_V012_REALM,WORLD_FULL_REALM,MARKET_V012_REALM,GROW_REALM} from "../../../app/chain/gno-rpc.mjs";
import {worldCall} from "../../../app/chain/world-contract.mjs";
import {v012SessionActionAllowed,gameplayGrant} from "../../../app/chain/gameplay-session.mjs";
const a="g1gem8kv0ju5x78vyjed7ug90ya26hava5wsry86";
test("new 3D gameplay calls target exact V0.1.2 realm",()=>{
 for(const [action,args] of [["Plant",[0]],["FeedLivestock",[1,"poultryFeed"]],["StartRecipe",[0,"bread"]],["StartCraft",[0,"parts"]],["ClaimProfessionStarter",[]]]){
  assert.equal(worldCall(a,WORLD_V012_REALM,{action,args}).messages[0].value.pkg_path,WORLD_V012_REALM);
 }
 for(const action of ["ConvertCoin","ChangeProfession","MarketDeliverCommodity","FundConversion"])assert.throws(()=>worldCall(a,WORLD_V012_REALM,{action,args:[]}));
 for(const action of ["CreateCharacter","ClaimProfessionStarter","SelectProfession","TransferTool","BuySupply","ConvertCoinV01","FundConversion","Approve"])assert.equal(v012SessionActionAllowed(action),false);
 for(const action of ["Plant","Water","Harvest","FeedLivestock","StartRecipe","StartCraft"])assert.equal(v012SessionActionAllowed(action),true);
 const key={type_url:"/tm.PubKeySecp256k1",value:Uint8Array.from([10,33,2,...Array(32).fill(1)])};
 assert.deepEqual(gameplayGrant(a,key,2000000000,500000n,WORLD_V012_REALM).messages[0].value.allow_paths,["vm/exec:"+WORLD_V012_REALM]);
 for(const realm of [MARKET_V012_REALM,GROW_REALM])assert.throws(()=>gameplayGrant(a,key,2000000000,500000n,realm));
});
