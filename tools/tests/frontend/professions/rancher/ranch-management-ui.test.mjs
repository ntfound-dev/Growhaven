import test from "node:test";
import assert from "node:assert/strict";
import {breedingBlock,breedingIssues,mountAnnexPicker,mountRanchPanelTabs} from "../../../../../app/professions/rancher/ranch-management-ui.mjs";
test("breeding reflects species capacity, funds and actual ingredients",()=>{
 const base={kind:"hen",animals:[{},{}],capacity:3,coins:6,stock:{eggs:1}};
 assert.equal(breedingBlock(base),null);assert.equal(breedingBlock({...base,capacity:2}),"No free animal slot");assert.equal(breedingBlock({...base,coins:5}),"Need 6 Coin");assert.equal(breedingBlock({...base,stock:{eggs:0}}),"Need 1 egg");
 assert.equal(breedingBlock({...base,kind:"cow",coins:12,stock:{cattleFeed:1}}),null);
});
test("annex switches owned animals without losing their controls",()=>{
 const add=(parent,tag,text)=>{const e={tag,text,children:[],setAttribute(){}};parent.children.push(e);return e;},root={children:[]};
 const register=mountAnnexPicker(root,[{id:7,title:"Hen #7"},{id:8,title:"Hen #8"}],"Hen",add);
 const picker=root.children[0],a={},b={};picker.value="7";register(7,a);register(8,b);assert.equal(a.hidden,false);assert.equal(b.hidden,true);picker.value="8";picker.onchange();assert.equal(a.hidden,true);assert.equal(b.hidden,false);
});

test("care and breeding have independent views and accessible tabs",()=>{
 const add=(parent,tag,text)=>{const e={tag,text,children:[],dataset:{},attrs:{},hidden:false,classList:{toggle(){}},setAttribute(k,v){this.attrs[k]=v;}};parent.children.push(e);return e;},root={children:[]};
 const tabs=mountRanchPanelTabs(root,add);assert.equal(tabs.care.hidden,false);assert.equal(tabs.breeding.hidden,true);
 const nav=root.children[0],care=nav.children[0],breeding=nav.children[1];assert.equal(care.attrs["aria-selected"],"true");assert.equal(breeding.attrs["aria-selected"],"false");
 breeding.onclick();assert.equal(tabs.care.hidden,true);assert.equal(tabs.breeding.hidden,false);assert.equal(breeding.attrs["aria-selected"],"true");
 care.onclick();assert.equal(tabs.care.hidden,false);assert.equal(tabs.breeding.hidden,true);assert.equal(care.attrs["aria-selected"],"true");
});

test("breeding reports all missing parent and supply requirements",()=>{
 const issues=breedingIssues({kind:"hen",animals:[{}],stock:{eggs:0},capacity:3,coins:44},{female:false,male:false});
 assert.deepEqual(issues,["No healthy adult female available","No healthy adult male available","Need 1 egg"]);
});
