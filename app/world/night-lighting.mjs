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
export function lampStrength(kind,hour){return kind==="portal"?1:nightLampStrength(hour);}
export function buildRoadLantern(T,root,mesh,box){
 mesh(root,new T.CylinderGeometry(.20,.27,.20,8),0x877c65,0,.10,0);
 mesh(root,new T.CylinderGeometry(.055,.095,1.94,8),0x76583d,0,1.05,0);
 box(root,0,1.95,0,.38,.10,.38,0x76583d);
 const glass=markNightEmitter(box(root,0,2.13,0,.27,.28,.27,0xe6bc78),"street");
 for(const x of [-.15,.15])for(const z of [-.15,.15])box(root,x,2.13,z,.035,.29,.035,0x76583d);
 mesh(root,new T.ConeGeometry(.31,.19,4),0x76583d,0,2.37,0).rotation.y=Math.PI/4;
 return glass;
}
// Small, shared fixture anchored to a plot or work area. The model is free
// scenery for now; its future NFT owner/slot is NOT inferred from rendering.
export function buildPlotLantern(T,root,mesh,box,x,z,slot){
 const g=new T.Group();g.position.set(x,0,z);g.userData.lampSlot=slot;root.add(g);
 mesh(g,new T.CylinderGeometry(.045,.07,.92,7),0x76583d,0,.46,0);
 box(g,0,.91,0,.25,.07,.25,0x76583d);
 const glass=markNightEmitter(box(g,0,1.05,0,.18,.21,.18,0xe8c280),"plot");
 for(const a of [-.10,.10])for(const b of [-.10,.10])box(g,a,1.05,b,.025,.22,.025,0x76583d);
 mesh(g,new T.ConeGeometry(.20,.13,4),0x76583d,0,1.23,0).rotation.y=Math.PI/4;return glass;
}
export function buildPortalLanterns(root,box,half,height){
 for(const side of [-1,1]){
  box(root,side*(half-.16),height,0,.27,.43,.34,0x76583d);
  markNightEmitter(box(root,side*(half-.16),height,0,.20,.29,.43,0xffcc83),"portal");
 }
}
// Fixed signboards attached to the gate beam, readable from both sides.
// Unlike a Sprite, these do not rotate with the camera.
export function buildPortalSign(T,root,label,{width=2.4,height=.48,y=2.1,depth=.39}={}){
 const canvas=document.createElement("canvas");canvas.width=512;canvas.height=128;
 const ctx=canvas.getContext("2d");ctx.fillStyle="#795a38";ctx.fillRect(0,0,512,128);ctx.strokeStyle="#ead7ae";ctx.lineWidth=5;ctx.strokeRect(8,8,496,112);ctx.fillStyle="#fff0d5";ctx.font="bold 46px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(label,256,64,470);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const material=new T.MeshBasicMaterial({map,toneMapped:false}),geometry=new T.PlaneGeometry(width,height);
 for(const side of [-1,1]){const m=new T.Mesh(geometry,material);m.position.set(0,y,side*depth);m.rotation.y=side<0?Math.PI:0;m.name="portal-sign";root.add(m);}
}
export function mountNightLighting(T,scene,{mobile=false}={}){
 const count=mobile?2:3,lights=Array.from({length:count},()=>{
  const l=new T.PointLight(0xffc47f,0,8,2);l.castShadow=false;scene.add(l);return l;
 });
 let emitters=null,last=-Infinity,previous=-1;const pos=new T.Vector3();
 const lit=m=>{for(let n=m;n;n=n.parent){if(!n.visible)return false;if(n===scene)return true;}return false;};
 return {invalidate(){emitters=null;last=-Infinity;},update(sky,player,now,indoors=false){
  if(!emitters){emitters=[];scene.traverse(m=>{if(m.userData.nightEmitter)emitters.push(m);});}
  const strength=nightLampStrength(sky.hour);
  // Fading room meshes may temporarily hold private cutaway materials.
  for(const m of emitters){
   const kind=m.userData.nightEmitter,value=lampStrength(kind,sky.hour)*(kind==="window"?1.15:kind==="portal"?2.8:2.1);
   if(Math.abs(m.material.emissiveIntensity-value)>.001)m.material.emissiveIntensity=value;
  }
  if(now-last<240&&Math.abs(previous-strength)<.03)return;
  last=now;previous=strength;const nearest=[];
  for(const m of emitters){
   const kind=m.userData.nightEmitter;
   const power=lampStrength(kind,sky.hour);if(power<=.005||kind==="window"||!lit(m)||kind==="interior"&&!indoors)continue;
   m.getWorldPosition(pos);const distance=Math.hypot(pos.x-player.x,pos.z-player.z);
   if(distance>17)continue;
   nearest.push({kind,distance,score:distance-(kind==="portal"?2:0),power,position:pos.clone()});
  }
  nearest.sort((a,b)=>a.score-b.score);
  for(let i=0;i<count;i++){
   const l=lights[i],source=nearest[i];
   if(!source){l.intensity=0;continue;}
   l.position.copy(source.position);l.intensity=source.power*(source.kind==="portal"?44:source.kind==="plot"?14:source.kind==="interior"?16:27);l.distance=source.kind==="portal"?12:source.kind==="plot"?6:source.kind==="interior"?7:10;
  }
 },get count(){return count;}};
}
