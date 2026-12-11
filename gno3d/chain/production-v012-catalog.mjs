import {isModernSceneRealm} from "./scene-realm.mjs";
// Fixed V0.1.2 recipe mirror, based on production.gno, v01-kitchen.gno,
 // v01-workshop.gno and the deployed V0.1.2 tool overlay. The chain is authoritative.
const entry=(seconds,inputs,station,nft=false)=>Object.freeze({seconds,inputs:Object.freeze(inputs),station,nft});
const meal=(seconds,inputs,station="stove")=>entry(seconds,inputs,station);
export const chefRecipes=Object.freeze({
 bread:meal(45,{wheat:2},"oven"),breakfast:meal(60,{wheat:1,eggs:1,milk:1}),soup:meal(75,{vegetables:2,milk:1}),
 pancake:meal(60,{wheat:1,eggs:1,milk:1},"oven"),omelette:meal(55,{eggs:1,bellPepper:1}),
 tomatoSoup:meal(65,{tomato:1,milk:1}),cabbageRolls:meal(65,{cabbage:1,wheat:1}),carrotSoup:meal(65,{carrot:1,milk:1}),
 gardenSalad:meal(45,{lettuce:1,tomato:1,carrot:1},"prep"),stuffedPepper:meal(65,{bellPepper:1,corn:1}),
 pumpkinPie:meal(80,{pumpkin:1,wheat:1,eggs:1},"oven"),cornSoup:meal(65,{corn:1,milk:1}),
 pizza:meal(90,{wheat:1,tomato:1,bellPepper:1,milk:1},"oven"),sandwich:meal(45,{bread:1,lettuce:1,eggs:1},"prep"),
 mineralWater:meal(20,{water:1},"drink"),freshMilk:meal(20,{milk:1},"drink"),carrotJuice:meal(35,{carrot:1,water:1},"drink"),
 tomatoJuice:meal(35,{tomato:1,water:1},"drink"),vegetableSmoothie:meal(45,{lettuce:1,carrot:1,tomato:1},"drink"),
 pumpkinMilkshake:meal(45,{pumpkin:1,milk:1},"drink"),cornMilk:meal(40,{corn:1,milk:1},"drink"),
 herbalTea:meal(35,{herbal:1,water:1},"drink"),coffeeDrink:meal(45,{coffee:1,water:1},"drink"),honeyDrink:meal(35,{honey:1,water:1},"drink")
});
const craft=(seconds,inputs,station,nft=false)=>entry(seconds,inputs,station,nft);
const tool=(seconds,inputs,station="tools")=>craft(seconds,inputs,station,true);
const basicTool={plank:1,ironIngot:1,parts:1},bucket={ironIngot:1,leatherStrap:1,parts:1},spray={ironIngot:1,leatherStrap:1,parts:2},machine={plank:2,ironIngot:3,parts:4};
export const craftsmanRecipes=Object.freeze({
 tool:craft(60,{wood:3},"tools"),fence:craft(60,{wood:2},"saw"),parts:craft(60,{wood:2},"parts"),furniture:craft(60,{wood:3,parts:1},"furniture"),
 plank:craft(45,{wood:2},"saw"),ironIngot:craft(90,{ironOre:2,wood:1},"forge"),cloth:craft(60,{fiber:2},"parts"),leatherStrap:craft(45,{leather:1},"parts"),
 henTrough:craft(90,{plank:2,ironIngot:1,stone:2},"parts"),cowTrough:craft(90,{plank:2,ironIngot:1,stone:2},"parts"),cafeTable:craft(75,{plank:2,cloth:1,parts:1},"furniture"),
 hoe:tool(60,basicTool),sickle:tool(60,basicTool),hammer:tool(60,basicTool),saw:tool(60,basicTool),anvil:tool(90,{ironIngot:3,stone:2,parts:2},"forge"),
 wateringCan:tool(75,spray),sprayer:tool(75,spray),irrigationKit:tool(90,{plank:2,ironIngot:2,parts:2},"parts"),
 manureShovel:tool(60,basicTool),milkBucket:tool(60,bucket),eggBasket:tool(60,{plank:1,cloth:1,parts:1}),beeSmoker:tool(75,spray),
 honeyExtractor:tool(120,machine,"parts"),chefKnife:tool(60,basicTool),cookingPot:tool(60,basicTool),blender:tool(90,{plank:1,ironIngot:2,parts:2},"parts"),oven:tool(120,machine,"parts"),coffeeMachine:tool(120,machine,"parts")
});
export const kitchenStockKeys=Object.freeze(["water",...Object.keys(chefRecipes).filter(k=>!["bread","breakfast","soup"].includes(k))]);
export const workshopStockKeys=Object.freeze(["wood","parts","fiber","stone","ironOre","leather","plank","ironIngot","cloth","leatherStrap","henTrough","cowTrough","cafeTable"]);
export function recipeInputs(recipe,inventory){
 return Object.entries(recipe.inputs).map(([item,required])=>({item,required,owned:item==="vegetables"?(inventory.vegetables??0)+["tomato","cabbage","carrot","lettuce","bellPepper","pumpkin"].reduce((n,k)=>n+(inventory[k]??0),0):inventory[item]??0}));
}
export function collectProduction(role,item,slot,realm){const r=(role==="Chef"?chefRecipes:craftsmanRecipes)[item];if(!r)throw Error("Unknown product");return {action:role==="Chef"?"FinishMeal":isModernSceneRealm(realm)&&item==="fence"?"FinishFenceNFT":r.nft?"FinishFarmTool":"FinishCraft",args:[slot]};}
export function parseProductionStock(raw,role){
 const m=/^\("([^"\\]*)" string\)$/.exec(raw.trim());if(!m)throw Error("Invalid production inventory");
 const [version,...rows]=m[1].split("|"),keys=role==="Chef"?kitchenStockKeys:role==="Craftsman"?workshopStockKeys:null;
 if(!keys||version!=="v1")throw Error("Invalid production inventory");
 let nextWater=null;if(role==="Chef"){const s=rows.shift();if(!/^\d+$/.test(s)||!Number.isSafeInteger(Number(s)))throw Error("Invalid water cooldown");nextWater=Number(s);}
 if(rows.length!==keys.length)throw Error("Invalid production stock count");
 const stock={};for(let i=0;i<rows.length;i++){const [key,n,...extra]=rows[i].split(",");if(extra.length||key!==keys[i]||!/^\d+$/.test(n)||!Number.isSafeInteger(Number(n))||Number(n)>1000000000)throw Error("Invalid production stock");stock[key]=Number(n);}
 return {stock,nextWater};
}
