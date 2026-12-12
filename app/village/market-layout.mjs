import {rect,roomWalls} from "../world/rooms.mjs";
import {MARKET_DEPARTMENTS} from "../market/market-departments.mjs";
export const MARKET_HALL=Object.freeze({stationX:-7,stationZ:-8.5,width:10.4,depth:8.2,doorWidth:3.2,approachGap:1.0});
export const MARKET_STALLS=Object.freeze([...MARKET_DEPARTMENTS,{id:"services",label:"Sell & Services",color:0x94744f}].map((d,i)=>Object.freeze({...d,x:i%2===0?-3.45:3.45,z:-2.65+Math.floor(i/2)*2.5,w:2.65,d:1.95})));
export function marketStation(s,scale){return Object.freeze({...s,name:"Market Hall",x:MARKET_HALL.stationX,z:MARKET_HALL.stationZ,marketHall:true});}
export function marketRoom(s,scale=2.4){return {x:s.x*scale,z:s.z*scale,w:MARKET_HALL.width,d:MARKET_HALL.depth,front:MARKET_HALL.depth/2,doorW:MARKET_HALL.doorWidth,progress:1};}
export function marketApproach(s,scale=2.4){const h=marketRoom(s,scale);return {x:h.x,z:h.z+h.front+MARKET_HALL.approachGap};}
export function marketCourt(s,scale=2.4){const h=marketRoom(s,scale);return {x:h.x,z:h.z+.8,w:h.w+.8,d:h.d+2.6};}
export function marketCollision(h){return [...roomWalls(h),...MARKET_STALLS.map(s=>rect(h.x+s.x,h.z+s.z,s.w,s.d))];}
export function marketCamera(h,x,z,aspect){return {x:x*.78+h.x*.22,z:z*.80+h.z*.20-.2,lookY:.8,y:aspect<.8?11:9,offsetZ:aspect<.8?11:9};}
