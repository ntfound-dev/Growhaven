import {rect,roomWalls,insideRoom,doorStep,doorPassable} from "./rooms.mjs";
import {markNightEmitter} from "./night-lighting.mjs";

// Public civic landmark. Coordinates are shared by rendering, navigation and collision.
export function civicHallRoom(station,scale=2.4){
 return {x:station.x*scale,z:station.z*scale,w:6.2,d:4.8,front:2.4,doorW:2.3,progress:0};
}
export function civicDoorTarget(h,x,z){
 return insideRoom(h,x,z)||Math.abs(x-h.x)<h.doorW/2+.85&&Math.abs(z-h.z-h.front)<2.05;
}
export function civicDoorObstacles(h){
 if(!doorPassable(h.progress))return [rect(h.x,h.z+h.front,h.doorW,.18)];
 return [-1,1].map(side=>rect(h.x+side*h.doorW/2,h.z+h.front-h.doorW/4,.12,h.doorW/2));
}
export function buildCivicHall({T,station,scale=2.4,g,box,mesh,roof,obstacles,makeSign}){
 const h=civicHallRoom(station,scale),{x,z,w,d,front,doorW}=h,cream=0xe4d6b8,stone=0xb6ad99,wood=0x77563d,trim=0xb18c58,green=0x37695d,glass=0x81a6a5;
 const walls=[],exterior=[],upper=new T.Group(),facade=new T.Group();
 g.add(upper,facade);
 const wall=(parent,cx,cy,cz,ww,hh,dd)=>box(parent,cx,cy,cz,ww,hh,dd,cream);
 const block=(cx,cz,cw,cd)=>obstacles.push(rect(x+cx,z+cz,cw,cd));
 const window=(parent,cx,cy,cz,width=.92,height=1.12)=>{
  box(parent,cx,cy,cz,width+.18,height+.16,.11,wood);
  markNightEmitter(box(parent,cx,cy,cz+.075,width,height,.06,glass));
  box(parent,cx,cy,cz+.12,.055,height,.045,wood);
  box(parent,cx,cy,cz+.12,width,.055,.045,wood);
  box(parent,cx,cy-height/2-.08,cz+.09,width+.27,.12,.23,stone);
 };
 // Low stone threshold, flush walkable floor. No raised collision step in the doorway.
 box(g,0,.07,0,w+.14,.14,d+.14,stone);
 for(let i=0;i<12;i++)box(g,-w/2+(i+.5)*w/12,.15,0,w/12-.02,.025,d-.12,i%2?0xc49d73:0xc9a77d);
 box(g,0,.035,front+.33,doorW+.55,.07,.72,stone);
 walls.push(wall(g,0,1.56,-d/2,w,3.12,.22));
 for(const side of [-1,1])walls.push(wall(g,side*w/2,1.56,0,.22,3.12,d));
 const fw=(w-doorW)/2;
 for(const side of [-1,1]){
  wall(facade,side*(doorW/2+fw/2),1.56,front,fw,3.12,.22);
  box(facade,side*(doorW/2+fw/2),.26,front+.07,fw,.52,.18,stone);
  window(facade,side*2.12,1.65,front+.15,.95,1.22);
  // Stone pilasters and a carved wooden door frame.
  for(const a of [doorW/2+.13,w/2-.15]){
   box(facade,side*a,1.42,front+.13,.22,2.84,.25,stone);
   box(facade,side*a,.25,front+.14,.36,.28,.34,stone);
   box(facade,side*a,2.75,front+.14,.36,.20,.34,stone);
  }
  box(facade,side*1.49,2.32,front+.27,.25,.42,.24,wood);
  markNightEmitter(box(facade,side*1.49,2.32,front+.42,.18,.29,.08,0xe8c280),"porch");
 }
 wall(facade,0,2.86,front,doorW,.52,.23);
 box(facade,0,2.6,front+.17,doorW+.44,.16,.32,stone);
 // Gold seal and fixed building name, not a camera-facing sprite.
 const seal=mesh(facade,new T.CylinderGeometry(.23,.23,.07,12),0xd4b16b,0,2.91,front+.21);seal.rotation.x=Math.PI/2;
 if(makeSign)makeSign(facade);
 const hinges=[];
 for(const side of [-1,1]){
  const hinge=new T.Group();hinge.position.set(side*doorW/2,.16,front);facade.add(hinge);
  const leafW=doorW/2-.025;
  box(hinge,-side*leafW/2,1.10,0,leafW,2.2,.12,wood);
  for(const y of [.56,1.57])box(hinge,-side*leafW/2,y,.075,leafW-.22,.77,.045,trim);
  mesh(hinge,new T.SphereGeometry(.065,8,6),0xd1ac58,-side*(leafW-.17),1.12,.11);
  hinges.push({hinge,side});
 }
 // Upper storey is a real exterior volume, hidden by the existing room cutaway.
 box(upper,0,3.18,0,w+.22,.18,d+.22,stone);
 box(upper,0,4.10,0,w,1.75,d,cream);
 for(const a of [-2.05,0,2.05])window(upper,a,4.13,front+.10,.88,1.02);
 for(const side of [-1,1]){
  box(upper,side*(w/2-.10),4.13,front+.12,.16,1.75,.19,wood);
  box(upper,side*(w/2-.10),4.13,-front-.04,.16,1.75,.19,wood);
 }
 box(upper,0,4.95,0,w+.25,.20,d+.25,wood);
 roof(upper,w+.65,d+.60,5.06,green);
 const tower=new T.Group();tower.position.z=-.35;upper.add(tower);
 box(tower,0,5.88,0,1.65,2.12,1.65,cream);
 box(tower,0,6.85,0,1.87,.18,1.87,stone);
 roof(tower,2.08,2.10,6.97,green);
 const clock=mesh(tower,new T.CylinderGeometry(.53,.53,.10,32),wood,0,6.27,.88);clock.rotation.x=Math.PI/2;
 const dial=mesh(tower,new T.CylinderGeometry(.45,.45,.06,32),0xf2e7c8,0,6.27,.95);dial.rotation.x=Math.PI/2;
 for(let i=0;i<12;i++){const a=i*Math.PI/6;const tick=box(tower,Math.sin(a)*.36,6.27+Math.cos(a)*.36,.99,.033,.075,.025,wood);tick.rotation.z=-a;}
 const minute=new T.Group(),hour=new T.Group();for(const hand of [minute,hour]){hand.position.set(0,6.27,1.01);tower.add(hand);}
 box(minute,0,.13,0,.033,.28,.035,wood);box(hour,0,.09,0,.055,.19,.04,wood);
 let lastMinute=-1;const updateClock=()=>{const now=new Date(),stamp=Math.floor(now.getTime()/60000);if(stamp===lastMinute)return;lastMinute=stamp;minute.rotation.z=-now.getMinutes()*Math.PI/30;hour.rotation.z=-(now.getHours()%12+now.getMinutes()/60)*Math.PI/6;};updateClock();
 // One open public lobby, with a central aisle to the existing exchange.
 const counter=(cx,cz,cw)=>{box(g,cx,.57,cz,cw,1.05,.72,wood);box(g,cx,1.13,cz,cw+.12,.12,.87,trim);block(cx,cz,cw+.12,.87);};
 counter(-1.57,-1.38,2.0);counter(1.57,-1.38,2.0);
 for(const a of [-1.57,1.57]){box(g,a,1.24,-1.43,.48,.08,.36,0xf2e6c6);box(g,a+.65,1.32,-1.42,.21,.23,.22,0xc7ab67);}
 for(const side of [-1,1]){
  box(g,side*2.62,.48,.75,.68,.13,1.68,trim);box(g,side*2.92,.78,.75,.12,.60,1.68,wood);
  for(const zz of [.12,1.37])box(g,side*2.62,.23,zz,.48,.44,.14,wood);
  block(side*2.62,.75,.68,1.68);
 }
 box(g,0,.18,.65,1.27,.025,2.10,0x6d9582);
 box(g,0,2.81,-.4,.39,.13,.39,wood);
 markNightEmitter(box(g,0,2.68,-.4,.25,.16,.25,0xe9c483),"interior");
 obstacles.push(...roomWalls(h));
 const ceiling=null;
 return {id:"ranks",h,top:upper,ceiling,walls,exterior:[facade],fadeMeshes:[facade],updateClock,
  updateDoor(px,pz,dt){h.progress=doorStep(h.progress,civicDoorTarget(h,px,pz),dt);for(const {hinge,side} of hinges)hinge.rotation.y=-side*h.progress*Math.PI/2;return civicDoorObstacles(h);}};
}
