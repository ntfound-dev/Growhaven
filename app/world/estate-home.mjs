import {buildBedQuilt,ESTATE_QUILT} from "./bed-quilt.mjs";
import {markNightEmitter} from "./night-lighting.mjs";
import {detailCottageWalls,decorateTable,detailCabinet} from "./cottage-details.mjs";
// Private cottage interior, uses existing collision geometry and scene helpers.
import {estateHomeRoom} from "./profession-estates.mjs";
import {HOME_FURNITURE} from "./estate-home-motion.mjs";
import {roomWalls,doorCanClose,doorColliders,doorStep} from "./rooms.mjs";
export function estateHomeDoorNearby(h,x,z){
 return Math.abs(x-h.x)<=h.doorW/2+.45&&Math.abs(z-h.z-h.front)<=1.65;
}
export function createEstateHomeDoor(h,hinge){
 h.progress=0;let open=false;
 return {
  get open(){return open;},
  toggle(x,z){
   if(!estateHomeDoorNearby(h,x,z)||open&&!doorCanClose(h,x,z))return false;
   open=!open;return true;
  },
  update(x,z,dt){
   if(!open&&h.progress>0&&!doorCanClose(h,x,z))open=true;
   h.progress=doorStep(h.progress,open,dt);
   hinge.rotation.y=h.progress*Math.PI/2;
   return doorColliders(h);
  }
 };
}
export function buildEstateHome({T,station,room=null,g,box,roof,rect,obstacles,chef}){
 const h=room??estateHomeRoom(station),{x,z,w,d,front,doorW}=h,wood=0x805a3a,cream=0xe7d8b7,trim=0xb58b5d,walls=[],doorMeshes=[];
 const wall=(a,b,c,ww,hh,dd)=>{const m=box(g,a,b,c,ww,hh,dd,cream);walls.push(m);return m;};
 const doorPart=(parent,...args)=>{const m=box(parent,...args);m.userData??={};doorMeshes.push(m);walls.push(m);return m;};
 box(g,0,.05,0,w,.1,d,0xb38e65);
 for(let i=0;i<14;i++)box(g,-w/2+(i+.5)*w/14,.11,0,w/14-.025,.025,d-.12,i%2?0xc49d73:0xc9a77d);
 wall(0,1.35,-d/2,w,2.7,.22);for(const side of [-1,1]){wall(side*w/2,1.35,0,.22,2.7,d);wall(side*(doorW/2+(w-doorW)/4),1.35,front,(w-doorW)/2,2.7,.22);}
 wall(0,2.5,front,doorW,.4,.23);
 box(g,0,.045,front+.28,doorW+.5,.09,.58,0xb5a18a);
 for(const side of [-1,1])doorPart(g,side*(doorW/2+.065),1.16,front,.13,2.32,.30,wood).name="estate-home-door-jamb";
 doorPart(g,0,2.32,front,doorW+.36,.16,.30,wood).name="estate-home-door-header";
 const hinge=new T.Group();hinge.name="estate-home-door-hinge";hinge.position.set(-doorW/2,.10,front+.16);g.add(hinge);
 doorPart(hinge,doorW/2,1.10,0,doorW-.055,2.18,.14,0x68432f).name="estate-home-door-leaf";
 doorPart(hinge,doorW/2,1.58,.087,doorW-.40,.54,.035,0x75999a).name="estate-home-door-glass";
 doorPart(hinge,doorW/2,.61,.087,doorW-.40,.64,.035,0x805538).name="estate-home-door-lower-panel";
 for(const side of [-1,1]){
  doorPart(hinge,doorW/2+side*(doorW-.25)/2,1.58,.112,.055,.64,.045,trim);
  doorPart(hinge,doorW/2+side*(doorW-.25)/2,.61,.112,.055,.74,.045,trim);
 }
 for(const y of [1.91,1.25,.27,.95])doorPart(hinge,doorW/2,y,.112,doorW-.25,.055,.045,trim);
 for(let i=1;i<5;i++)doorPart(hinge,i*doorW/5,1.10,.073,.018,2.08,.018,0x70472c);
 for(const side of [-1,1])doorPart(hinge,doorW-.22,1.1,side*.145,.10,.10,.14,0xd9ad57);
 const door=createEstateHomeDoor(h,hinge);
 const top=roof(g,w+.7,d+.7,2.75,chef?0xa87554:0x596c79),ceiling=box(g,0,2.7,0,w,.12,d,wood);
 obstacles.push(...roomWalls(h));
 const furniture=(cx,cz,cw,cd)=>obstacles.push(rect(x+cx,z+cz,cw,cd));
 // Bed with headboard, linens and a clear aisle.
 box(g,HOME_FURNITURE.bed.x,.29,HOME_FURNITURE.bed.z,1.5,.42,2.25,wood);box(g,-1.9,.57,-1.25,1.38,.2,2.12,0xf1e5c8);box(g,-1.9,.73,-2.03,1.08,.15,.46,0xfff3df);box(g,-1.9,.82,-2.37,1.58,1.1,.13,wood);furniture(-1.9,-1.25,1.6,2.3);
 const quilt=buildBedQuilt(T,g,ESTATE_QUILT,chef?0xc48060:0x68878a);
 // Dining table and seats. Actual needs recovery is handled by World actions.
 for(const a of [-.53,.53])for(const b of [-.38,.38])box(g,1.72+a,.39,.7+b,.1,.78,.1,wood);
 box(g,HOME_FURNITURE.table.x,.84,HOME_FURNITURE.table.z,1.35,.14,1.05,trim);furniture(1.72,.7,1.35,1.05);
 for(const b of [-.98,.98]){const seat=box(g,1.72,.44,.7+b,.56,.12,.56,trim);seat.userData.homeSeatId="home-chair-"+Math.sign(b);const back=box(g,1.72,.75,.7+b+Math.sign(b)*.23,.56,.58,.1,wood);back.userData.homeSeatId=seat.userData.homeSeatId;furniture(1.72,.7+b,.64,.62);}
 box(g,2.55,.69,-1.85,1.1,1.38,.8,wood);box(g,2.55,1.41,-1.85,1.2,.1,.9,trim);furniture(2.55,-1.85,1.2,.9);
 for(const a of [-2.3,2.3]){markNightEmitter(box(g,a,1.74,2.89,1.2,.85,.04,0x8cb0ae));box(g,a,1.74,2.86,.06,.85,.05,cream);}
 box(g,0,.13,1.5,1.2,.035,1.9,chef?0xc79d76:0x9ca898);
 decorateTable(g,box,HOME_FURNITURE.table.x,.91,HOME_FURNITURE.table.z,chef?"chef":"craft");
 detailCabinet(g,box,2.55,1.0,-1.42);
 for(const side of [-1,1]){box(g,side*(doorW/2+.36),2.08,front+.20,.20,.32,.17,wood);markNightEmitter(box(g,side*(doorW/2+.36),2.08,front+.30,.12,.20,.07,0xe8c280),"porch");}
 box(g,0,2.52,-.4,.34,.12,.34,wood);markNightEmitter(box(g,0,2.40,-.4,.23,.15,.23,0xe8c280),"interior");
 detailCottageWalls({parent:g,box,w,d,h:2.7,add:(_side,m)=>walls.push(m)});
 return {id:"home",h,top,ceiling,walls,quilt,door,doorMeshes,exterior:[],fadeMeshes:[]};
}
