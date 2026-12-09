import test from "node:test";
import assert from "node:assert/strict";
import {autoSignDisplay} from "../gno3d/assets/auto-sign-ui.mjs";
test("shared auto-sign view uses verified expiry and never presents unresolved or expired grants as active",()=>{
 const now=100000;
 assert.deepEqual(autoSignDisplay({},now),{grant:false,live:false,seconds:0,countdown:"00:00"});
 assert.deepEqual(autoSignDisplay({address:"fixture",active:true,expiresAt:160},now),{grant:true,live:true,seconds:60,countdown:"01:00"});
 for(const g of [{address:"fixture",active:true,expiresAt:100},{address:"fixture",active:true,expiresAt:160,unresolved:true},{address:"fixture",active:false,expiresAt:160}])assert.deepEqual(autoSignDisplay(g,now),{grant:true,live:false,seconds:0,countdown:"00:00"});
});
