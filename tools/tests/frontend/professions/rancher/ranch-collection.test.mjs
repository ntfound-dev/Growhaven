import test from "node:test";
import assert from "node:assert/strict";
import {ranchCollectionStation,ranchCollectionCommand} from "../../../../../app/professions/rancher/ranch-collection.mjs";
const hen={type:"barn",kind:"hen",zone:"eggs",slot:0},cow={type:"barn",kind:"cow",zone:"rear",slot:0};
const fixture=kind=>({kind,animals:[{id:7,price:0,status:{kind,ready:100},growth:{sex:"female",stage:"adult"}}]});
test("physical collection stations resolve only matching ready owned animal",()=>{
 for(const point of [hen,cow]){
  const data=fixture(point.kind),station=ranchCollectionStation(point);
  assert.deepEqual(ranchCollectionCommand(point,data,7,100),{action:station.action,args:[7]});
  assert.equal(ranchCollectionCommand(point,data,7,99),null);
  assert.equal(ranchCollectionCommand(point,data,8,100),null);
  assert.equal(ranchCollectionCommand({...point,slot:1},data,7,100),null);
  assert.equal(ranchCollectionCommand(point,{...data,kind:"apiary"},7,100),null);
  for(const change of [{price:1},{status:{legacy:true}},{status:{kind:point.kind,ready:0}},{growth:{sex:"male",stage:"adult"}},{growth:{sex:"female",stage:"juvenile"}},{growth:null}]){
   assert.equal(ranchCollectionCommand(point,{...data,animals:[{...data.animals[0],...change}]},7,100),null);
  }
 }
});
test("non-collection stations and annex do not issue collection commands",()=>{
 for(const point of [null,{...hen,zone:"feed"},{...hen,zone:"water"},{...cow,zone:"annex"},{...cow,zone:undefined},{...cow,slot:-1}]){
  assert.equal(ranchCollectionStation(point),null);
  assert.equal(ranchCollectionCommand(point,fixture("hen"),7,100),null);
 }
});
