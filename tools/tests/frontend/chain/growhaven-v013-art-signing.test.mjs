import test from "node:test";
import assert from "node:assert/strict";
import {marketArt} from "../../../../app/market/market-art.mjs";
import {nftMarketVisual,nftMarketKinds} from "../../../../app/market/nft-market-art-v013.mjs";
import {v013CoinGoods,v013NpcBuy,v013NpcSell} from "../../../../app/chain/coin-catalog-v013.mjs";
import {v013SessionActionAllowed,worldSessionActionAllowed,gameplayGrant} from "../../../../app/chain/gameplay-session.mjs";
import {WORLD_V013_REALM,WORLD_V012_REALM,MARKET_V013_REALM,GROW_REALM} from "../../../../app/chain/gno-rpc.mjs";
import {worldCall} from "../../../../app/chain/world-contract.mjs";
const owner="g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec";
test("all V013 goods and NPC supplies have artwork; all NFT types have a local visual",()=>{
 for(const k of new Set([...v013CoinGoods,...Object.keys(v013NpcBuy),...Object.keys(v013NpcSell)]))assert.match(marketArt(k),/^data:image\/svg\+xml,/,"Missing "+k);
 for(const [collection,kinds] of Object.entries(nftMarketKinds))for(const k of kinds)assert.match(nftMarketVisual(collection,k),/^(data:image\/svg\+xml,|\.\/assets\/nft\/)/,"Missing "+k);
 assert.equal(nftMarketVisual("GH_ASSET","unknown"),null);
});
test("V013 signing keeps production but rejects payment, approvals, identity, listing and NFT movement",()=>{
 for(const k of ["Plant","Water","Harvest","StartRecipe","StartCraft","FeedLivestock","CollectManure","StartCompost"])assert.equal(v013SessionActionAllowed(k),true,k);
 for(const k of ["Approve","ApproveMarket","Transfer","TransferAsset","TransferProperty","TransferFarmTool","ListNFT","BuyNFT","ListProperty","BuyListedAsset","BuySupply","SellProduce","CreateOrder","AcceptOrder","DeliverOrder","CreateBarter","AcceptBarter","CreateGrowOrder","BuyCafeMeal","DineAtCafe","BuyWorkshopRepair","SplitColony","RenewQueen","BuyRanchExpansion","DiscardStock","RenameCharacter","ChangeProfession","OpenSecondBusiness","ConvertCoinV01","FundConversion","SetGrowCafeMenu","SetWorkshopRepairPrice","InstallFenceNFT","FinishFenceNFT"])assert.equal(v013SessionActionAllowed(k),false,k);
 assert.equal(worldSessionActionAllowed(WORLD_V012_REALM,"CollectManure"),false);assert.equal(worldSessionActionAllowed(MARKET_V013_REALM,"Plant"),false);assert.equal(worldSessionActionAllowed(GROW_REALM,"Plant"),false);
 assert.deepEqual(worldCall(owner,WORLD_V013_REALM,{action:"CollectManure",args:["henManure",2]}).messages[0].value.args,["henManure","2"]);
 const key={type_url:"/tm.PubKeySecp256k1",value:Uint8Array.from([10,33,2,...Array(32).fill(1)])};
 const grant=gameplayGrant(owner,key,1000,500000n,WORLD_V013_REALM).messages[0].value;
 assert.deepEqual(grant.allow_paths,["vm/exec:"+WORLD_V013_REALM]);assert.equal(grant.spend_limit,"500000ugnot");assert.throws(()=>gameplayGrant(owner,key,1000,500000n,MARKET_V013_REALM));
});
