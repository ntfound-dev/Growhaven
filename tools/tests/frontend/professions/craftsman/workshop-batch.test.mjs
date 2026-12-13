import test from "node:test";
import assert from "node:assert/strict";
import {partsBatch,pickupBatch} from "../../../../../app/professions/craftsman/workshop-batch.mjs";

test("parts batch includes selected free slot and respects material and batch limits",()=>{
 const jobs=[{ready:0},{ready:99},{ready:0},{ready:0},{ready:0}];
 assert.deepEqual(partsBatch(jobs,3,6),{count:3,mask:13});
 assert.deepEqual(partsBatch(jobs,3,4),{count:2,mask:9});
 assert.equal(partsBatch(jobs,1,20),null);
 assert.equal(partsBatch(jobs,0,3),null);
 assert.equal(partsBatch(jobs,0,NaN),null);
 assert.equal(partsBatch(Array(7).fill({ready:0}),0,20),null);
 assert.equal(partsBatch([{ready:0},{ready:2}],0,4),null);
});

test("pickup batch excludes pending jobs and NFTs, respects capacity",()=>{
 const jobs=[{ready:10,item:"parts"},{ready:5,item:"hoe"},{ready:21,item:"parts"},{ready:20,item:"plank"},{ready:1,item:"fence"},{ready:15,item:"parts"}];
 const eligible=item=>["parts","plank"].includes(item);
 assert.deepEqual(pickupBatch(jobs,20,10,eligible),{count:3,mask:41});
 assert.deepEqual(pickupBatch(jobs,20,2,eligible),{count:2,mask:9});
 assert.equal(pickupBatch(jobs,20,1,eligible),null);
 assert.equal(pickupBatch(jobs,9,20,eligible),null);
 assert.equal(pickupBatch(jobs,NaN,20,eligible),null);
});
