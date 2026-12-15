import test from "node:test";
import assert from "node:assert/strict";
import {legacyTutorialState,adventureContext,advanceAdventure,mountAdventureTutorial,adventureReferenceRole} from "../../../app/ui/adventure-tutorial.mjs";
const scope={chainId:"onyx-1",realm:"world",account:"owner"};
const profile=role=>({account:"owner",snapshot:{claimed:true},inventory:{claimed:true,role},starter:{state:"CLAIMED",role},propertyId:1});
test("legacy progress derives only from the actual harvest and sale milestones",()=>{
 assert.equal(legacyTutorialState('("v1|false|false|false" string)'),0);
 assert.equal(legacyTutorialState("v1|true|false|false"),1);
 assert.equal(legacyTutorialState("v1|true|true|true"),2);
 assert.equal(legacyTutorialState("v1|false|false|true"),null);
 assert.equal(legacyTutorialState(null),null);
});
test("guide is account realm and profession scoped; no visitor production guide",()=>{
 const context=(role,area,extra={})=>adventureContext({release:"v013",scope,profile:profile(role),area,...extra});
 assert.equal(context("Farmer","starter").role,"Farmer");
 assert.equal(context("Rancher","rancher").role,"Rancher");
 assert.equal(context("Chef","chef").role,"Chef");
 assert.equal(context("Craftsman","craftsman").role,"Craftsman");
 assert.equal(context("Farmer","rancher"),null);
 assert.equal(context("Chef","chef",{profile:{...profile("Chef"),account:"other"}}),null);
 assert.equal(context("","starter").role,"Starter");
 assert.equal(context("","village").role,"Starter");
 assert.equal(context("","starter",{release:"v015"}),null);
 assert.notEqual(context("Farmer","starter").key,context("Farmer","starter",{scope:{...scope,realm:"other"}}).key);
});
test("only confirmed appropriate actions advance; a signature or pending tx does not",()=>{
 const confirmed={status:"confirmed"};
 for(const status of ["pending","failed","submitted"])assert.equal(advanceAdventure("Farmer",0,{action:"Plant"},{status}),0);
 assert.equal(advanceAdventure("Farmer",0,{action:"Water"},confirmed),0);
 assert.equal(advanceAdventure("Farmer",0,{action:"Plant"},confirmed),1);
 assert.equal(advanceAdventure("Rancher",0,{action:"FeedLivestock"},confirmed),1);
 assert.equal(advanceAdventure("Chef",2,{action:"SetCafeOpen",args:[false]},confirmed),2);
 assert.equal(advanceAdventure("Chef",2,{action:"SetCafeOpen",args:[true]},confirmed),3);
 assert.equal(advanceAdventure("Craftsman",0,{action:"GatherWood"},confirmed),1);
 assert.equal(advanceAdventure("Starter",0,{action:"Harvest"},confirmed),0);
});

test("registered player opens journal directly, completion and skip hide tracker, reopen works",()=>{
 const nodes=new Map(),storage=new Map();const node=tag=>({tag,dataset:{},children:[],hidden:false,setAttribute(){},append(...items){this.children.push(...items);for(const n of items)if(n.id)nodes.set(n.id,n);},replaceChildren(){this.children=[];}});
 const doc={createElement:node,head:node("head"),body:node("body"),defaultView:{localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)}}};
 let current=adventureContext({release:"v013",scope,profile:profile("Farmer"),area:"starter"});const key=current.key;
 storage.set(key,JSON.stringify({index:3,skipped:false}));
 const guide=mountAdventureTutorial(doc,{getContext:()=>current});const root=nodes.get("adventure-tutorial"),panel=root.children[2];
 guide.sync();assert.equal(root.hidden,true);assert.equal(guide.open(),true);assert.equal(root.hidden,false);assert.equal(panel.hidden,false);
 panel.children[4].children[1].onclick();assert.equal(JSON.parse(storage.get(key)).index,0);
 for(const action of ["Plant","Water","Harvest"])guide.confirmed({action},{status:"confirmed"},current);
 assert.equal(root.hidden,true);assert.equal(guide.open(),true);assert.equal(root.hidden,false);panel.children[4].children[2].onclick();assert.equal(root.hidden,true);
 assert.equal(guide.open(true),true);panel.children[4].children[0].onclick();assert.equal(root.hidden,true);assert.equal(guide.open(),true);assert.equal(root.hidden,false);
 current=null;assert.equal(guide.open(),false);assert.equal(root.hidden,true);
});

test("every profession uses its real work commands and same-account reference",()=>{
 const flows={Farmer:["Plant","Water","Harvest"],Rancher:["FeedBeeColony","WaterBeeColony","CollectHoney"],Chef:["StartRecipe","FinishMeal","SetCafeOpen"],Craftsman:["GatherWood","StartCraft","FinishCraft"]};
 for(const [role,actions] of Object.entries(flows)){let index=0;for(const action of actions){const cmd={action,args:action==="SetCafeOpen"?[true]:[]};assert.equal(advanceAdventure(role,index,cmd,{status:"pending"}),index);index=advanceAdventure(role,index,cmd,{status:"confirmed"});}assert.equal(index,3,role);assert.equal(adventureReferenceRole({scope,profile:profile(role)}),role);assert.equal(adventureReferenceRole({scope:{...scope,account:"visitor"},profile:profile(role)}),null);}
 assert.equal(advanceAdventure("Rancher",1,{action:"CleanHive"},{status:"confirmed"}),2);
});
