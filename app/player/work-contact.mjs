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
