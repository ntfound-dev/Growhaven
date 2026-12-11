// Keep collision and mesh identity intact. Allocate private materials only
// for an object that actually needs a cutaway; never fade a shared material.
const states=new WeakMap();
export function fadeOpacity(current,target,dt){
 const next=target+(current-target)*Math.exp(-Math.max(0,dt)*12);
 return Math.abs(next-target)<.012?target:next;
}
export function fadeSceneObject(root,target,dt){
 if(!root)return;
 let state=states.get(root);
 if(!state&&target===1)return;
 if(!state){
  const meshes=[];
  root.traverse(mesh=>{
   if(!mesh.isMesh||!mesh.material)return;
   const original=mesh.material,materials=(Array.isArray(original)?original:[original]).map(m=>m.clone());
   meshes.push({mesh,original,materials,shadow:mesh.castShadow,visible:mesh.visible});
  });
  state={opacity:1,meshes};states.set(root,state);
 }
 const next=fadeOpacity(state.opacity,target,dt);
 if(next===state.opacity)return;
 state.opacity=next;
 for(const {mesh,original,materials,shadow,visible} of state.meshes){
  mesh.visible=visible&&next>0;
  if(next===1){mesh.material=original;mesh.castShadow=shadow;continue;}
  mesh.material=Array.isArray(original)?materials:materials[0];
  mesh.castShadow=false;
  for(const m of materials){if(!m.transparent||m.depthWrite){m.transparent=true;m.depthWrite=false;m.needsUpdate=true;}m.opacity=next;}
 }
}
// Three-dimensional camera ray, rather than hiding everything along a flat
// ground projection. A nearby tree only fades if its canopy crosses the view.
export function canopyOccludes(player,camera,x,z,height,radius){
 const px=player.x,py=(player.y||0)+1.25,pz=player.z,dx=camera.x-px,dy=camera.y-py,dz=camera.z-pz;
 const length=dx*dx+dy*dy+dz*dz;if(length<.001)return false;
 const t=((x-px)*dx+(height-py)*dy+(z-pz)*dz)/length;
 return t>0&&t<1.08&&Math.hypot(x-px-t*dx,height-py-t*dy,z-pz-t*dz)<radius;
}
