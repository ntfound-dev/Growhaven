// Unsigned V0.1 Chef gameplay candidate; no live wallet grant or broadcast.
import {validAddress,validRealm,WORLD_FULL_REALM,WORLD_REALM} from "./gno-rpc.mjs";
const meals=new Set(["breakfast","bread","soup","pancake","omelette","tomatoSoup","cabbageRolls","carrotSoup","gardenSalad","stuffedPepper","pumpkinPie","cornSoup","pizza","sandwich","mineralWater","freshMilk","carrotJuice","tomatoJuice","vegetableSmoothie","pumpkinMilkshake","cornMilk","herbalTea","coffeeDrink","honeyDrink"]);
const actions=new Set(["GatherKitchenWater","StartRecipe","StartRecipeBatch","FinishMeal","FinishMealBatch","EatFood","ServeCafeTicket","CancelCafeTicket"]);
const integer=(n,min,max)=>{if(typeof n==="string"&&/^\d+$/.test(n))n=Number(n);if(!Number.isSafeInteger(n)||n<min||n>max)throw Error("Invalid Chef integer");return n;};
const mask=n=>{n=integer(n,1,63);if(n.toString(2).replace(/0/g,"").length>3)throw Error("Chef batch limit");return n;};
export const chefV01ActionAllowed=action=>actions.has(action);
export function chefV01Call(account,realm,command){
 if(!validAddress(account)||!validRealm(realm)||realm===WORLD_REALM||realm===WORLD_FULL_REALM||!realm.startsWith(WORLD_FULL_REALM.slice(0,WORLD_FULL_REALM.lastIndexOf("/")+1)))throw Error("Explicit new Growhaven realm required");
 const {action,args}=command??{};if(!chefV01ActionAllowed(action)||!Array.isArray(args))throw Error("Manual approval required");
 let values;
 if(action==="GatherKitchenWater"){if(args.length)throw Error("Unexpected arguments");values=[];}
 else if(action==="StartRecipe"){if(args.length!==2||!meals.has(args[1]))throw Error("Invalid recipe");values=[integer(args[0],0,5),args[1]];}
 else if(action==="StartRecipeBatch"){if(args.length!==2||!meals.has(args[0]))throw Error("Invalid recipe batch");values=[args[0],mask(args[1])];}
 else if(action==="EatFood"){if(args.length!==1||!meals.has(args[0]))throw Error("Invalid food");values=args;}
 else{if(args.length!==1)throw Error("Invalid action arguments");values=[action==="FinishMealBatch"?mask(args[0]):action==="FinishMeal"?integer(args[0],0,5):integer(args[0],1,1000000000)];}
 return {messages:[{type:"/vm.m_call",value:{caller:account,send:"",pkg_path:realm,func:action,args:values.map(String)}}]};
}
