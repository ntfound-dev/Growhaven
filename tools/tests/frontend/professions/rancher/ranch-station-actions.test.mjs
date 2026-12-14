import test from "node:test";
import assert from "node:assert/strict";
import {ranchStationChoices,ranchStationReady} from "../../../../../app/professions/rancher/ranch-station-actions.mjs";
import {HEN_MANURE_POINTS,ranchInteraction,ranchColliders} from "../../../../../app/professions/rancher/ranch-layout.mjs";
import {blocked} from "../../../../../app/world/rooms.mjs";
const now=100,hen={type:"barn",kind:"hen",zone:"feed"},cow={type:"barn",kind:"cow",zone:"rear",slot:0};
const animal=(kind,id)=>({id,price:0,status:{kind,ready:0,manure:0,sick:false,health:100,thirst:10,watered:200,fed:0,cleanliness:70},growth:{sex:"female",stage:"adult"}});
test("shared chicken feeder offers explicit animal and ingredient, not a flock-wide transaction",()=>{
 const choices=ranchStationChoices(hen,[7,8,null]),c=choices.find(x=>x.command.action==="FeedLivestock"&&x.command.args[0]===8&&x.command.args[1]==="wheat");
 assert.deepEqual(c.command.args,[8,"wheat"]);assert.equal(choices.filter(x=>x.command.action==="FeedLivestock").length,6);
 const data={kind:"hen",animals:[animal("hen",7),animal("hen",8)]};
 assert.equal(ranchStationReady(hen,c,data,{wheat:2},now),true);
 assert.equal(ranchStationReady(hen,c,data,{wheat:1},now),false);
 assert.equal(ranchStationReady(hen,c,{...data,animals:[animal("hen",7)]},{wheat:2},now),false);
 assert.equal(ranchStationReady(hen,c,{...data,animals:[animal("hen",7),{...animal("hen",8),price:1}]},{wheat:2},now),false);
});
test("milk and manure are independent live commands",()=>{
 const choices=ranchStationChoices(cow,[4]),milk=choices.find(c=>c.command.action==="CollectCow"),manure=choices.find(c=>c.command.action==="CollectAnimalManure"),a=animal("cow",4);
 a.status.manure=100;a.status.amount=2;
 const data={kind:"cow",animals:[a]};
 assert.equal(ranchStationReady(cow,milk,data,{},now),false);assert.equal(ranchStationReady(cow,manure,data,{},now),true);
 a.status.ready=100;a.status.manure=0;assert.equal(ranchStationReady(cow,milk,data,{},now),true);assert.equal(ranchStationReady(cow,manure,data,{},now),false);
});
test("water refill and giving water remain separate",()=>{
 const p={...hen,zone:"water"},options=ranchStationChoices(p,[7]),refill=options.find(c=>c.command.action==="FillLivestockWater"),give=options.find(c=>c.command.action==="WaterLivestock"),data={kind:"hen",water:0,capacity:12,animals:[animal("hen",7)]};
 assert.equal(ranchStationReady(p,refill,data,{water:1},now),true);assert.equal(ranchStationReady(p,give,data,{},now),false);
 data.water=1;data.animals[0].status.watered=0;assert.equal(ranchStationReady(p,give,data,{},now),true);
});
test("apiary validates assigned hive and colony rather than practice state",()=>{
 const p={type:"apiary",kind:"honey",slot:0},options=ranchStationChoices(p,[],5,9),honey={...options.find(c=>c.command.action==="CollectHoney"),hiveId:5},data={kind:"apiary",slots:[{hive:5,colony:9,status:{hive:5,ready:100,wax:false}}]};
 assert.equal(ranchStationReady(p,honey,data,{},now),true);data.slots[0].colony=10;assert.equal(ranchStationReady(p,honey,data,{},now),false);
});
test("live hen manure stations are walkable and do not change practice layout",()=>{
 for(const p of HEN_MANURE_POINTS){assert.equal(blocked(p.x,p.z,ranchColliders(),.38),false);assert.equal(ranchInteraction(p.x,p.z,false,true)?.zone,"litter");assert.notEqual(ranchInteraction(p.x,p.z,false,false)?.zone,"litter");}
});

import {ranchRoutineInWorld} from "../../../../../app/professions/rancher/live-ranch.mjs";
test("management panel omits only routines reachable from the physical world",()=>{
 const data={kind:"hen",animals:[animal("hen",7),{id:8,status:{legacy:true}},animal("hen",9)]},point={directIds:[7,8]};
 assert.equal(ranchRoutineInWorld(point,data,"FeedLivestock",[7,"corn"]),true);
 assert.equal(ranchRoutineInWorld(point,data,"CollectHen",[8]),false);
 assert.equal(ranchRoutineInWorld(point,data,"FeedLivestock",[9,"corn"]),false);
 assert.equal(ranchRoutineInWorld(point,data,"StartLivestockBreeding",[7,9]),false);
 assert.equal(ranchRoutineInWorld({zone:"annex"},data,"FeedLivestock",[7,"corn"]),false);
});

import {ranchStationBlock} from "../../../../../app/professions/rancher/ranch-station-actions.mjs";
test("readiness gives a player-facing reason and rejects wrong station",()=>{
 const choice=ranchStationChoices(hen,[7]).find(x=>x.command.action==="FeedLivestock"&&x.command.args[1]==="corn"),data={kind:"hen",animals:[animal("hen",7)]};
 assert.equal(ranchStationBlock(hen,choice,data,{},now),"Need 1 corn");
 assert.equal(ranchStationBlock(hen,choice,data,{corn:1},now),null);
 data.animals[0].status.watered=0;assert.equal(ranchStationBlock(hen,choice,data,{corn:1},now),"Give water first");
 assert.equal(ranchStationBlock({...hen,zone:"water"},choice,data,{corn:1},now),"Use the correct work station");
});

