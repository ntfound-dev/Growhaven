import test from "node:test";
import assert from "node:assert/strict";
import {autoSignDisplay,autoSignProgressMax} from "../../../app/ui/auto-sign-ui.mjs";
test("shared auto-sign view uses verified expiry and never presents unresolved or expired grants as active",()=>{
 const now=100000;
 assert.deepEqual(autoSignDisplay({},now),{grant:false,live:false,seconds:0,countdown:"00:00"});
 assert.deepEqual(autoSignDisplay({address:"fixture",active:true,expiresAt:160},now),{grant:true,live:true,seconds:60,countdown:"01:00"});
 for(const g of [{address:"fixture",active:true,expiresAt:100},{address:"fixture",active:true,expiresAt:160,unresolved:true},{address:"fixture",active:false,expiresAt:160}])assert.deepEqual(autoSignDisplay(g,now),{grant:true,live:false,seconds:0,countdown:"00:00"});
});

import {AUTO_SIGN_MINUTES,checkedAutoSignMinutes} from "../../../app/chain/session-duration.mjs";
test("session duration choices are bounded and the progress bar uses the actual grant length",()=>{assert.deepEqual(AUTO_SIGN_MINUTES,[10,20,30,60]);assert.equal(checkedAutoSignMinutes(),10);for(const minutes of AUTO_SIGN_MINUTES){assert.equal(checkedAutoSignMinutes(minutes),minutes);assert.equal(autoSignProgressMax({durationSeconds:minutes*60},minutes*60-3),minutes*60);}for(const value of [0,15,61,"30",NaN])assert.throws(()=>checkedAutoSignMinutes(value));});

import {mountAutoSignPresentation} from "../../../app/ui/auto-sign-ui.mjs";
test("shared panel supports Stellar duration subset without changing Gno defaults",()=>{
 function fixture(){
  const select={options:[],append(o){this.options.push(o);},addEventListener(){}};
  const duration={querySelector:()=>select};
  const dialog={ownerDocument:{createElement:()=>({})},querySelector:s=>s===".session-duration"?duration:{}};
  return {dialog,select,consent:{}};
 }
 const a=fixture(),gno=mountAutoSignPresentation(a.dialog,a.consent);
 assert.deepEqual(a.select.options.map(o=>o.value),["10","20","30","60"]);assert.equal(gno.minutes(),10);
 const b=fixture(),stellar=mountAutoSignPresentation(b.dialog,b.consent,{durations:[20,30,60],defaultMinutes:20});
 assert.deepEqual(b.select.options.map(o=>o.value),["20","30","60"]);assert.equal(stellar.minutes(),20);
 b.select.value="10";assert.throws(()=>stellar.minutes(),/network duration/);
});
