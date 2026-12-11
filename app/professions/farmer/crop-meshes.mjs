import {extraLandCrops} from "./unified-fields.mjs";

// Scene-owned instanced meshes; the caller supplies its matrix writer.
export function createCropMeshes(T,setInstance){
 const veggieGeo={stem:new T.CylinderGeometry(.032,.045,1,6),leaf:new T.SphereGeometry(.23,7,5),fruit:new T.IcosahedronGeometry(1,1),root:new T.ConeGeometry(1,1,7),cob:new T.CapsuleGeometry(1,1,3,6)};
 const veggieMat=new T.MeshStandardMaterial({color:0xffffff,roughness:.88});
 function vegetableMeshes(node){
  const out={};for(const [k,geo] of Object.entries(veggieGeo)){const m=new T.InstancedMesh(geo,veggieMat,112);m.count=0;m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;node.add(m);out[k]=m}return out
 }
 const vegTint=new T.Color();
 function vegetablePart(v,k,x,y,z,sx,sy,sz,color,rx=0,ry=0,rz=0){
  const m=v[k],i=m.count;if(i>=112)return;m.count++;setInstance(m,i,x,y,z,sx,sy,sz,rx,ry,rz);m.setColorAt(i,vegTint.set(color))
 }
 function vegetablePlant(v,id,x,z,stage,j){
  const s=Math.max(.13,stage),base=.19,h=s*(id==="corn"?1.35:id==="tomato"?.95:id==="pepper"?.72:.34),green=0x528d3e,leaf=0x75a849;
  const add=(k,xx,y,zz,sx,sy,sz,c,rx=0,ry=0,rz=0)=>vegetablePart(v,k,x+xx,base+y,z+zz,sx,sy,sz,c,rx,ry,rz);
  if(extraLandCrops.includes(id)){
   const tall=s*(id==="coffee"?.75:id==="fiber"?.85:id==="flower"?.56:.32);
   add("stem",0,tall/2,0,.65,tall,.65,green);
   for(let k=0;k<5;k++){const ang=k*2.4+j*.43;add("leaf",Math.cos(ang)*.10*s,tall*(.25+k*.14),Math.sin(ang)*.10*s,.66*s,id==="grass"?.9*s:.26*s,.35*s,k%2?leaf:green,0,ang,.28);}
   if(stage>.55&&id==="flower"){for(let k=0;k<5;k++){const ang=k*Math.PI*2/5;add("fruit",Math.cos(ang)*.075*s,tall,Math.sin(ang)*.075*s,.075*s,.045*s,.075*s,0xc994cd);}add("fruit",0,tall+.025*s,0,.055*s,.04*s,.055*s,0xe6ba59);}
   if(stage>.55&&id==="coffee"){for(let k=0;k<3;k++){const ang=k*2.1;add("fruit",Math.cos(ang)*.10*s,tall*.7,Math.sin(ang)*.10*s,.065*s,.065*s,.065*s,stage>=1?0xa94735:0x799749);}}
   if(stage>.55&&id==="fiber")add("fruit",0,tall+.03,0,.13*s,.12*s,.13*s,0xe9e2c9);
  }else if(["cabbage","lettuce","pumpkin"].includes(id)){
   for(let k=0;k<5;k++){const a=k*6.283/5+j*.27;add("leaf",Math.cos(a)*.16*s,.08*s,Math.sin(a)*.16*s,1.05*s,.35*s,.80*s,k%2?leaf:green,0,-a,.27)}
   if(id==="cabbage"||id==="lettuce"){add("fruit",0,.16*s,0,.23*s,.20*s,.23*s,id==="cabbage"?0x9dbd71:0xb3d77b);if(stage>.6)add("leaf",0,.24*s,0,.8*s,.36*s,.85*s,0x8bb95b)}
   else if(stage>.45){add("fruit",0,.14*s,0,.29*s,.21*s,.29*s,stage>.85?0xdd8736:0x749647);add("stem",0,.36*s,0,.75,.10*s,.75,0x6d8142)}
  }else if(id==="carrot"){
   for(let k=0;k<5;k++){const a=k*2.4;add("leaf",Math.cos(a)*.08*s,.15*s,Math.sin(a)*.08*s,.32*s,.92*s,.29*s,k%2?leaf:green,0,a,(k-2)*.27)}
   if(stage>.45)add("root",0,.04,0,.095*s,.23*s,.095*s,0xe89b42,0,0,Math.PI)
  }else{
   add("stem",0,h/2,0,1,h,1,green);
   for(let k=0;k<4;k++){const a=k*2.4+j*.4;add("leaf",Math.cos(a)*.13*s,h*(.35+k*.15),Math.sin(a)*.13*s,(id==="corn"?1.4:.85)*s,.16*s,.62*s,k%2?leaf:green,0,a,.45)}
   if(stage>.50){const ripe=stage>=1;for(let k=0;k<2;k++){const a=k*Math.PI+j*.63;if(id==="corn"){add("cob",Math.cos(a)*.095*s,h*.63,Math.sin(a)*.095*s,.085*s,.15*s,.085*s,ripe?0xe5bf53:0x90b35e,0,0,.22)}else{add("fruit",Math.cos(a)*.13*s,h*(.48+k*.18),Math.sin(a)*.13*s,.105*s,(id==="pepper"?.16:.11)*s,.105*s,ripe?(id==="pepper"?0xce4c37:0xe0573d):0x79a84d);add("stem",Math.cos(a)*.13*s,h*(.48+k*.18)+.10*s,Math.sin(a)*.13*s,.6,.07*s,.6,green)}}}
  }
 }
 return {vegetableMeshes,vegetablePlant};
}
