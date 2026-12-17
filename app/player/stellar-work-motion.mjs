import {buildFarmWorkProps} from './farm-work-props.mjs';
// Presentation props are not NFT ownership, equipped inventory, or contract writes.
const propsByKind=Object.freeze({plant:'seedPouch',water:'can',fertilize:'fertilizerPouch',harvest:'sickle',harveststraw:'sickle',spray:'sprayerProp',treat:'medicineKit','animal-treat':'medicineKit','animal-water':'ranch:water','animal-feed':'ranch:feed','animal-collect':'ranch:eggs','animal-manure':'ranch:clean','animal-clean':'ranch:clean','bee-smoke':'ranch:smokeHive','bee-honey':'ranch:honey','bee-wax':'ranch:honey','bee-feed':'ranch:beeFeed','bee-supplement':'ranch:beeFeed','bee-water':'ranch:beeWater','bee-clean':'ranch:beeCare','bee-treat':'ranch:beeCare','bee-queen':'ranch:beeCare',chop:'knife',hammer:'hammer',forge:'hammer',saw:'saw',bake:'tray',cook:'ladle',brew:'cup',wash:'cup'});
export function stellarWorkProp(motion){return propsByKind[motion?.kind]??null;}
export function stellarWorkPose(kind,t){
 const p=Math.max(0,Math.min(1,t/1.8)),blend=Math.min(1,p*6,(1-p)*6),wave=Math.sin(t*10);
 const crouch=['plant','harvest','harveststraw','fertilize','animal-collect','animal-clean','animal-manure'].includes(kind);
 const heavy=['hammer','forge','saw','chop'].includes(kind);
 const pour=['water','animal-water','bee-water','bee-feed','bee-supplement'].includes(kind);
 return {blend,bodyY:(crouch?-.24:-.04)*blend,bodyX:(crouch?.38:.13)*blend,leg:crouch?-.63*blend:0,knee:crouch?1.10*blend:0,leftArm:(pour?-.85:crouch?-.62:-.36)*blend,rightArm:(heavy?-1.0+wave*.52:pour?-.85:crouch?-.70+wave*.16:-.60+wave*.12)*blend,elbow:(pour?-.80:-.50)*blend,tilt:pour?-.7*blend:0};
}
export function buildStellarWorkMotion({T,rig,box,ball,mesh}){
 const farm=buildFarmWorkProps({T,hands:rig.hands,elbows:rig.elbows,box,ball,mesh});
 const local=new Map();
 const add=(key,draw)=>{const g=new T.Group();rig.hands[1].add(g);g.position.set(0,-.06,.09);draw(g);g.visible=false;local.set(key,g);};
 add('knife',g=>{box(g,0,-.07,0,.075,.18,.09,0x795638);box(g,0,-.23,.035,.045,.22,.10,0xc6ceca);});
 add('hammer',g=>{box(g,0,-.13,0,.065,.38,.065,0x96704b);box(g,0,-.33,0,.30,.10,.12,0x89999a);});
 add('saw',g=>{box(g,0,-.06,0,.13,.14,.11,0x96704b);box(g,.20,-.10,0,.36,.14,.045,0xaeb7b4);for(let i=0;i<6;i++)box(g,.04+i*.055,-.19,0,.025,.04,.045,0x89999a);});
 add('tray',g=>{box(g,0,-.09,.10,.42,.055,.32,0x89999a);box(g,0,-.04,.10,.24,.07,.19,0xc79556);});
 add('ladle',g=>{box(g,0,-.10,.04,.05,.28,.05,0x795638);ball(g,0,-.24,.06,.085,0x9daaaa).scale.set(1,.35,1);});
 add('cup',g=>{mesh(g,new T.CylinderGeometry(.09,.075,.16,12),0xe7d4ac,0,-.09,.06);mesh(g,new T.TorusGeometry(.05,.014,5,12),0xe7d4ac,.10,-.09,.06);});
 const farmKeys=['can','sickle','sprayerProp','seedPouch','fertilizerPouch','milkPail','medicineKit'];
 function hide(){for(const k of farmKeys)farm[k].visible=false;farm.can.rotation.x=0;farm.ranchProps.hide();for(const g of local.values())g.visible=false;}
 hide();
 return {hide,update(motion,t,near,speed,view){
  hide();if(!motion||!near||speed>.1||(near.facility??near.id)!==motion.facility)return '';
  const key=stellarWorkProp(motion);if(!key)return '';
  const p=stellarWorkPose(motion.kind,t);if(p.blend<=0)return '';
  // Face the workstation without moving the avatar; walking always interrupts the pose.
  if(Number.isFinite(near.yaw))rig.facing.rotation.y=near.yaw;
  rig.body.position.y=p.bodyY;rig.body.rotation.x=p.bodyX;
  for(let i=0;i<2;i++){rig.legs[i].rotation.x=p.leg;rig.knees[i].rotation.x=p.knee;rig.elbows[i].rotation.x=p.elbow;}
  rig.arms[0].rotation.x=p.leftArm;rig.arms[1].rotation.x=p.rightArm;
  if(key.startsWith('ranch:')){
   const animal=view?.animals.find(a=>a.slot===motion.animalSlot);
   if(motion.kind==='animal-collect'&&animal?.kind==='cow')farm.milkPail.visible=true;
   else farm.ranchProps.show(key.slice(6),false,animal?.kind,p.tilt);
  }else if(local.has(key))local.get(key).visible=true;
  else if(farm[key]){farm[key].visible=true;if(key==='can')farm.can.rotation.x=p.tilt;}
  return key;
 }};
}
