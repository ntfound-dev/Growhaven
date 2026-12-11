import test from "node:test";
import assert from "node:assert/strict";
import {parseBreeding,parseGrowth,breedingEligible} from "../../../../../app/professions/rancher/live-ranch.mjs";
import {worldCall} from "../../../../../app/chain/world-contract.mjs";
import {WORLD_V013_REALM} from "../../../../../app/chain/gno-rpc.mjs";
import {v012SessionActionAllowed} from "../../../../../app/chain/gameplay-session.mjs";
const owner="g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec",raw=s=>"("+JSON.stringify(s)+" string)";
test("breeding state and sex/growth are authoritative",()=>{assert.deepEqual(parseBreeding(raw("v1|1,2,100|0,0,0"),"hen"),{mother:1,father:2,ready:100});assert.throws(()=>parseBreeding(raw("v1|1,1,100|0,0,0"),"hen"));const growth=parseGrowth(raw("v1|female|adult|0|0|0"));const a={growth,price:0,ready:0,status:{health:100,hunger:20,thirst:20,cleanliness:100,sick:false,ready:0,manure:0}};assert.equal(breedingEligible(a,100,"hen"),true);assert.equal(breedingEligible({...a,growth:{...growth,stage:"juvenile"}},100,"hen"),false);});
test("ranch investment writes remain manual and scoped",()=>{for(const [action,args] of [["StartLivestockBreeding",[1,2]],["BuyBreedingMale",["cow"]],["FinishLivestockBreeding",["hen"]],["RenewQueen",[3]],["BuyBeehive",[]],["AssignColony",[3,4]],["BuyRanchExpansion",["apiaryLand"]]]){const v=worldCall(owner,WORLD_V013_REALM,{action,args}).messages[0].value;assert.equal(v.pkg_path,WORLD_V013_REALM);assert.equal(v.func,action);assert.equal(v012SessionActionAllowed(action),false);}assert.throws(()=>worldCall(owner,WORLD_V013_REALM,{action:"StartLivestockBreeding",args:[1,1]}));});