import {ranchScopedStock} from "../../../../../app/professions/rancher/ranch-station-actions.mjs";
test("stock can be read before wallet connection and never leaks between scopes",()=>{
 const scope={account:"a",realm:"onyx"},cache={scope,stock:{hay:4}},profile={inventory:{corn:3},business:{stock:{hay:1}}};
 assert.deepEqual(ranchScopedStock(undefined,undefined,null),{});
 assert.deepEqual(ranchScopedStock(profile,scope,cache),{corn:3,hay:4});
 assert.deepEqual(ranchScopedStock(profile,{...scope,realm:"other"},cache),{corn:3,hay:1});
 assert.deepEqual(ranchScopedStock(profile,{...scope,account:"b"},cache),{corn:3,hay:1});
 assert.deepEqual(ranchScopedStock(null,undefined,cache),{});
});

import {RANCH_PROCESS_STATIONS,ranchProcessColliders} from "../../../../../app/professions/rancher/ranch-layout.mjs";
import {mountRanchProduction,refreshProductionTimers} from "../../../../../app/professions/rancher/ranch-production-ui.mjs";
test("feed mill and compost have separate reachable positions and solid fixtures",()=>{
 const solids=[...ranchColliders(),...ranchProcessColliders()];
 for(const p of RANCH_PROCESS_STATIONS){assert.equal(blocked(p.x,p.z,solids,.38),false);assert.equal(blocked(p.fixtureX,p.fixtureZ,solids,.38),true);assert.equal(ranchInteraction(p.x,p.z,true,true)?.zone,p.zone);assert.notEqual(ranchInteraction(p.x,p.z,true,false)?.zone,p.zone);}
});
test("production panels expose only the selected station",()=>{
 const doc={createElement(tag){return {tag,children:[],dataset:{},textContent:"",append(...nodes){this.children.push(...nodes);},setAttribute(){}};}};
 const production={feed:{ready:200,kind:"hay",amount:2,stock:{hay:0,poultryFeed:0,cattleFeed:0}},compost:{hen:0,cow:0,fertilizer:0,pendingHen:0,pendingCow:0,ready:200,amount:2}};
 for(const [station,title] of [["feedMill","Feed mill"],["compost","Compost station"]]){const root={ownerDocument:doc,children:[],append(...nodes){this.children.push(...nodes);}};mountRanchProduction({root,production,inventory:{},free:10,now:100,submit(){},station});assert.equal(root.children.length,1);assert.equal(root.children[0].children[0].textContent,title);}
});

const testNode=tag=>({tag,children:[],dataset:{},attrs:{},textContent:"",value:"",append(...children){this.children.push(...children);},replaceChildren(...children){this.children=children;},setAttribute(k,v){this.attrs[k]=v;}});
const all=e=>[e,...e.children.flatMap(all)];
test("feed mill uses one recipe action and enforces actual ingredient limits",()=>{
 const root=testNode("root");root.ownerDocument={createElement:testNode};const calls=[];
 mountRanchProduction({root,production:{feed:{ready:0,stock:{hay:0,poultryFeed:0,cattleFeed:0}},compost:{}},inventory:{grass:4},free:10,now:100,submit:c=>calls.push(c),station:"feedMill"});
 const nodes=all(root),button=nodes.find(e=>e.textContent==="Process hay"),inc=nodes.find(e=>e.attrs["aria-label"]==="Increase feed batches"),poultry=nodes.find(e=>e.attrs["aria-label"]==="Choose Poultry Feed");
 assert.equal(nodes.filter(e=>e.className?.includes("ranch-primary")).length,1);assert.equal(button.disabled,false);
 inc.onclick();assert.equal(inc.disabled,true);assert.ok(all(root).some(e=>e.textContent==="120 seconds"));button.onclick();assert.deepEqual(calls,[{action:"StartRanchFeed",args:["hay",2]}]);
 poultry.onclick();assert.equal(button.disabled,true);button.onclick();assert.equal(calls.length,1);
});
test("compost quantity controls enforce six materials across both species",()=>{
 const root=testNode("root");root.ownerDocument={createElement:testNode};const calls=[];
 mountRanchProduction({root,production:{feed:{stock:{}},compost:{hen:6,cow:6,pendingHen:0,pendingCow:0,ready:0,fertilizer:0}},free:10,now:100,submit:c=>calls.push(c),station:"compost"});
 const nodes=all(root),hen=nodes.find(e=>e.attrs["aria-label"]==="Increase Hen manure amount"),cow=nodes.find(e=>e.attrs["aria-label"]==="Increase Cow manure amount"),b=nodes.find(e=>e.textContent==="Start compost");
 assert.equal(b.disabled,true);for(let i=0;i<4;i++)hen.onclick();for(let i=0;i<4;i++)cow.onclick();assert.equal(cow.disabled,true);assert.equal(hen.disabled,true);b.onclick();assert.deepEqual(calls,[{action:"StartCompost",args:[4,2]}]);
});
test("pending production becomes collectable at the confirmed timestamp only if storage has space",()=>{
 const hint={textContent:""},button={disabled:true},row={dataset:{productionReady:"200",productionFull:"false"},querySelector:s=>s==="button"?button:hint},root={querySelectorAll:()=>[row]};
 refreshProductionTimers(root,199);assert.equal(hint.textContent,"00:01");assert.equal(button.disabled,true);
 refreshProductionTimers(root,200);assert.equal(hint.textContent,"Ready to collect");assert.equal(button.disabled,false);
 row.dataset.productionFull="true";refreshProductionTimers(root,200);assert.equal(hint.textContent,"Warehouse full");assert.equal(button.disabled,true);
});
