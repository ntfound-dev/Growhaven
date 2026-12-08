// Decorative manure clusters. One collection point and one production reward per cow.
export const MANURE_PATCHES=Object.freeze([
 Object.freeze({x:-.27,z:-.18,w:.35,d:.29,h:.15,angle:.34}),
 Object.freeze({x:.22,z:.05,w:.31,d:.27,h:.13,angle:-.31}),
 Object.freeze({x:-.19,z:.27,w:.26,d:.22,h:.10,angle:.72})
]);
export function createManurePiles(T,root,targets){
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
  group.visible=false;return group;
 });
}
