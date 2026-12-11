// V0.1 Farmer ABI candidate; deliberately not wired to the deployed World Full.
// The final realm must be explicitly supplied from the future release manifest.
// This module constructs unsigned gameplay calls only. No grant or broadcast.
import {validAddress,validRealm,WORLD_FULL_REALM,WORLD_REALM} from "./gno-rpc.mjs";
const kinds=new Set(["wheat","corn","vegetables","tomato","cabbage","carrot","lettuce","bellPepper","pumpkin","herbal","coffee","grass","flower","fiber"]);
const plotActions=new Set(["Plant","Water","Harvest","FertilizeWheat","HarvestWheatWithStraw"]);
const batchActions=new Set(["PlantBatch","WaterBatch","HarvestBatch","FertilizeWheatBatch"]);
const commercialActions=new Set(["PlantCorn","PlantVegetables","WaterFarmerCrop","FertilizeCorn","FertilizeVegetables","HarvestCorn","HarvestVegetables"]);
const commercialBatch=new Set(["WaterFarmerBatch","FertilizeFarmerBatch","HarvestFarmerBatch"]);
const recovery=new Set(["rest","sleep","water","basicMeal","egg","milk"]);
const integer=(n,min,max)=>{if(typeof n==="string"&&/^\d+$/.test(n))n=Number(n);if(!Number.isSafeInteger(n)||n<min||n>max)throw Error("Invalid Farmer integer");return n;};
const batch=(n,cap)=>{n=integer(n,1,(1<<cap)-1);if(n.toString(2).replace(/0/g,"").length>3)throw Error("Farmer batch limit");return n;};
export function farmerV01ActionAllowed(action){
 return plotActions.has(action)||batchActions.has(action)||commercialActions.has(action)||commercialBatch.has(action)||["PlantLandCrop","PlantLandCropBatch","PlantNamedCrop","PlantFarmerBatch","SprayCrop","TreatCrop","RefillWater","Recover"].includes(action);
}
export function farmerV01Call(account,realm,command){
 if(!validAddress(account)||!validRealm(realm)||realm===WORLD_REALM||realm===WORLD_FULL_REALM||!realm.startsWith(WORLD_FULL_REALM.slice(0,WORLD_FULL_REALM.lastIndexOf("/")+1)))throw Error("Explicit new Growhaven realm required");
 const {action,args}=command??{};
 if(!farmerV01ActionAllowed(action)||!Array.isArray(args))throw Error("Manual approval required");
 let values;
 if(plotActions.has(action)||commercialActions.has(action)){if(args.length!==1)throw Error("Invalid slot");values=[integer(args[0],0,plotActions.has(action)?23:5)];}
 else if(batchActions.has(action)||commercialBatch.has(action)){if(args.length!==1)throw Error("Invalid batch");values=[batch(args[0],batchActions.has(action)?24:6)];}
 else if(action==="PlantLandCrop"||action==="PlantNamedCrop"){if(args.length!==2||!kinds.has(args[1])||(action==="PlantNamedCrop"&&["wheat","corn","vegetables"].includes(args[1])))throw Error("Invalid crop");values=[integer(args[0],0,action==="PlantLandCrop"?23:5),args[1]];}
 else if(action==="PlantLandCropBatch"||action==="PlantFarmerBatch"){if(args.length!==2||!kinds.has(args[0])||(action==="PlantFarmerBatch"&&args[0]==="wheat"))throw Error("Invalid crop batch");values=[args[0],batch(args[1],action==="PlantLandCropBatch"?24:6)];}
 else if(action==="SprayCrop"||action==="TreatCrop"){if(args.length!==2||!["land","wheat","commercial"].includes(args[0]))throw Error("Invalid treatment area");values=[args[0],integer(args[1],0,args[0]==="commercial"?5:23)];}
 else if(action==="Recover"){if(args.length!==1||!recovery.has(args[0]))throw Error("Invalid recovery");values=args;}
 else {if(args.length!==0)throw Error("Unexpected arguments");values=[];}
 return {messages:[{type:"/vm.m_call",value:{caller:account,send:"",pkg_path:realm,func:action,args:values.map(String)}}]};
}
