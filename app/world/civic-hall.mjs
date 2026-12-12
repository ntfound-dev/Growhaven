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
 // Framed carpet, wall panelling and a decorative town seal.
 box(g,0,.18,.65,1.50,.025,2.30,0x466f60);
 for(const side of [-1,1]){
  box(g,side*.67,.199,.65,.045,.012,2.18,0xe4c88c);
  box(g,0,.199,.65+side*1.07,1.36,.012,.045,0xe4c88c);
  box(g,side*2.96,.43,0,.08,.66,d-.3,wood);
  box(g,side*2.95,.79,0,.12,.085,d-.3,trim);
  for(const zz of [-1.55,-.4,.85])box(g,side*2.90,.43,zz,.09,.49,.70,0x926d49);
 }
 box(g,0,.43,-2.25,w-.25,.66,.09,wood);box(g,0,.79,-2.24,w-.25,.09,.13,trim);
 for(const a of [-1.57,1.57]){
  // Recessed panels, ledger, pen tray and a small fixed brass desk lamp.
  box(g,a,.65,-.995,1.70,.64,.05,0x9a754e);
  for(const side of [-1,1])box(g,a+side*.86,.65,-.955,.075,.69,.06,trim);
  box(g,a,1.23,-1.40,.50,.065,.34,0xf3e7cb);
  box(g,a,1.27,-1.40,.02,.02,.31,wood);
  box(g,a-.67,1.26,-1.48,.22,.12,.21,0x70503a);
  box(g,a-.67,1.43,-1.48,.045,.27,.045,trim);
  markNightEmitter(box(g,a-.67,1.59,-1.48,.29,.12,.22,0xf3d193),"interior");
  // Wall-mounted archive shelves have no floor footprint.
  box(g,a,1.76,-2.26,1.84,1.03,.12,wood);
  for(const y of [1.36,1.80,2.24])box(g,a,y,-2.12,1.94,.09,.32,trim);
  for(let i=0;i<7;i++)box(g,a-.72+i*.23,1.56,-2.04,.15,.31+(i%3)*.04,.19,[0x688474,0x956b4b,0xceb17b][i%3]);
 }
 const emblem=mesh(g,new T.CylinderGeometry(.43,.43,.055,16),0xb18c58,0,2.27,-2.24);emblem.rotation.x=Math.PI/2;
 const centerSeal=mesh(g,new T.CylinderGeometry(.32,.32,.06,6),green,0,2.27,-2.19);centerSeal.rotation.x=Math.PI/2;
 for(const side of [-1,1]){
  const zz=1.77,xx=side*2.67;
  mesh(g,new T.CylinderGeometry(.23,.17,.36,8),0x996b4d,xx,.33,zz);
  for(let i=0;i<5;i++){const angle=i*2.39996;const leaf=mesh(g,new T.IcosahedronGeometry(.19,0),i%2?0x6e9a56:0x42784a,xx+Math.cos(angle)*.13,.62+ i%2*.12,zz+Math.sin(angle)*.13);leaf.scale.set(.58,1.55,.58);leaf.rotation.z=Math.cos(angle)*.5;}
  block(xx,zz,.48,.48);
 }
 if(typeof document!=="undefined"){
  for(const [cx,label] of [[-1.57,"Reception"],[1.57,"GROW Exchange"]]){
   const canvas=document.createElement("canvas");canvas.width=256;canvas.height=64;
   const c=canvas.getContext("2d");c.fillStyle="#466f60";c.fillRect(0,0,256,64);c.strokeStyle="#e4c88c";c.lineWidth=4;c.strokeRect(3,3,250,58);c.fillStyle="#fff0d5";c.font="bold 26px Georgia";c.textAlign="center";c.textBaseline="middle";c.fillText(label,128,32,236);
   const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
   const plate=new T.Mesh(new T.PlaneGeometry(1.53,.37),new T.MeshBasicMaterial({map,toneMapped:false}));plate.position.set(cx,2.57,-2.23);g.add(plate);
  }
 }
 box(g,0,2.81,-.4,.39,.13,.39,wood);
 markNightEmitter(box(g,0,2.68,-.4,.25,.16,.25,0xe9c483),"interior");
 obstacles.push(...roomWalls(h));
 const ceiling=null;
 return {id:"ranks",h,top:upper,ceiling,walls,exterior:[facade],fadeMeshes:[facade],updateClock,
  updateDoor(px,pz,dt){h.progress=doorStep(h.progress,civicDoorTarget(h,px,pz),dt);for(const {hinge,side} of hinges)hinge.rotation.y=-side*h.progress*Math.PI/2;return civicDoorObstacles(h);}};
}

// Keep the player near the center of the indoor view, including narrow phones.
export function civicHallCamera(h,x,z,aspect){
 const portrait=aspect<.8;
 return {x:h.x+(x-h.x)*.72,z:z*.78+h.z*.22-.26,lookY:.78,y:portrait?8.7:7.1,offsetZ:portrait?8.9:7.6};
}
