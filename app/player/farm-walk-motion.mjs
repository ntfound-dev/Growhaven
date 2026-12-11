import {approach,angleDelta} from "../ui/controls.mjs";

export function updateFarmWalk({body,legs,arms,speed,next,oldX,oldZ,elapsed,dt}){
  if(speed>.08)body.rotation.y+=angleDelta(body.rotation.y,Math.atan2(next.x-oldX,next.z-oldZ))*(1-Math.exp(-dt*14));
  elapsed+=dt*speed*2.8;const stride=Math.min(1,speed/4.8)*.65;
  for(let i=0;i<2;i++){const swing=Math.sin(elapsed+i*Math.PI)*stride;legs[i].rotation.x=approach(legs[i].rotation.x,swing,18,dt);arms[i].rotation.x=approach(arms[i].rotation.x,-swing*.7,18,dt);arms[i].rotation.z=approach(arms[i].rotation.z,0,18,dt)}
  body.rotation.x=approach(body.rotation.x,0,14,dt);body.position.y=approach(body.position.y,Math.abs(Math.sin(elapsed))*stride*.075+(speed<.08?.012*Math.sin(performance.now()*.0022):0),12,dt);
 return elapsed;
}
