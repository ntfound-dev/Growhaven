// Pure, deterministic input math; shared by the browser and Node tests.
export function stick(dx,dy,radius,dead=.12){
 if(!(radius>0))return {x:0,y:0};
 const length=Math.hypot(dx,dy),m=Math.min(1,length/radius);
 if(m<=dead||length===0)return {x:0,y:0};
 const power=(m-dead)/(1-dead);
 return {x:dx/length*power,y:dy/length*power};
}
export function approach(current,target,rate,dt){return target+(current-target)*Math.exp(-rate*dt)}
export function angleDelta(a,b){return Math.atan2(Math.sin(b-a),Math.cos(b-a))}
export function worldInput(x,y,yaw){
 const len=Math.max(1,Math.hypot(x,y));x/=len;y/=len;
 return {x:x*Math.cos(yaw)+y*Math.sin(yaw),z:-x*Math.sin(yaw)+y*Math.cos(yaw)};
}
