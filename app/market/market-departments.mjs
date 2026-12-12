import {chefRecipes} from "../chain/production-v012-catalog.mjs";
export const MARKET_DEPARTMENTS=Object.freeze([
 {id:"farmer",label:"Farmer",color:0x78904f},
 {id:"rancher",label:"Rancher",color:0xb38b52},
 {id:"chef",label:"Chef",color:0xb67751},
 {id:"craftsman",label:"Craftsman",color:0x73877c},
 {id:"daily",label:"Daily Needs",color:0xc29a59}
].map(Object.freeze));
const produce=new Set(["wheat","corn","vegetables","tomato","cabbage","carrot","lettuce","bellPepper","pumpkin","herbal","coffee","eggs","milk","honey"]);
const groups={
 farmer:new Set(["fertilizer","pesticide","cropMedicine","tool","grass","fiber","flower","straw"]),
 rancher:new Set(["corn","wheat","grass","hay","poultryFeed","cattleFeed","sugarSyrup","animalMedicine","eggs","milk","honey","beeswax","henManure","cowManure"]),
 craftsman:new Set(["wood","stone","ironOre","leather","fiber","plank","ironIngot","cloth","leatherStrap","parts","tool","furniture","beeswax"]),
 daily:new Set(["water","bread","breakfast","soup",...Object.keys(chefRecipes)])
};
// Overlapping departments are filters, not price or permission rules.
export function inMarketDepartment(item,id){
 if(id==="all")return true;
 if(id==="farmer")return /seed$/i.test(item)||produce.has(item)&&!["eggs","milk","honey"].includes(item)||groups.farmer.has(item);
 if(id==="chef")return produce.has(item)||groups.daily.has(item);
 return groups[id]?.has(item)??false;
}
