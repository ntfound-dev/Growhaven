// Bounded cosmetic litter pool. No new inventory or production rewards.
export const MAX_HEN_DROPPINGS=18;
export function henDroppingPoint(x,z,yaw){
 const px=x-.33*Math.sin(yaw),pz=z-.33*Math.cos(yaw);
 // Keep manure off the troughs, ramps, doors and grass outside the pen.
 if(px< -17.35||px> -6.65||pz<11.53||pz>12.20)return null;
 return {x:px,z:pz};
}
export function createHenDroppings(T,root){
 const geo=new T.IcosahedronGeometry(1,1),brown=new T.MeshStandardMaterial({color:0x795438,roughness:1}),light=new T.MeshStandardMaterial({color:0xd6c9a8,roughness:1});
 const pool=Array.from({length:MAX_HEN_DROPPINGS},()=>{
  const g=new T.Group();root.add(g);g.visible=false;
  for(const [x,y,z,sx,sy,sz,mat] of [[-.036,.025,0,.09,.035,.073,brown],[.055,.035,.025,.064,.044,.06,brown],[.015,.059,-.025,.047,.026,.043,light]]){
   const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;g.add(m);
  }return g;
 });
 let cursor=0;
 return {reset(){cursor=0;for(const g of pool)g.visible=false;},drop(p){const g=pool[cursor++%pool.length];g.position.set(p.x,.062,p.z);g.visible=true;},count(){return pool.filter(g=>g.visible).length;}};
}
