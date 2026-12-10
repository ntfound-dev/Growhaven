// V015 gameplay compatibility boundary. Pure unsigned payloads; neither
// the production realm registry nor delegated session policy is changed.
import {WORLD_V015_REALM,candidateReleaseReady} from "./onboarding-v015.mjs";
import {WORLD_V013_REALM,validAddress} from "./gno-rpc.mjs";
import {worldCall} from "./world-contract.mjs";
import {farmerV01Call,farmerV01ActionAllowed} from "./farmer-v01-contract.mjs";
import {rancherV01Call,rancherV01ActionAllowed} from "./rancher-v01-contract.mjs";
import {chefV01Call,chefV01ActionAllowed} from "./chef-v01-contract.mjs";
import {craftsmanV01Call,craftsmanV01ActionAllowed} from "./craftsman-v01-contract.mjs";
const roles=new Set(["Farmer","Rancher","Chef","Craftsman"]);
const policies={
 Farmer:[farmerV01ActionAllowed,farmerV01Call],
 Rancher:[rancherV01ActionAllowed,rancherV01Call],
 Chef:[chefV01ActionAllowed,chefV01Call],
 Craftsman:[craftsmanV01ActionAllowed,craftsmanV01Call]
};
const shared=new Set(["Recover","EatFood","EatMeal","Leisure","BuySupply","SellProduce","CreateOrder","AcceptOrder","DeliverOrder","CancelOrder","ExpireOrder","CreateBarter","AcceptBarter","CancelBarter","ExpireBarter","ReleaseAcceptance","UpgradeWarehouse","DiscardStock","CompleteQuest","SetVisitPermission","BuyCafeMeal","DineAtCafe","BuyWorkshopRepair","CreateWorkshopOrder","EquipProfessionalTool","UnequipProfessionalTool"]);
const management={
 Farmer:new Set(["InstallFenceNFT","RemoveFenceNFT","FinishFenceNFT","RepairFarmTool","ExpandLand"]),
 Rancher:new Set(["BuyBreedingMale","StartLivestockBreeding","FinishLivestockBreeding","RenewQueen","UnassignColony","AssignColony","SplitColony","BuyBeehive","BuyBeeColony","BuyRanchExpansion"]),
 Chef:new Set(["SetCafeOpen","SetCafeMenu","QueueCafeNPC"]),
 Craftsman:new Set(["SetWorkshopRepairPrice"])
};
// These are maintenance of owned household goods, not a second profession.
// Reuse existing validation, but only on explicitly enumerated ABI actions.
export function gameplayV015Allowed(profession,command){
 const role=profession?.role,action=command?.action;
 if(profession?.state!=="CLAIMED"||profession.claimed!==true||!roles.has(role)||!Array.isArray(command?.args))return false;
 if(shared.has(action)||management[role].has(action))return true;
 if(action==="GatherKitchenWater"&&role!=="Chef"&&role!=="Rancher")return false;
 return policies[role][0](action);
}
export function gameplayV015Call({account,profession,command,readiness}={}){
 if(!candidateReleaseReady(readiness)||!validAddress(account))throw Error("Verified V0.1.5 release required");
 if(!gameplayV015Allowed(profession,command))throw Error("Action unavailable for your permanent profession");
 const action=command.action;
 // Existing role-specific builders already accept an explicit new realm.
 if(action==="EatFood")return chefV01Call(account,WORLD_V015_REALM,command);
 if(action==="Recover")return farmerV01Call(account,WORLD_V015_REALM,command);
 if(!shared.has(action)&&!management[profession.role].has(action))return policies[profession.role][1](account,WORLD_V015_REALM,command);
 // Validate inherited ABI shape locally. No RPC or signing against V013.
 const tx=worldCall(account,WORLD_V013_REALM,command);
 if(tx.messages?.length!==1)throw Error("Unexpected inherited command");
 const message=tx.messages[0],value=message.value;
 if(message.type!=="/vm.m_call"||value.caller!==account||value.pkg_path!==WORLD_V013_REALM||value.func!==action||value.send!=="")throw Error("Unexpected inherited payload");
 return {messages:[{type:message.type,value:{...value,pkg_path:WORLD_V015_REALM}}]};
}
