import {buildApiary} from '../professions/rancher/ranch-apiary.mjs';
import {buildCafe} from '../professions/chef/cafe-scene.mjs';
import {buildWorkshop} from '../professions/craftsman/workshop-scene.mjs';
import {createRanchActors} from '../professions/rancher/ranch-actors.mjs';
import {buildChickenCoop} from '../professions/rancher/ranch-hens.mjs';
// Render-only adapters for shared Onyx models. No simulated ownership or preview mode.
export function buildStellarInterior(T,root,station,{box,mesh}){
 const g=new T.Group();root.add(g);g.scale.setScalar(station.id==='cafe'?.29:.31);
 const cafe=station.id==='cafe',w=cafe?12:10.6,d=cafe?11.2:9.2;
 const h={x:0,z:0,w,d,front:d/2,doorW:3.2,progress:0};
 const cyl=(p,x,y,z,rt,rb,hh,color,n=12)=>mesh(p,new T.CylinderGeometry(rt,rb,hh,n),color,x,y,z);
 const rect=(x,z,w,d)=>({x,z,w,d});
 // Cutaway display deliberately has no opaque roof. The shared props and actual
 // appliance layout are visible from the facility approach, not a new room controller.
 box(g,0,.05,0,w,.1,d,0xb89b77);box(g,0,1.45,-d/2,w,2.9,.18,0xe5cfac);
 for(const side of [-1,1])box(g,side*w/2,.85,0,.18,1.7,d,0xddc39b);
 let props;
 if(cafe){
  props=buildCafe({T,g,box,cyl,mesh,rect,obstacles:[],h,counter:(x,z,w,d)=>{box(g,x,.53,z,w,.9,d,0x9b6d45);box(g,x,1.03,z,w+.08,.1,d+.08,0xc7a578);}});
 }else props=buildWorkshop({T,g,box,cyl,mesh,rect,obstacles:[],h,top:g});
 return {effects:(motion,t)=>props.effects(motion,t)};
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
