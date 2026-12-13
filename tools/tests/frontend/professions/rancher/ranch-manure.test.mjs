import test from "node:test";
import assert from "node:assert/strict";
import {livestockManureReady,livestockManureHint} from "../../../../../app/professions/rancher/ranch-manure.mjs";
test("live hen manure follows the paid-feed timer and disappears only after collection",()=>{
 const a={price:0,status:{kind:"hen",manure:130,amount:1}};
 assert.equal(livestockManureReady(a,129),false);
 assert.equal(livestockManureHint(a.status,120),"Manure ready in 10 sec");
 assert.equal(livestockManureReady(a,130),true);
 assert.equal(livestockManureHint(a.status,130),"Manure ready to collect");
 assert.equal(livestockManureReady({...a,price:1},130),false);
 assert.equal(livestockManureReady(null,130),false);
 assert.equal(livestockManureReady({...a,status:{legacy:true,manure:130,amount:1}},130),false);
 a.status={...a.status,manure:0,amount:0};
 assert.equal(livestockManureReady(a,131),false);
 assert.equal(livestockManureHint(a.status,131),"No manure to collect");
});
