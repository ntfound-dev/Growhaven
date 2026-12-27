import test from "node:test";
import assert from "node:assert/strict";
import {readRanchListings} from "../../../../../app/chain/stellar-ranch-listings.mjs";
import {villageProfile} from "../../../../../app/chain/stellar-village.mjs";
import {ranchStationBlock,ranchStationChoices} from "../../../../../app/professions/rancher/ranch-station-actions.mjs";

const point={type:"barn",kind:"cow",slot:0};
const water=ranchStationChoices(point,[42]).find(item=>item.command.action==="WaterLivestock");
const player={username:"Rancher",role:["Selected",["Rancher"]],starter:["Claimed",{}],property_nft:38,
 animal_nfts:{0:41,1:42},animals:{0:{kind:"hen"},1:{kind:"cow"}},workshop:{cow_water:1},inventory:{}};
function data(){return villageProfile("owner",player);}
const wallet=read=>({account:()=>"owner",pending:()=>null,read});
function waterBlock(p){return ranchStationBlock(point,water,p.ranch.cow,{},100);}

test("A confirmed unlisted cow can drink even if another listing read failed",async()=>{
 const p=data(),calls=[];
 await readRanchListings(wallet(async(op,[id])=>{
  calls.push([op,id]);
  if(id===41)throw Error("RPC unavailable");
  return null;
 }),p);
 assert.deepEqual(calls,[["nft_listing",41],["nft_listing",42]]);
 assert.equal(p.ranch.hen.animals[0].price,null);
 assert.equal(p.ranch.cow.animals[0].price,0);
 assert.equal(waterBlock(p),null);
});

test("Positive Coin and GROW listings both lock care, including expired records awaiting cleanup",async()=>{
 for(const [price,grow_price] of [[4,0n],[0,99999999999999999999n]]){
  const p=data();
  await readRanchListings(wallet(async()=>({price,grow_price,deadline:9})),p);
  assert.equal(waterBlock(p),"Animal listed for sale");
  if(grow_price)assert.equal(p.ranch.cow.animals[0].price,String(grow_price));
 }
});

test("Zero is unlisted, unresolved data stays locked and pending sessions stop reading",async()=>{
 const p=data();
 await readRanchListings(wallet(async()=>({price:0,grow_price:0n,deadline:0})),p);
 assert.equal(waterBlock(p),null);
 for(const value of [undefined,{}, {price:0,grow_price:-1}]){
  await readRanchListings(wallet(async()=>value),p);
  assert.match(waterBlock(p),/unavailable/);
 }
 await assert.rejects(readRanchListings({...wallet(()=>null),pending:()=>true},p),/wallet/);
});
