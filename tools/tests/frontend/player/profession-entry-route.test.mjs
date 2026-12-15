import test from "node:test";
import assert from "node:assert/strict";
import {canonicalPublicSearch} from "../../../script/frontend/public-release.mjs";
import {atProfessionDestination,professionEntryV013} from "../../../../app/chain/release-route.mjs";
const base="https://growhaven.example/app/play.html";
const profile=role=>({snapshot:{claimed:true},inventory:{claimed:true,role},starter:{state:"CLAIMED",role}});
test("production route guard cannot cause a self-redirect loop for Farmer or Rancher",()=>{
 for(const role of ["Farmer","Rancher"]){
  for(const session of ["","&session=1"]){
   const target=professionEntryV013(profile(role))+session;
   const original=new URL(target,base);
   const guarded=new URL(original);
   guarded.search=canonicalPublicSearch("app/play.html",original.search);
   assert.notEqual(guarded.href,original.href);
   assert.equal(atProfessionDestination(guarded.href,target),true);
   guarded.searchParams.set("cache","new");
   assert.equal(atProfessionDestination(guarded.href,target),true);
  }
 }
});
test("incorrect role, page, network and duplicate required parameters still redirect",()=>{
 const target=professionEntryV013(profile("Farmer"));
 for(const search of ["?mode=world-v013&workspace=rancher","?mode=world-v012&workspace=starter","?mode=world-v013","?mode=world-v013&workspace=starter&workspace=rancher"]){
  assert.equal(atProfessionDestination(base+search,target),false);
 }
 assert.equal(atProfessionDestination(base+"?mode=world-v013&workspace=starter",professionEntryV013(profile("Chef"))),false);
 assert.equal(atProfessionDestination(base+"?mode=world-v013&workspace=starter",professionEntryV013(profile("Craftsman"))),false);
});
