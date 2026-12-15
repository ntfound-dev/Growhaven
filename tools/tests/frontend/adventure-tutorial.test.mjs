import test from "node:test";
import assert from "node:assert/strict";
import {legacyTutorialState,adventureContext,advanceAdventure} from "../../../app/ui/adventure-tutorial.mjs";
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
