// Bounded local litter pool with stable pickup IDs. Never creates blockchain rewards.
export const MAX_HEN_DROPPINGS=18;
export function henDroppingPoint(x,z,yaw){
 const px=x-.33*Math.sin(yaw),pz=z-.33*Math.cos(yaw);
 // Keep manure off the troughs, ramps, doors and grass outside the pen.
 if(px< -17.35||px> -6.65||pz<11.53||pz>12.20)return null;
 return {x:px,z:pz};
}
export function createLitterState(limit=MAX_HEN_DROPPINGS){
 const entries=new Map();let serial=0;
 return {
  reset(){entries.clear();},
  drop(p){const id=++serial;const evicted=entries.size>=limit?entries.keys().next().value:null;if(evicted!==null)entries.delete(evicted);const entry={id,x:p.x,z:p.z};entries.set(id,entry);return {entry,evicted};},
  get(id){return entries.get(id)??null;},
  collect(id){return entries.delete(id);},
  nearest(x,z,radius=1.1){let best=null,d=radius;for(const e of entries.values()){const distance=Math.hypot(x-e.x,z-e.z);if(distance<d){d=distance;best=e;}}return best?{...best}:null;},
  count(){return entries.size;}
 };
}
export function createHenDroppings(T,root){
 const geo=new T.IcosahedronGeometry(1,1),brown=new T.MeshStandardMaterial({color:0x795438,roughness:1}),light=new T.MeshStandardMaterial({color:0xd6c9a8,roughness:1});
 const pool=Array.from({length:MAX_HEN_DROPPINGS},()=>{
  const g=new T.Group();root.add(g);g.visible=false;
  for(const [x,y,z,sx,sy,sz,mat] of [[-.036,.025,0,.09,.035,.073,brown],[.055,.035,.025,.064,.044,.06,brown],[.015,.059,-.025,.047,.026,.043,light]]){
   const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;g.add(m);
  }return g;
 });
 const state=createLitterState(),meshes=new Map();
 function release(id){const g=meshes.get(id);if(g){g.visible=false;meshes.delete(id);}}
 return {
  reset(){state.reset();meshes.clear();for(const g of pool)g.visible=false;},
  drop(p){const {entry,evicted}=state.drop(p);if(evicted!==null)release(evicted);const g=pool.find(g=>!g.visible);g.position.set(entry.x,.062,entry.z);g.visible=true;meshes.set(entry.id,g);},
  nearest:state.nearest,get:state.get,count:state.count,
  collect(id){if(!state.collect(id))return false;release(id);return true;}
 };
}
