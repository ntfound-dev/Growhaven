import {chefRecipes,workshopStockKeys} from "./production-v012-catalog.mjs";
// Exact fungible tradeItem and npcPrice mirror from the immutable V013 World.
// Fence NFT ownership is not a fungible fence balance; do not offer legacy fence.
const crops=Object.freeze({tomato:[6,5],cabbage:[5,8],carrot:[5,5],lettuce:[4,5],bellPepper:[6,7],pumpkin:[8,11],herbal:[5,0],coffee:[8,0],grass:[4,0],flower:[5,0],fiber:[6,0]});
export const v013CoinGoods=Object.freeze([...new Set(["wheat","corn","eggs","milk","fertilizer","vegetables","wood","tool","parts","furniture",...Object.keys(crops),...Object.keys(chefRecipes),"water",...workshopStockKeys,"hay","poultryFeed","cattleFeed","sugarSyrup","honey","beeswax","animalMedicine","henManure","cowManure","pesticide","cropMedicine","straw"])]);
const buy={stone:3,ironOre:5,leather:6,sugarSyrup:3,animalMedicine:4,pesticide:3,cropMedicine:4,seed:4,vegetableSeed:5,cornSeed:7,corn:9,wheat:8,eggs:7,milk:8,vegetables:6};
const sell={vegetables:4,wheat:6,corn:7,eggs:5,milk:6,wood:1,bread:15,breakfast:20,soup:17,tool:6,parts:4,furniture:10};
for(const [k,[seed,price]] of Object.entries(crops)){buy[k+"Seed"]=seed;if(price){sell[k]=price;buy[k]=price+2;}}
export const v013NpcBuy=Object.freeze(buy);
export const v013NpcSell=Object.freeze(sell);
// The immutable NPCQuote retains the legacy fungible fence price; V013
// crafting issues a property NFT instead. Never authorize an NFT sale here.
export function expectedV013NpcQuote(item){return {buy:v013NpcBuy[item]??0,sell:item==="fence"?4:v013NpcSell[item]??0};}
export function parseNpcQuote(raw){
 const m=/^\("v1\|(\d+)\|(\d+)" string\)$/.exec(String(raw).trim());if(!m)throw Error("Invalid NPC quote");
 const [buy,sell]=m.slice(1).map(Number);if(![buy,sell].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=100000))throw Error("Invalid NPC quote");
 return {buy,sell};
}
export function assertNpcPrice(item,buying,quote,expected){
 const price=(buying?v013NpcBuy:v013NpcSell)[item];
 if(!price||price!==(buying?quote?.buy:quote?.sell)||expected!==undefined&&expected!==price)throw Error("NPC price unavailable or changed. Refresh the shop.");
 return price;
}
