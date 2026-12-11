import {CROPS,VEGETABLES} from "../professions/farmer/crops.mjs";
import {SHOPS} from "../world/layout.mjs";
import {rect} from "../world/rooms.mjs";
import {MILK_PRICE} from "../professions/rancher/cattle.mjs";
import {FEED_PRICE,EGG_BUY,EGG_SELL,MEALS,normalizePoultry} from "../professions/rancher/poultry.mjs";
import {freeCarry,produceCount} from "../professions/farmer/gear.mjs";
export const SEED_PRICE=4,WHEAT_PRICE=6;
export function shopBounds(s){return rect(s.x,s.z,s.w,s.d)}
export function shopFront(s){return {x:s.x,z:s.z-s.d/2-.75}}
export function nearShop(s,x,z){const f=shopFront(s);return z<=s.z-s.d/2&&Math.hypot(x-f.x,z-f.z)<=1.55}
export function offer(id,item){
 const c=VEGETABLES.map(k=>CROPS[k]).find(c=>id==="seed"?c.seedKey===item:id==="produce"&&c.id===item);
 if(c)return {name:c.name+(id==="seed"?" seeds":""),price:id==="seed"?c.seedPrice:c.sellPrice,buy:id==="seed"};
 if(id==="seed"&&item==="seeds")return {name:"Wheat seeds",price:SEED_PRICE,buy:true};
 if(id==="produce"&&item==="wheat")return {name:"Harvested wheat",price:WHEAT_PRICE,buy:false};
 if(id==="produce"&&item==="milk")return {name:"Fresh milk",price:MILK_PRICE,buy:false};
 if(id==="poultry"&&item==="feed")return {name:"Chicken feed",price:FEED_PRICE,buy:true};
 if(id==="poultry"&&item==="buyEggs")return {name:"Fresh eggs",price:EGG_BUY,buy:true};
 if(id==="poultry"&&item==="sellEggs")return {name:"Your farm eggs",price:EGG_SELL,buy:false};
 if(id==="cafe"&&Object.hasOwn(MEALS,item))return {...MEALS[item],buy:true,meal:true};
 return null;
}
export function maxTrade(state,id,item=id==="seed"?"seeds":"wheat"){
 const o=offer(id,item);if(!o)return 0;
 if(o.buy){const max=Math.floor(state.coins/o.price);return o.meal?Math.min(1,max):item==="buyEggs"?Math.min(max,freeCarry(state)):max}
 return state[item==="sellEggs"?"eggs":item]??0;
}
export function trade(state,id,amount,x,z,item=id==="seed"?"seeds":"wheat",now=Date.now()){
 const shop=SHOPS.find(s=>s.id===id),o=offer(id,item);
 if(!shop||!nearShop(shop,x,z))throw Error("Visit the correct shop counter");
 if(!o||!Number.isSafeInteger(amount)||amount<1||amount>maxTrade(state,id,item))throw Error("Invalid quantity or insufficient balance");
 const s=structuredClone(state);
 if(o.buy){s.coins-=amount*o.price;
  if(o.meal)s.meal={id:item,until:now+o.duration};
  else if(item==="feed"){s.poultry=normalizePoultry(s);s.poultry.feed+=amount;if(!Number.isSafeInteger(s.poultry.feed))throw Error("Inventory limit exceeded")}
  else {const k=item==="buyEggs"?"eggs":item;s[k]=(s[k]??0)+amount;if(!Number.isSafeInteger(s[k]))throw Error("Inventory limit exceeded");if(k==="eggs")s.basketEquipped=true}
 }else{const k=item==="sellEggs"?"eggs":item;s[k]-=amount;s.coins+=amount*o.price;if(!Number.isSafeInteger(s.coins))throw Error("Coin limit exceeded");if(!produceCount(s))s.basketEquipped=false}
 return s;
}
