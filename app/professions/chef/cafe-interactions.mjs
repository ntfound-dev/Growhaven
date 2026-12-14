import {CAFE_DINING,CAFE_TERRACE} from "../../village/village-layout.mjs?v=workshop44";
import {chefRecipes} from "../../chain/production-v012-catalog.mjs";
// Local presentation only. No balances, transactions, product or recovery writes.
export function cafeInteractions(h){
 const points=[],add=(id,label,kind,tab,x,z,faceX,faceZ,extra={})=>points.push({id,label,kind,tab,facility:"well",x:h.x+x,z:h.z+z,yaw:Math.atan2(faceX-x,faceZ-z),...extra});
 for(const [i,x] of [-4.5,-3,-1.5].entries())add("stove"+i,"Stove "+(i+1),"cook","cook",i===0?-4.05:x,-3.30,x,-4.48,{slot:i});
 add("oven","Oven","bake","cook",-4.0,-2.85,-5.05,-2.85);
 add("sink","Sink","wash","cook",-3.85,-.95,-4.95,-.95);
 add("prep","Prep Table","chop","cook",-1.30,-2.10,-2.60,-2.10);
 add("coffee","Drinks Counter","brew","drinks",3.18,-3.40,4.48,-4.5);
 add("counter","Café","serve","food",2.0,-3.40,2.65,-4.48);
 add("fridge","Pantry","fridge","stock",3.50,-2.48,4.52,-2.48);
 for(const [i,z] of [-1.55,.23,2.01,3.79].entries())add("shelf"+i,"Pantry shelf "+(i+1),"stock","stock",4.17,z,5.28,z);
 add("crate","Pantry crates","stock","stock",3.85,4.25,2.85,4.25);
 const seats=(cx,z,outside,index)=>{
  for(const side of [-1,1]){
   const px=cx+side*1.87,seatX=cx+side*1.01;
   add((outside?"terrace":"dining")+index+"-"+side,outside?"Terrace chair":"Dining chair","sit","food",px,z,cx,z,{seatX:h.x+seatX,seatZ:h.z+z,seatY:.58,outside});
  }
 };
 for(const [i,z] of CAFE_DINING.rows.entries())seats(CAFE_DINING.x,z,false,i);
 for(const [i,x] of CAFE_TERRACE.tableX.entries())seats(x,h.front+CAFE_TERRACE.tableZ,true,i);
 return points;
}
export function nearestCafeInteraction(points,x,z,inside,walkable=()=>true){
 let best=null,distance=Infinity;
 for(const p of points){
  if(inside===!!p.outside||!walkable(p))continue;
  const d=Math.hypot(p.x-x,p.z-z);const reach=p.kind==="sit"?1.65:1.02;if(d<reach&&(!best||d<distance)){best=p;distance=d;}
 }
 return best;
}
export const cafeDuration=kind=>({cook:2500,bake:2200,wash:2100,chop:2300,brew:2400,serve:1800,fridge:2000,stock:1800,hammer:2500,forge:2500,saw:2400,assemble:2300,collect:1800,eat:2400,drink:2000}[kind]??1800);
export function cafeConfirmedMotion(command){
 if(command.action==="StartRecipe")return command.args[1]==="bread"?"bake":"cook";
 if(command.action==="FinishMeal")return "collect";
 if(command.action==="EatFood")return chefRecipes[command.args?.[0]]?.station==="drink"?"drink":"eat";
 if(command.action==="EatMeal")return "eat";
 if(command.action==="Recover")return ["water","milk"].includes(command.args[0])?"drink":["basicMeal","egg"].includes(command.args[0])?"eat":null;
 if(command.action==="ServeCafeTicket")return "serve";
 return null;
}
const recipeTarget=recipe=>{
 if(!recipe)return null;
 if(recipe.station==="oven")return {kind:"bake",pointId:"oven"};
 if(recipe.station==="prep")return {kind:"chop",pointId:"prep"};
 if(recipe.station==="drink")return {kind:"brew",pointId:"coffee"};
 return {kind:"cook",pointId:"stove"};
};
export function cafeProductionMotion(command,mealJobs=[]){
 const action=command?.action,args=command?.args??[];
 const slot=Number.isSafeInteger(args[0])&&args[0]>=0&&args[0]<6?args[0]:0;
 if(action==="StartRecipe"){
  const target=recipeTarget(chefRecipes[args[1]]);
  return target?{...target,slot}:null;
 }
 if(action==="FinishMeal"){
  const target=recipeTarget(chefRecipes[mealJobs[slot]?.item]);
  return {kind:"collect",pointId:target?.pointId??"counter",slot};
 }
 if(action==="ServeCafeTicket")return {kind:"serve",pointId:"counter",slot:0};
 if(action==="GatherKitchenWater")return {kind:"wash",pointId:"sink",slot:0};
 return null;
}

// Collision-checked local walking route for confirmed cooking, not an economic action.
export function planCafeWalk(start,target,h,walkable){
 const step=.30,limit=2200;
 const clear=(a,b)=>{const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.12));for(let i=1;i<=n;i++)if(!walkable(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return false;return true;};
 if(!walkable(target.x,target.z))return null;
 if(clear(start,target))return [target];
 const q=[{i:0,j:0,x:start.x,z:start.z,parent:-1}],seen=new Set(["0,0"]);
 for(let k=0;k<q.length&&k<limit;k++){
  const p=q[k];if(Math.hypot(p.x-target.x,p.z-target.z)<.52&&clear(p,target)){
   const route=[target];for(let i=k;i>0;i=q[i].parent)route.push({x:q[i].x,z:q[i].z});route.reverse();
   // Remove unnecessary waypoints, preserving collision clearance.
   const result=[];let from=start,i=0;while(i<route.length){let j=i;while(j+1<route.length&&clear(from,route[j+1]))j++;result.push(route[j]);from=route[j];i=j+1;}return result;
  }
  for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const i=p.i+di,j=p.j+dj,key=i+","+j,x=start.x+i*step,z=start.z+j*step;
   if(seen.has(key)||Math.abs(x-h.x)>=h.w/2-.4||Math.abs(z-h.z)>=h.d/2-.4||!clear(p,{x,z}))continue;
   seen.add(key);q.push({i,j,x,z,parent:k});
  }
 }
 return null;
}

// Outdoor chairs have a separate navigation area, not the indoor room bounds.
export function cafeSeatWalk(start,seat,h,walkable){
 if(seat.kind!=="sit")return null;
 const area=seat.outside?{x:h.x,z:h.z+h.front+CAFE_TERRACE.centerZ,w:14.5,d:7.6}:h;
 return planCafeWalk(start,seat,area,walkable);
}
