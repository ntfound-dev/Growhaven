import {CAFE_DINING,CAFE_TERRACE} from "./village-layout.mjs?v=cafe39";
// Local presentation only. No balances, transactions, product or recovery writes.
export function cafeInteractions(h){
 const points=[],add=(id,label,kind,tab,x,z,faceX,faceZ,extra={})=>points.push({id,label,kind,tab,x:h.x+x,z:h.z+z,yaw:Math.atan2(faceX-x,faceZ-z),...extra});
 for(const [i,x] of [-4.5,-3,-1.5].entries())add("stove"+i,"Stove "+(i+1),"cook","cook",x,-3.25,x,-4.48,{slot:i});
 add("oven","Oven","bake","cook",-4.0,-2.85,-5.05,-2.85);
 add("sink","Sink","wash","cook",-3.85,-.95,-4.95,-.95);
 add("prep","Prep table","chop","cook",-1.30,-2.10,-2.60,-2.10);
 add("coffee","Coffee machine","brew","drinks",3.18,-3.40,4.48,-4.5);
 add("counter","Service counter","serve","food",2.0,-3.40,2.65,-4.48);
 add("fridge","Refrigerator","fridge","stock",3.50,-2.48,4.52,-2.48);
 for(const [i,z] of [-1.55,.23,2.01,3.79].entries())add("shelf"+i,"Storage shelf "+(i+1),"stock","stock",4.17,z,5.28,z);
 add("crate","Storage crates","stock","stock",3.85,4.25,2.85,4.25);
 const seats=(cx,z,outside,index)=>{
  for(const side of [-1,1]){
   const px=cx+side*1.87,seatX=cx+side*1.01;
   add((outside?"terrace":"dining")+index+"-"+side,outside?"Terrace chair":"Dining chair","sit","food",px,z,cx,z,{seatX:h.x+seatX,seatZ:h.z+z,seatY:outside?.08:.12,outside});
  }
 };
 for(const [i,z] of CAFE_DINING.rows.entries())seats(CAFE_DINING.x,z,false,i);
 for(const [i,x] of CAFE_TERRACE.tableX.entries())seats(x,h.front+CAFE_TERRACE.tableZ,true,i);
 return points;
}
export function nearestCafeInteraction(points,x,z,inside,walkable=()=>true){
 let best=null,distance=1.02;
 for(const p of points){
  if(inside===!!p.outside||!walkable(p))continue;
  const d=Math.hypot(p.x-x,p.z-z);if(d<distance){best=p;distance=d;}
 }
 return best;
}
export const cafeDuration=kind=>({cook:2500,bake:2200,wash:2100,chop:2300,brew:2400,serve:1800,fridge:2000,stock:1800,collect:1800,eat:2400,drink:2000}[kind]??1800);
export function cafeConfirmedMotion(command){
 if(command.action==="StartRecipe")return command.args[1]==="bread"?"bake":"cook";
 if(command.action==="FinishMeal")return "collect";
 if(command.action==="EatFood"||command.action==="EatMeal")return "eat";
 if(command.action==="Recover")return ["water","milk"].includes(command.args[0])?"drink":["basicMeal","egg"].includes(command.args[0])?"eat":null;
 return null;
}
