// One visible manure cluster per authoritative livestock collection point.
export function livestockManureReady(animal,now){const c=animal?.status;return !!(animal?.price===0&&c&&!c.legacy&&c.manure>0&&c.manure<=now&&c.amount>0);}
export function livestockManureHint(c,now){if(!c?.manure||!c.amount)return "No manure to collect";return c.manure>now?"Manure ready in "+Math.ceil(c.manure-now)+" sec":"Manure ready to collect";}
export const MANURE_PATCHES=Object.freeze([
 Object.freeze({x:-.27,z:-.18,w:.35,d:.29,h:.15,angle:.34}),
 Object.freeze({x:.22,z:.05,w:.31,d:.27,h:.13,angle:-.31}),
 Object.freeze({x:-.19,z:.27,w:.26,d:.22,h:.10,angle:.72})
]);
export function createManurePiles(T,root,targets,{hen=false}={}){
 const geometry=new T.IcosahedronGeometry(1,2);
 const materials=[0x62402a,0x795039,0x8c603e].map(color=>new T.MeshStandardMaterial({color,roughness:1}));
 return targets.map(target=>{
  const group=new T.Group();group.position.set(target.x,.079,target.z);root.add(group);
  for(const [i,p] of MANURE_PATCHES.entries()){
   const patch=new T.Group();patch.position.set(p.x,0,p.z);patch.rotation.y=p.angle;group.add(patch);
   // Flattened irregular base and overlapping soft mounds, not floating spheres.
   for(const [x,y,z,sx,sy,sz,color] of [
    [0,.035,0,p.w,.045,p.d,0],
    [-.095,p.h*.42,-.02,p.w*.66,p.h*.61,p.d*.73,1],
    [.105,p.h*.46,.025,p.w*.59,p.h*.68,p.d*.65,1],
    [-.015,p.h*.80,-.035,p.w*.43,p.h*.50,p.d*.48,2]
   ]){
    const mesh=new T.Mesh(geometry,materials[color]);mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);
    mesh.rotation.y=i*.65+x;mesh.castShadow=true;mesh.receiveShadow=true;patch.add(mesh);
   }
  }
  if(hen){
   // A small pale cap and contrasting brown mound distinguish poultry manure
   // from the soil. Keep the cluster on the ground and readable at game zoom.
   const cap=new T.Mesh(geometry,new T.MeshStandardMaterial({color:0xe6dbbb,roughness:1}));cap.position.set(-.26,.17,-.18);cap.scale.set(.105,.035,.09);cap.castShadow=true;group.add(cap);group.scale.setScalar(.9);
  }
  group.visible=false;return group;
 });
}
