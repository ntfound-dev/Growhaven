// Unsigned candidate for the new realm; not a live Adena authorization.
import {validAddress,validRealm,WORLD_FULL_REALM,WORLD_REALM} from "./gno-rpc.mjs";
const tools=new Set(["hoe","sickle","wateringCan","sprayer","irrigationKit","manureShovel","milkBucket","eggBasket","beeSmoker","honeyExtractor","chefKnife","cookingPot","oven","blender","coffeeMachine","hammer","saw","anvil"]);
const installations=new Set(["henTrough","cowTrough","cafeTable"]);
const goods=new Set(["tool","fence","parts","furniture","plank","ironIngot","cloth","leatherStrap",...installations]);
const actions=new Set(["GatherWood","StartCraft","FinishCraft","StartCraftBatch","FinishCraftBatch","FinishFarmTool","InstallWorkshopItem","RemoveWorkshopItem","PlaceDecorationAt","RemoveDecorationAt"]);
const integer=(n,min,max)=>{if(typeof n==="string"&&/^\d+$/.test(n))n=Number(n);if(!Number.isSafeInteger(n)||n<min||n>max)throw Error("Invalid Craftsman integer");return n;};
const mask=n=>{n=integer(n,1,63);if(n.toString(2).replace(/0/g,"").length>3)throw Error("Craftsman batch limit");return n;};
export const craftsmanV01ActionAllowed=action=>actions.has(action);
export function craftsmanV01Call(account,realm,command){
 if(!validAddress(account)||!validRealm(realm)||realm===WORLD_REALM||realm===WORLD_FULL_REALM||!realm.startsWith(WORLD_FULL_REALM.slice(0,WORLD_FULL_REALM.lastIndexOf("/")+1)))throw Error("Explicit new Growhaven realm required");
 const {action,args}=command??{};if(!craftsmanV01ActionAllowed(action)||!Array.isArray(args))throw Error("Manual approval required");
 let values;
 if(action==="GatherWood"){if(args.length)throw Error("Unexpected arguments");values=[];}
 else if(action==="StartCraft"){if(args.length!==2||(!goods.has(args[1])&&!tools.has(args[1])))throw Error("Invalid craft recipe");values=[integer(args[0],0,5),args[1]];}
 else if(action==="StartCraftBatch"){if(args.length!==2||!goods.has(args[0]))throw Error("Invalid craft batch");values=[args[0],mask(args[1])];}
 else if(action==="InstallWorkshopItem"||action==="RemoveWorkshopItem"){if(args.length!==1||!installations.has(args[0]))throw Error("Invalid installation");values=args;}
 else if(action==="PlaceDecorationAt"||action==="RemoveDecorationAt"){if(args.length!==2||!["fence","furniture"].includes(args[0]))throw Error("Invalid decoration");values=[args[0],integer(args[1],0,args[0]==="fence"?11:5)];}
 else {if(args.length!==1)throw Error("Invalid craft arguments");values=[action==="FinishCraftBatch"?mask(args[0]):integer(args[0],0,5)];}
 return {messages:[{type:"/vm.m_call",value:{caller:account,send:"",pkg_path:realm,func:action,args:values.map(String)}}]};
}
