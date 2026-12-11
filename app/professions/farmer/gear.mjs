import {cropCount} from "./crops.mjs";
import {SHOPS} from "../../world/layout.mjs";
import {nearShop} from "../../market/shop-access.mjs";
export const GEAR=[
 {id:"hoe",name:"Field Hoe",price:18,group:"Tools",desc:"Prepare and sow crop rows 25% faster.",icon:"hoe"},
 {id:"sickle",name:"Steel Sickle",price:22,group:"Tools",desc:"Cut grass in 1.05 seconds instead of 1.65.",icon:"sickle"},
 {id:"axe",name:"Steel Axe",price:26,group:"Tools",desc:"Chop trees in 1.4 seconds instead of 2.2.",icon:"axe"},
 {id:"milkPail",name:"Milk Pail",price:20,group:"Tools",desc:"Unlock milking at the cattle shed.",icon:"pail"},
 {id:"wateringCan",name:"Copper Watering Can",price:30,group:"Upgrades",desc:"Carry 10 water charges instead of 6.",icon:"water"},
 {id:"basket",name:"Reinforced Basket",price:35,group:"Upgrades",desc:"Carry 24 crop, milk or egg units in total instead of 12.",icon:"basket"},
 {id:"feedBag",name:"Canvas Feed Bag",price:24,group:"Upgrades",desc:"Carry 24 grass instead of 12.",icon:"bag"}
];
export function normalizeGear(s,legacy=false){return Object.fromEntries(GEAR.map(i=>[i.id,s.gear?.[i.id]===true||(legacy&&i.id==="milkPail"&&s.gear==null)]))}
export const hasGear=(s,id)=>s.gear?.[id]===true;
export const waterCapacity=s=>hasGear(s,"wateringCan")?10:6;
export const basketCapacity=s=>hasGear(s,"basket")?24:12;
export const feedCapacity=s=>hasGear(s,"feedBag")?24:12;
export const produceCount=s=>cropCount(s)+(s.milk??0)+(s.eggs??0);
export const freeCarry=s=>Math.max(0,basketCapacity(s)-produceCount(s));
export const workRate=(s,a)=>a==="plant"&&hasGear(s,"hoe")?4/3:1;
export const natureDuration=(s,a)=>a==="mow"?(hasGear(s,"sickle")?1.05:1.65):a==="chop"?(hasGear(s,"axe")?1.4:2.2):a==="milk"?3:1.9;
export function buyGear(state,id,x,z){
 const shop=SHOPS.find(s=>s.id==="tools"),item=GEAR.find(i=>i.id===id);
 if(!shop||!nearShop(shop,x,z))throw Error("Visit the Tool Shed counter");
 if(!item)throw Error("Unknown equipment");
 if(hasGear(state,id))throw Error("Already owned");
 if(state.coins<item.price)throw Error("Not enough Coin");
 const s=structuredClone(state);s.gear=normalizeGear(s);s.coins-=item.price;s.gear[id]=true;return s
}
