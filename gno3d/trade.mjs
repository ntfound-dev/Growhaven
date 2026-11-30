import {SHOPS} from "./layout.mjs";
import {rect} from "./rooms.mjs";
export const SEED_PRICE=4,WHEAT_PRICE=6;
export function shopBounds(s){return rect(s.x,s.z,s.w,s.d)}
export function shopFront(s){return {x:s.x,z:s.z-s.d/2-.75}}
export function nearShop(s,x,z){const f=shopFront(s);return z<=s.z-s.d/2&&Math.hypot(x-f.x,z-f.z)<=1.55}
export function maxTrade(state,id){return id==="seed"?Math.floor(state.coins/SEED_PRICE):id==="produce"?state.wheat:0}
export function trade(state,id,amount,x,z){
 const shop=SHOPS.find(s=>s.id===id);
 if(!shop||!nearShop(shop,x,z))throw Error("Visit the correct shop counter");
 if(!Number.isSafeInteger(amount)||amount<1||amount>maxTrade(state,id))throw Error("Invalid quantity or insufficient balance");
 const s=structuredClone(state);
 if(id==="seed"){s.coins-=amount*SEED_PRICE;s.seeds+=amount;if(!Number.isSafeInteger(s.seeds))throw Error("Inventory limit exceeded")}
 else{s.wheat-=amount;s.coins+=amount*WHEAT_PRICE;if(!Number.isSafeInteger(s.coins))throw Error("Coin limit exceeded");if(!s.wheat)s.basketEquipped=false}
 return s;
}
