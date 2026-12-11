// Local-time lighting is purely decorative. Only a fixed pool of nearby
// unshadowed point lights is used, regardless of the number of lanterns.
export function nightLampStrength(hour){
 const h=((hour%24)+24)%24;
 const t=h>=12?(h-17.25)/1.25:(6.5-h)/1.25;
 const k=Math.max(0,Math.min(1,t));return k*k*(3-2*k);
}
export function markNightEmitter(mesh,kind="window"){
 mesh.userData.nightEmitter=kind;
 // Scene mesh helpers cache material by color; do not illuminate unrelated props.
 mesh.material=mesh.material.clone();mesh.material.emissive.setHex(0xffb85d);mesh.material.emissiveIntensity=0;
 return mesh;
}
export function roadsideLampSites(roads,clear,{spacing=7,limit=10}={}){
 const sites=[];
 for(const r of roads){
  if(!["main","village-lane","farmhouse","warehouse"].includes(r.id))continue;
  const vertical=r.d>r.w,length=vertical?r.d:r.w,half=(vertical?r.w:r.d)/2;
  for(let offset=-length/2+2;offset<=length/2-2;offset+=spacing){
   for(const side of [1,-1]){
    const x=r.x+(vertical?side*(half+.72):offset),z=r.z+(vertical?offset:side*(half+.72));
    if(!clear(x,z,.52)||sites.some(p=>Math.hypot(x-p.x,z-p.z)<spacing*.76))continue;
    sites.push({x,z});break;
   }
   if(sites.length>=limit)return sites;
  }
 }
 return sites;
}
export function buildRoadLantern(T,root,mesh,box){
 mesh(root,new T.CylinderGeometry(.20,.27,.20,8),0x877c65,0,.10,0);
 mesh(root,new T.CylinderGeometry(.055,.095,1.94,8),0x76583d,0,1.05,0);
 box(root,0,1.95,0,.38,.10,.38,0x76583d);
 const glass=markNightEmitter(box(root,0,2.13,0,.27,.28,.27,0xe6bc78),"street");
 for(const x of [-.15,.15])for(const z of [-.15,.15])box(root,x,2.13,z,.035,.29,.035,0x76583d);
 mesh(root,new T.ConeGeometry(.31,.19,4),0x76583d,0,2.37,0).rotation.y=Math.PI/4;
 return glass;
}
export function mountNightLighting(T,scene,{mobile=false}={}){
 const count=mobile?2:3,lights=Array.from({length:count},()=>{
  const l=new T.PointLight(0xffc47f,0,8,2);l.castShadow=false;scene.add(l);return l;
 });
 let emitters=null,last=-Infinity,previous=-1;const pos=new T.Vector3();
 const lit=m=>{for(let n=m;n;n=n.parent)if(!n.visible)return false;return true;};
 return {update(sky,player,now,indoors=false){
  if(!emitters){emitters=[];scene.traverse(m=>{if(m.userData.nightEmitter)emitters.push(m);});}
  const strength=nightLampStrength(sky.hour);
  // Fading room meshes may temporarily hold private cutaway materials.
  for(const m of emitters){
   const value=strength*(m.userData.nightEmitter==="window"?1.15:2.1);
   if(Math.abs(m.material.emissiveIntensity-value)>.001)m.material.emissiveIntensity=value;
  }
  if(now-last<240&&Math.abs(previous-strength)<.03)return;
  last=now;previous=strength;const nearest=[];
  if(strength>.005)for(const m of emitters){
   const kind=m.userData.nightEmitter;
   if(kind==="window"||!lit(m)||kind==="interior"&&!indoors)continue;
   m.getWorldPosition(pos);const distance=Math.hypot(pos.x-player.x,pos.z-player.z);
   if(distance>17)continue;
   nearest.push({kind,distance,position:pos.clone()});
  }
  nearest.sort((a,b)=>a.distance-b.distance);
  for(let i=0;i<count;i++){
   const l=lights[i],source=nearest[i];
   if(!source){l.intensity=0;continue;}
   l.position.copy(source.position);l.intensity=strength*(source.kind==="interior"?12:17);l.distance=source.kind==="interior"?6:9;
  }
 },get count(){return count;}};
}
