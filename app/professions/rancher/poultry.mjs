import {COOP} from "../../world/layout.mjs";
import {rect} from "../../world/rooms.mjs";
import {freeCarry} from "../farmer/gear.mjs";
export const EGG_DELAY=30000,EGG_YIELD=2,FEED_PRICE=2,EGG_BUY=7,EGG_SELL=5;
export const MEALS={bread:{name:"Fresh bread",price:5,duration:60000,speed:1.10},stew:{name:"Farmhouse stew",price:9,duration:90000,speed:1.20}};
export const CHICKEN_FEED={x:-6.7,z:16.95},NEST={x:-3.25,z:17.7};
const valid=v=>Number.isSafeInteger(v)&&v>=0;
export function normalizePoultry(s){const v=s.poultry??{};return {feed:valid(v.feed)?v.feed:3,fedAt:valid(v.fedAt)?v.fedAt:0,collectedAt:valid(v.collectedAt)?v.collectedAt:0}}
export function normalizeMeal(s){const m=s.meal??{};return {id:Object.hasOwn(MEALS,m.id)?m.id:null,until:valid(m.until)?m.until:0}}
export const mealSpeed=(s,now)=>s.meal?.until>now&&Object.hasOwn(MEALS,s.meal.id)?MEALS[s.meal.id].speed:1;
export const eggReady=(s,now)=>s.poultry.fedAt>0&&s.poultry.collectedAt<s.poultry.fedAt&&now-s.poultry.fedAt>=EGG_DELAY;
export const canFeedHens=s=>s.poultry.feed>0&&(!s.poultry.fedAt||s.poultry.collectedAt>=s.poultry.fedAt);
export function poultryAction(state,action,now=Date.now()){
 const s=structuredClone(state);s.poultry=normalizePoultry(s);
 if(action==="feedHens"){if(!canFeedHens(s))throw Error("Need feed or collect the current eggs first");s.poultry.feed--;s.poultry.fedAt=now;return s}
 if(action==="collectEggs"){if(!eggReady(s,now))throw Error("Eggs are not ready");if(freeCarry(s)<EGG_YIELD)throw Error("Basket full · store or sell produce");s.eggs=(s.eggs??0)+EGG_YIELD;s.poultry.collectedAt=now;s.basketEquipped=true;return s}
 throw Error("Unknown poultry action")
}
export function coopColliders(){return [rect(-8,18,.22,5),rect(-2,18,.22,5),rect(-5,20.5,6,.22),rect(-7,15.5,2,.22),rect(-3,15.5,2,.22),rect(-3.35,19.5,2.3,1.3),rect(-6.7,17.8,.6,.65)]}
export function inCoop(x,z){return x>-8&&x<-2&&z>15.5&&z<20.5}
export function henPose(i,t,feeding=false){
 const a=t*(.40+i*.045)+i*2.3;
 const x=feeding?-6.55+i*.32:-5.15+Math.cos(a)*1.4,z=feeding?18.45:18.4+Math.sin(a)*.65;
 return {x,z,yaw:feeding?Math.PI:Math.atan2(-Math.sin(a)*1.4,Math.cos(a)*.65),peck:feeding||Math.sin(a*3+i)>.72,bob:.025*Math.sin(t*9+i)}
}
