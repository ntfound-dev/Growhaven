import {approach,angleDelta} from "../ui/controls.mjs";

export function updateFarmWalk({body,legs,arms,knees,elbows,facing=body,speed,next,oldX,oldZ,elapsed,dt}){
  if(speed>.08)facing.rotation.y+=angleDelta(facing.rotation.y,Math.atan2(next.x-oldX,next.z-oldZ))*(1-Math.exp(-dt*14));
  elapsed+=Math.min(.4,Math.hypot(next.x-oldX,next.z-oldZ))*3.65;
  const run=Math.min(1,speed/4.8),stride=Math.sqrt(run)*.68;
  for(let i=0;i<2;i++){
   const phase=elapsed+i*Math.PI,swing=Math.sin(phase)*stride;
   const lift=Math.max(0,-Math.cos(phase))*stride*.84;
   legs[i].rotation.x=approach(legs[i].rotation.x,swing-lift*.46,24,dt);
   knees[i].rotation.x=approach(knees[i].rotation.x,lift,24,dt);
   elbows[i].rotation.x=approach(elbows[i].rotation.x,-.09-run*.54,16,dt);
   arms[i].rotation.x=approach(arms[i].rotation.x,-swing*.78,20,dt);
   arms[i].rotation.z=approach(arms[i].rotation.z,(i?1:-1)*.06,18,dt);
  }
  body.rotation.x=approach(body.rotation.x,.085*run,14,dt);
  body.position.y=approach(body.position.y,-.045-.065*run*Math.sin(elapsed)**2+.008*Math.sin(performance.now()*.0022),16,dt);
 return elapsed;
}
