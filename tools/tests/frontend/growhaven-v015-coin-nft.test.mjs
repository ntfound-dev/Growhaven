import test from "node:test";
import assert from "node:assert/strict";
import {gameplayV015Call,gameplayV015Allowed,preflightV015NftListing} from "../../../app/chain/gameplay-v015.mjs";
import {v015SessionActionAllowed} from "../../../app/chain/gameplay-session.mjs";
import {WORLD_V015_REALM} from "../../../app/chain/onboarding-v015.mjs";
const seller="g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v",buyer="g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec",readiness={world:"live",market:"live",marketInitialized:true};
const cmd={action:"BuyListedAsset",args:[1,2,7],expectedOwner:seller};
test("coin NFT commands target V015 and never enter delegated gameplay",()=>{
 for(const role of ["Farmer","Rancher","Chef","Craftsman"]){
  const profession={role,state:"CLAIMED",claimed:true};
  for(const command of [cmd,{action:"ListTool",args:[1,7,60]},{action:"CancelPropertyListing",args:[1,2]},{action:"ExpireVehicleListing",args:[1,2]}]){
   const value=gameplayV015Call({account:buyer,profession,command,readiness}).messages[0].value;
   assert.equal(value.pkg_path,WORLD_V015_REALM);assert.equal(value.caller,buyer);assert.equal(value.send,"");
   assert.equal(v015SessionActionAllowed(profession,command),false);
   assert.equal(gameplayV015Allowed({...profession,claimed:false},command),false);
  }
  assert.throws(()=>gameplayV015Call({account:buyer,profession,command:{action:"CancelTool",args:[1,2]},readiness}));
 }
});
test("coin NFT preflight reads candidate seller, nonce and price before signing",async()=>{
 const calls=[],rpc={queryRealm:async(...args)=>{calls.push(args);return '("v1|2|OPEN|'+seller+'|7|600" string)';}};
 await preflightV015NftListing(rpc,buyer,cmd);
 assert.deepEqual(calls,[[WORLD_V015_REALM,"AssetListing",1]]);
 for(const bad of [{...cmd,expectedOwner:buyer},{...cmd,args:[1,3,7]},{...cmd,args:[1,2,8]}])await assert.rejects(preflightV015NftListing(rpc,buyer,bad),/changed/);
 const count=calls.length;await preflightV015NftListing(rpc,buyer,{action:"Recover",args:["rest"]});assert.equal(calls.length,count);
});
