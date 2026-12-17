import {buildApiary} from '../professions/rancher/ranch-apiary.mjs';
import {buildCafe} from '../professions/chef/cafe-scene.mjs';
import {cafeInteractions} from '../professions/chef/cafe-interactions.mjs';
import {rect,roomWalls,insideRoom,doorStep,doorPassable,blocked} from './rooms.mjs';
import {interiorFacility} from '../chain/stellar-estate-view.mjs';
import {buildWorkshop,workshopInteractions} from '../professions/craftsman/workshop-scene.mjs';
import {createRanchActors} from '../professions/rancher/ranch-actors.mjs';
import {buildChickenCoop} from '../professions/rancher/ranch-hens.mjs';
// Render-only adapters for shared Onyx models. No simulated ownership or preview mode.
export function buildStellarInterior(T,root,station,{box,mesh,roof}){
 const g=new T.Group();root.add(g);
 const cafe=station.id==='cafe',h={x:station.x,z:station.z,w:station.w,d:station.d,front:station.d/2,doorW:3.2,progress:0};
 const local={...h,x:0,z:0},localColliders=[],frontWall=new T.Group(),roofGroup=new T.Group();g.add(frontWall,roofGroup);
 const cyl=(p,x,y,z,rt,rb,hh,color,n=12)=>mesh(p,new T.CylinderGeometry(rt,rb,hh,n),color,x,y,z);
 const localRect=(x,z,w,d)=>rect(x,z,w,d);
 box(g,0,.05,0,h.w,.1,h.d,0xb89b77);box(g,0,1.45,-h.d/2,h.w,2.9,.18,0xe5cfac);
 const fw=(h.w-h.doorW)/2;
 for(const side of [-1,1]){box(g,side*h.w/2,1.45,0,.18,2.9,h.d,0xddc39b);box(frontWall,side*(h.doorW/2+fw/2),1.45,h.front,fw,2.9,.18,0xe5cfac);}
 box(frontWall,0,2.78,h.front,h.doorW,.25,.2,0x745035);roof(roofGroup,h.w+.5,h.d+.5,2.9,cafe?0xb76f53:0x677d80);
 let props;const leaves=[];
 if(cafe){
  props=buildCafe({T,g,box,cyl,mesh,rect:localRect,obstacles:localColliders,h:local,counter:(x,z,w,d)=>{box(g,x,.53,z,w,.9,d,0x9b6d45);box(g,x,1.03,z,w+.08,.1,d+.08,0xc7a578);localColliders.push(rect(x,z,w,d));}});
 }else{
  props=buildWorkshop({T,g,box,cyl,mesh,rect:localRect,obstacles:localColliders,h:local,top:g});
  for(const side of [-1,1]){const hinge=new T.Group();hinge.position.set(side*h.doorW/2,0,h.front+.16);g.add(hinge);box(hinge,-side*(h.doorW/4-.025),1.14,0,h.doorW/2-.05,2.28,.14,0x795438);leaves.push({hinge,side});}
 }
 const colliders=[...roomWalls(h),...localColliders.map(r=>({minX:r.minX+h.x,maxX:r.maxX+h.x,minZ:r.minZ+h.z,maxZ:r.maxZ+h.z}))];
 const points=(cafe?cafeInteractions(h):workshopInteractions(h)).map(p=>interiorFacility(p,station.id)).filter(Boolean);
 const threshold=rect(h.x,h.z+h.front,h.doorW,.22);
 function updateDoor(x,z,dt){
  const inside=insideRoom(h,x,z),near=Math.abs(x-h.x)<h.doorW/2+1.2&&Math.abs(z-h.z-h.front)<3.1;
  if(cafe){props.door.update(x-h.x,z-h.z,dt);h.progress=local.progress;}
  else{h.progress=doorStep(h.progress,near,dt);for(const {hinge,side} of leaves)hinge.rotation.y=side*h.progress*Math.PI/2;}
  roofGroup.visible=!(inside||near);frontWall.visible=!inside;
  for(const mesh of props.exterior??[])mesh.visible=!inside;
  return inside;
 }
 function nearest(x,z){
  const inside=insideRoom(h,x,z);
  return points.filter(p=>inside!==!!p.outside&&!blocked(p.x,p.z,colliders,.32)).map(p=>({p,d:Math.hypot(x-p.x,z-p.z)})).filter(v=>v.d<1.25).sort((a,b)=>a.d-b.d)[0]?.p??null;
 }
 return {h,points,colliders,updateDoor,nearest,inside:(x,z)=>insideRoom(h,x,z),doorCollision:()=>doorPassable(h.progress)?[]:[threshold],effects:(motion,t)=>props.effects(motion,t)};
}
export function buildStellarBarn(T,root,{box}){
 const cowsRoot=new T.Group(),hensRoot=new T.Group();root.add(cowsRoot,hensRoot);
 // Remap the shared model coordinates to two compact pens, without rewriting their meshes.
 cowsRoot.scale.setScalar(.24);cowsRoot.position.set(0,.2,3.05);
 hensRoot.scale.setScalar(.31);hensRoot.position.set(3.72,.2,-3.08);
 const cows=createRanchActors(T,cowsRoot);
 const hens=buildChickenCoop(T,hensRoot,(x,y,z,w,h,d,c,rz=0,rx=0)=>{const m=box(hensRoot,x,y,z,w,h,d,c);m.rotation.set(rx,0,rz);return m;});
 let previous='';
 function setView(view){
  const cow=view?.animals.filter(a=>a.kind==='cow')??[],hen=view?.animals.filter(a=>a.kind==='hen')??[];
  const key=[...cow,...hen].map(a=>a.kind+':'+a.slot+':'+a.id+':'+a.ready).join('|');
  if(key!==previous){previous=key;cows.setAnimals(Math.min(6,cow.length),false);hens.setAnimals(Math.min(3,hen.length),false,{claimed:true,assets:hen.map(a=>({collection:'GH_ASSET',kind:'hen',id:a.id,price:0,ready:a.ready}))});}
  // Refresh readiness even when membership is unchanged. No synthetic animals.
  const status=a=>({fed:a.fed,thirst:a.thirst,hunger:a.hunger,sick:a.sick,legacy:false});
  cows.setLiveCare({animals:cow.map(a=>({id:a.id,status:status(a)})),water:view?.cowWater??0});
  hens.setLiveCare({animals:hen.map(a=>({id:a.id,status:status(a)})),water:view?.henWater??0});
 }
 return {setView,update(t){cows.update(t);hens.update(t);},cue(action){if(action==='Water')hens.cue('water');if(action==='Feed')hens.cue('feed');}};
}

// The shared bee builder has six visible hive positions. Additional owned hives
// remain available through the complete facility panel, not invented extra meshes.
export function buildStellarApiary(T,root,{box}){
 const g=new T.Group();root.add(g);g.scale.setScalar(.35);g.position.set(-4.2,.15,-4.2);
 const model=buildApiary(T,g,(x,y,z,w,h,d,c,rz=0,rx=0)=>{const m=box(g,x,y,z,w,h,d,c);m.rotation.set(rx,0,rz);return m;});
 let slots=[];
 model.setLive({water:0,slots:[]},false);
 return {setView(view){const apiary=view?.apiary;slots=apiary?.slots.slice(0,6)??[];model.setLive({water:apiary?.water??0,slots},false);},
  update(t,motion,progress){const slot=motion?.facility==='apiary'?slots.findIndex(s=>s.colony===motion.colony):-1;model.setWork(slot,slot>=0?Math.sin(Math.PI*Math.max(0,Math.min(1,progress))):0);model.update(t);}};
}
