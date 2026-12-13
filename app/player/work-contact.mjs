// One scoop and release per half second. The marker advances only
// after the throwing hand has left the pouch.
export function scatterMarker(seconds){return Math.floor(seconds*2-.38);}
export function createScatterGrip(T,{body,reach}){
 const point=new T.Vector3(),target=new T.Vector3(),orientation=new T.Quaternion();
 return (pouch,seconds,weight)=>{
  reach(0,body.localToWorld(point.set(-.115,.91,.24)),weight);
  pouch.parent.getWorldQuaternion(pouch.quaternion).invert();
  pouch.quaternion.multiply(body.getWorldQuaternion(orientation));
  pouch.localToWorld(point.set(.08,.10,.07));
  const swing=.5-.5*Math.cos(seconds*Math.PI*4);
  body.localToWorld(target.set(.32,.79,.39));
  point.lerp(target,swing);
  point.y+=.105*Math.sin(Math.PI*swing);
  reach(1,point,weight);
 };
}

// Keep the picked crop in the palm until release, then clear the shoulder
// on the way to the basket. Both endpoints move with the animated rig.
export function createHarvestTransfer(T,hand,basket){
 const palm=new T.Vector3(),rim=new T.Vector3(),outside=new T.Vector3();
 return function transfer(position,from,t){
  hand.getWorldPosition(palm);
  if(t<.35)return position.lerpVectors(from,palm,t/.35);
  if(t<=.62)return position.copy(palm);
  const u=(t-.62)/.38;
  basket.localToWorld(rim.set(0,.32,0));
  basket.localToWorld(outside.set(-.86,.83,.23));
  position.lerpVectors(palm,outside,u);
  return position.lerp(outside.lerp(rim,u),u);
 };
}

// Place the handle at the actual wrist after solving, even if the arm
// clamped its target. Keep the spout aligned to the row, independent of roll.
export function createCanGrip(T,{body,arms,hands,reach,can,canGrip,supportGrip}){
 const point=new T.Vector3(),offset=new T.Vector3(),up=new T.Vector3(0,1,0);
 const yaw=new T.Quaternion(),rest=can.position.clone();
 let active=false;
 function reset(){
  if(!active)return;
  can.position.copy(rest);can.quaternion.identity();active=false;
 }
 function pour(elapsed,weight){
  active=true;
  yaw.setFromAxisAngle(up,body.rotation.y);
  arms[0].getWorldPosition(point);arms[1].getWorldPosition(offset);
  point.lerp(offset,.5).add(offset.set(.085,-.095,.27).applyQuaternion(yaw));
  reach(1,point,weight);
  can.parent.getWorldQuaternion(can.quaternion).invert();
  can.quaternion.multiply(yaw);
  can.rotateX(weight*(.43+.055*Math.sin(elapsed*6)));
  hands[1].getWorldPosition(point);
  offset.copy(canGrip.position).applyQuaternion(can.quaternion);
  can.position.copy(can.parent.worldToLocal(point)).sub(offset);
  reach(0,supportGrip.getWorldPosition(point),weight);
 }
 return {pour,reset};
}

// Render-only two-bone solve in avatar space. Never move the collision root.
export function workEnvelope(time,duration,ramp=.32){
 const u=Math.max(0,Math.min(1,time/ramp,(duration-time)/ramp));
 return u*u*(3-2*u);
}
export function createReach(T,{body,arms,elbows,hands}){
 const d=new T.Vector3(),pole=d.clone(),upper=d.clone(),down=new T.Vector3(0,-1,0);
 const q=new T.Quaternion(),inverse=q.clone();
 return function reach(i,world,weight=1){
  if(!world||weight<=0)return;
  const a=arms[i],e=elbows[i],l=-e.position.y,r=-hands[i].position.y;
  body.worldToLocal(d.copy(world)).sub(a.position);
  const length=Math.max(.001,Math.min(l+r-.00001,d.length()));
  if(d.lengthSq()<1e-8)return;
  d.normalize();
  pole.set(i?.65:-.65,-1,-.35);
  pole.addScaledVector(d,-pole.dot(d)).normalize();
  const along=(length*length+l*l-r*r)/(2*length);
  upper.copy(d).multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,l*l-along*along)));
  q.setFromUnitVectors(down,upper.normalize());
  inverse.copy(q).invert();
  a.quaternion.slerp(q,weight);
  d.multiplyScalar(length).addScaledVector(upper,-l).normalize().applyQuaternion(inverse);
  e.quaternion.slerp(q.setFromUnitVectors(down,d),weight);
 };
}
