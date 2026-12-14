// Presentation routing; contract recipes and shared inventory stay authoritative.
import {estateRecipeAt} from "../../world/estate-landscape.mjs";
export function workshopRecipeAt(station,item,recipe,point,available=[]){
 if(!recipe)return false;
 if(station==="yard-saw")return !point&&item==="plank";
 if(station==="yard-fence")return !point&&item==="fence";
 return station===recipe.station&&estateRecipeAt(item,recipe,point,available);
}
export function workshopStockGroup(station,point){
 if(station==="materials"||station==="storage"&&point?.label==="Material warehouse")return "Materials & components";
 return station==="storage"?"Finished goods":null;
}
export function workshopJobHere(station,job,catalog,point,available){
 return !!job?.ready&&workshopRecipeAt(station,job.item,catalog[job.item],point,available);
}

// A wood trip produces two units. Cooldown remains authoritative on-chain.
export function canGatherTimber(business){return Number.isSafeInteger(business?.capacity)&&Number.isSafeInteger(business?.used)&&business.used>=0&&business.capacity-business.used>=2;}
