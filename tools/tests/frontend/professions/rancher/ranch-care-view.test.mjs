import test from "node:test";
import assert from "node:assert/strict";
import {careTone,productionTime,ranchCareMeters,ranchProductRow,refreshRanchTimers} from "../../../../../app/professions/rancher/ranch-care-view.mjs";
const add=(parent,tag,textContent,className)=>{const e={tag,textContent,className,dataset:{},children:[],setAttribute(k,v){this[k]=v;}};parent.children.push(e);return e;};
test("care indicators distinguish harmful high needs from beneficial high health",()=>{
 assert.equal(careTone("hunger",100),"critical");assert.equal(careTone("thirst",0),"good");assert.equal(careTone("health",100),"good");assert.equal(careTone("cleanliness",0),"critical");
 const root={children:[]};ranchCareMeters(root,{health:100,hunger:90,thirst:10,cleanliness:0,sick:true},add);
 assert.deepEqual(root.children[0].children.map(r=>[r.children[2].value,r.children[2].dataset.tone]),[[100,"good"],[90,"critical"],[10,"good"],[0,"critical"]]);
});
test("product countdown reflects timestamps and does not invent yield",()=>{
 assert.equal(productionTime(0,100),"Not in production");assert.equal(productionTime(124,100),"00:24");assert.equal(productionTime(3700,100),"1:00:00");
 const root={children:[]};const row=ranchProductRow(root,{item:"eggs",label:"Eggs",ready:124},100,add);
 assert.equal(row.children.length,2);const state=row.children[1].children[1];assert.equal(state.textContent,"00:24");
 refreshRanchTimers({querySelectorAll:s=>s==="[data-ranch-ready]"?[state]:[]},124);assert.equal(state.textContent,"Ready to collect");assert.equal(state.dataset.ranchReady,undefined);
 const manure=ranchProductRow(root,{item:"henManure",label:"Manure",ready:130,amount:1},100,add);assert.equal(manure.children[2].textContent,"1");
});
