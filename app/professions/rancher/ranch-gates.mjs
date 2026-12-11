import {RANCH_GATES,gateLeafX,cattleLeafLength,cattleLeafAngle,cattleGateSweepClear,cattleLeafRects} from "./ranch-layout.mjs?v=ranch18";
import {blocked,doorStep,PLAYER_RADIUS} from "../../world/rooms.mjs";
// Local doors are physical world interactions, not contract or wallet actions.
export function createRanchGates(T,root){
 const geo=new T.BoxGeometry(1,1,1),materials=new Map();
 function part(parent,x,y,z,w,h,d,color){if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.85}));const mesh=new T.Mesh(geo,materials.get(color));mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;}
 const entries=RANCH_GATES.map(g=>{
  const leaves=[-1,1].map(dir=>{
   const hinge=new T.Group(),len=cattleLeafLength(g);hinge.position.set(g.x+dir*g.width/2,0,g.z);root.add(hinge);
   const center=-dir*len/2,tip=-dir*(len-.085);
   // Substantial, clearly visible double timber doors with diagonal bracing.
   for(const y of [.27,.68,1.10])part(hinge,center,y,0,len,.18,.12,0xb28a55);
   for(const x of [-dir*.09,tip])part(hinge,x,.68,0,.15,1.11,.17,0x805632);
   const brace=part(hinge,center,.68,.045,Math.hypot(len-.18,.76),.13,.12,0x91653b);brace.rotation.z=-dir*Math.atan2(.76,len-.18);
   for(const z of [-.095,.095]){part(hinge,tip,.79,z,.20,.095,.065,0x59645e);part(hinge,-dir*.10,.29,z,.18,.12,.06,0x59645e);part(hinge,-dir*.10,1.10,z,.18,.12,.06,0x59645e);}
   return {dir,hinge};
  });
  return {g,leaves,open:false,progress:0};
 });
 const find=id=>entries.find(e=>e.g.id===id);
 return {
  isOpen(id){return !!find(id)?.open;},
  moving(id){const e=find(id);return !!e&&Math.abs(e.progress-Number(e.open))>.001;},
  progress(){return Object.fromEntries(entries.map(e=>[e.g.id,e.progress]));},
  toggle(id,x,z){const e=find(id);if(!e||Math.abs(e.progress-Number(e.open))>.001)return false;if(!cattleGateSweepClear(e.g,x,z,PLAYER_RADIUS))return false;e.open=!e.open;return true;},
  update(dt,player){for(const e of entries){const next=doorStep(e.progress,e.open,dt);
    if(!player||next===e.progress||!blocked(player.x,player.z,cattleLeafRects(e.g,next),PLAYER_RADIUS))e.progress=next;
    for(const l of e.leaves){l.hinge.rotation.y=cattleLeafAngle(e.g,l.dir,e.progress);l.hinge.position.x=gateLeafX(e.g,l.dir,e.progress);}
  }}
 };
}
