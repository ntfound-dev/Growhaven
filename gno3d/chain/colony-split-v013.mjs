import {isModernSceneRealm} from "./scene-realm.mjs";
import {createRpc,validAddress,WORLD_V013_REALM} from "./gno-rpc.mjs";
import {parseRanchCapacity} from "./ranch-estate-v013.mjs";
import {parseListing} from "./nft-contract.mjs";
export function colonySplitEligible(status){
 return !!status&&!status.ready&&!status.wax&&!status.sick&&status.health>=80&&status.strength>=80&&status.population>=1600&&status.hunger<=35&&status.thirst<=35;
}
export async function readColonySplit(scope,slots,assets,coins,rpc=createRpc()){
 if(!isModernSceneRealm(scope?.realm)||!validAddress(scope.account)||!Array.isArray(slots)||slots.length>24||!Array.isArray(assets)||!Number.isSafeInteger(coins)||coins<0)throw Error("Invalid colony split scope");
 const capacity=parseRanchCapacity(await rpc.queryRealm(scope.realm,"RanchEstateCapacity",scope.account)).find(c=>c.kind==="apiaryLand");
 const colonies=assets.filter(a=>a.kind==="beeColony");
 if(!capacity||capacity.used!==Math.max(colonies.length,slots.length))throw Error("Apiary capacity changed. Refresh.");
 const parents=slots.filter(s=>s.colony&&colonySplitEligible(s.status)&&colonies.some(a=>a.id===s.colony&&a.price===0&&a.ready===0)).map(s=>s.colony);
 if(coins<10||colonies.length>=capacity.capacity||!parents.length)return {parents:[],hives:[]};
 const candidates=slots.filter(s=>!s.colony);
 const listings=await Promise.all(candidates.map(async s=>{try{const l=parseListing("Property",s.hive,await rpc.queryRealm(scope.realm,"PropertyListing",s.hive),scope.realm);return l?.owner===scope.account&&l.kind==="beehive"&&l.price===0?s.hive:null;}catch{return null;}}));
 return {parents,hives:listings.filter(Boolean)};
}
