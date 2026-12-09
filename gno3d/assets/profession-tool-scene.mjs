import {professionEquipment} from "../chain/profession-equipment.mjs";
export function usableEquipment(items,id,role){return (items??[]).find(t=>t.id===id&&Object.hasOwn(professionEquipment[role]??{},t.kind)&&!t.listed&&t.uses>0)??null;}
export function equipmentSceneState(items,id,role){const carry=usableEquipment(items,id,role);return {carry,rack:(items??[]).filter(t=>Object.hasOwn(professionEquipment[role]??{},t.kind)&&t.id!==carry?.id)};}
export function animalAtSlot(assets,kind,index){if(!Number.isInteger(index)||index<0)return null;return (assets??[]).filter(a=>a.collection==="GH_ASSET"&&a.kind===kind)[index]?.id??null;}
// Small decorative models use shared geometry/material helpers. No blockchain
// state, timers or mesh allocation in the game frame.
export function buildProfessionToolRack({T,parent,box,mesh,role,positions}){
 const root=new T.Group();parent.add(root);
 const metal=0x9daaaa,wood=0x96704b,cream=0xe7d4ac,green=0x769755,dark=0x495957,brass=0xc4a15b;
 const models=new Map(),hands=new Map();
 const cyl=(p,x,y,z,rt,rb,h,c)=>mesh(p,new T.CylinderGeometry(rt,rb,h,10),c,x,y,z);
 const ring=(p,x,y,z,r,c)=>mesh(p,new T.TorusGeometry(r,.035,5,12),c,x,y,z);
 function draw(p,k){
  switch(k){
   case "manureShovel":box(p,0,.45,0,.065,.8,.065,wood);box(p,0,.1,0,.3,.24,.09,metal);ring(p,0,.89,0,.1,wood);break;
   case "milkBucket":case "cookingPot":cyl(p,0,.19,0,.24,.19,.34,metal);ring(p,0,.37,0,.24,dark).rotation.x=Math.PI/2;if(k==="milkBucket")ring(p,0,.4,0,.24,metal);else{cyl(p,0,.39,0,.25,.25,.045,metal);box(p,0,.44,0,.1,.08,.1,dark);}break;
   case "eggBasket":box(p,0,.12,0,.48,.23,.34,wood);for(const z of [-.14,.14])box(p,0,.2,z,.5,.055,.045,brass);ring(p,0,.26,0,.23,wood);break;
   case "beeSmoker":cyl(p,0,.22,0,.18,.18,.38,metal);cyl(p,0,.45,0,.055,.16,.18,metal);box(p,.2,.21,0,.16,.27,.25,wood);break;
   case "honeyExtractor":cyl(p,0,.35,0,.26,.26,.57,metal);cyl(p,0,.65,0,.28,.28,.045,brass);box(p,.12,.72,0,.28,.055,.055,dark);break;
   case "chefKnife":box(p,0,.06,0,.085,.1,.21,wood);box(p,0,.075,.25,.045,.16,.31,metal);break;
   case "oven":box(p,0,.29,0,.52,.56,.42,metal);box(p,0,.27,.218,.37,.29,.025,dark);box(p,0,.43,.24,.32,.05,.05,wood);break;
   case "blender":box(p,0,.09,0,.34,.18,.31,dark);cyl(p,0,.33,0,.15,.11,.31,green);box(p,0,.51,0,.32,.05,.32,metal);break;
   case "coffeeMachine":box(p,0,.34,0,.42,.62,.38,dark);box(p,0,.19,.22,.32,.07,.18,metal);box(p,0,.44,.22,.32,.16,.18,metal);cyl(p,0,.27,.26,.085,.075,.14,cream);break;
   case "hammer":box(p,0,.26,0,.075,.5,.075,wood);box(p,0,.52,0,.38,.14,.13,metal);break;
   case "saw":box(p,0,.12,0,.14,.21,.12,wood);box(p,.23,.13,0,.43,.18,.045,metal);for(let i=0;i<6;i++)box(p,.06+i*.065,.025,0,.03,.04,.045,metal);break;
   case "anvil":box(p,0,.065,0,.32,.13,.26,metal);box(p,0,.23,0,.2,.23,.19,dark);box(p,0,.37,0,.55,.13,.24,metal);break;
  }
 }
 for(const [i,kind] of Object.keys(professionEquipment[role]??{}).entries()){const p=new T.Group();root.add(p);draw(p,kind);p.position.set(...positions[i]);p.visible=false;models.set(kind,p);}
 function attachCarry(hand){for(const [kind,p] of models){const copy=p.clone(true);copy.position.set(0,-.15,.14);copy.scale.setScalar(["oven","anvil","honeyExtractor","coffeeMachine"].includes(kind)?.42:.65);copy.visible=false;hand.add(copy);hands.set(kind,copy);}}
 let last="";
 function update(items,id,visible=true){const state=equipmentSceneState(items,id,role);const signature=JSON.stringify([state.rack.map(t=>[t.id,t.kind,t.uses]),state.carry?.id,visible]);if(signature===last)return;last=signature;for(const [kind,p] of models){const t=state.rack.find(t=>t.kind===kind);p.visible=!!t;p.userData.nftId=t?.id??null;}for(const [kind,p] of hands)p.visible=visible&&state.carry?.kind===kind;}
 return {root,attachCarry,update};
}
