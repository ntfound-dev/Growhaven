import test from "node:test";
import assert from "node:assert/strict";
import {tutorialReceiptTracker} from "../../../app/ui/tutorial-receipt.mjs";
test("late receipts advance exactly once and only for the remembered hash and scope",()=>{
 const calls=[],t=tutorialReceiptTracker((...args)=>calls.push(args)),scope={account:"player",chainId:"onyx-1",realm:"world"},command={action:"StartRecipe"};
 t.remember(command,scope,{hash:"a"});
 assert.equal(t.settle({hash:"a",scope,status:"pending"},scope),false);
 assert.equal(t.settle({hash:"b",scope,status:"confirmed"},scope),false);
 assert.equal(t.settle({hash:"a",scope:{...scope,account:"other"},status:"confirmed"},scope),false);
 assert.equal(t.settle({hash:"a",scope,status:"confirmed"},{...scope,realm:"other"}),false);
 assert.equal(t.settle({hash:"a",scope,status:"confirmed"},scope),true);
 assert.equal(t.settle({hash:"a",scope,status:"confirmed"},scope),false);
 assert.equal(calls.length,1);assert.equal(calls[0][0],command);
 t.remember(command,scope,{hash:"b"});assert.equal(t.settle({hash:"b",scope,status:"failed"},scope),false);assert.equal(calls.length,1);
});
