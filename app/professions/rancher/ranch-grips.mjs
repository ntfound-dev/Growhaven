import {SEAT_RIG} from "../../player/home-pose.mjs";
import {workEnvelope} from "../../player/work-contact.mjs";

const ease=t=>{const v=Math.min(1,Math.max(0,t));return v*v*(3-2*v);};

// All offsets live under the visual rig. Position, collision and inventory
// continue to belong to the scene controllers.
export function createRanchGrips(T,{body,hands,arms,legs,knees,cosmeticParts,reach,cue}){
 const point=new T.Vector3(),slot=new T.Vector3(),origin=new T.Vector3();
 const yaw=new T.Quaternion(),up=new T.Vector3(0,1,0);
 let milking=false,nest=null,offset=false,lastMarker=-1;
 const boots=cosmeticParts.feet;
 const legOrders=legs.map(leg=>leg.rotation.order);
 const bootRest=boots.map(boot=>boot.position.clone());
 const {hip,thigh,shin,boot}=SEAT_RIG;
 const squat=Math.acos((hip-.44-boot/2)/(thigh+shin));
 const shoulderRest=arms.map(a=>a.position.clone());
 const originalOrder=body.rotation.order;
 function align(x,z,angle,blend){
  body.parent.worldToLocal(origin.set(x,0,z));
  body.position.x=origin.x*blend;body.position.z=origin.z*blend;
  const delta=angle-body.rotation.y;
  body.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*blend;
  offset=true;
 }
 function level(prop,tilt=0){
  prop.parent.getWorldQuaternion(prop.quaternion).invert();
  prop.quaternion.multiply(yaw.setFromAxisAngle(up,body.rotation.y));
  if(tilt)prop.rotateX(tilt);
 }
 function clear(){
  if(milking){
   arms.forEach((arm,i)=>{
    arm.position.copy(shoulderRest[i]);
    boots[i].rotation.x=0;boots[i].position.copy(bootRest[i]);
    legs[i].rotation.set(0,0,0,legOrders[i]);knees[i].rotation.x=0;
   });
   body.position.y=0;milking=false;
  }
  if(nest)for(const egg of nest.children)if(egg.userData.home)egg.position.copy(egg.userData.home);
  if(offset){body.position.x=body.position.z=0;body.rotation.order=originalOrder;}
  nest=null;offset=false;lastMarker=-1;
 }
 function collect(group,tray,u){
  if(!group?.visible)return;
  nest=group;
  let count=0;
  for(const egg of nest.children)if(egg.visible)count++;
  if(!count)return;
  const blend=workEnvelope(u,1,.14);
  nest.getWorldPosition(origin);
  align(origin.x-.29,origin.z-.86,0,blend);
  // Keep the tray level and inside the free hand's reach.
  reach(0,body.localToWorld(point.set(-.20,.85,.24)),blend);
  level(tray);
  hands[0].localToWorld(slot.set(0,0,0));
  slot.x+=.19;slot.y+=.03;
  tray.position.copy(tray.parent.worldToLocal(slot));
  const phase=Math.min(count,Math.max(0,(u-.12)/.76*count));
  let index=0;
  for(const egg of nest.children){
   if(!egg.visible)continue;
   const j=index++,f=phase-j,home=egg.userData.home??=egg.position.clone();
   if(f<0){egg.position.copy(home);continue;}
   tray.localToWorld(slot.set(j%2?.086:-.086,.084,j<2?-.086:.086));
   if(f>=1){egg.position.copy(nest.worldToLocal(slot));continue;}
   nest.localToWorld(point.copy(home));
   const travel=ease((f-.22)/.58);
   point.lerp(slot,travel);point.y+=.13*Math.sin(Math.PI*travel);
   reach(1,point,blend);
   hands[1].getWorldPosition(point);
   point.lerp(slot,ease((f-.75)/.22));
   egg.position.copy(home).lerp(nest.worldToLocal(point),ease((f-.18)/.12));
  }
  const marker=Math.floor(phase+.1);
  if(marker>0&&marker>lastMarker){lastMarker=marker;cue("eggs");}
 }
 function feed(prop,u){
  const blend=workEnvelope(u,1,.2),pour=workEnvelope(u-.2,.6,.2);
  reach(0,body.localToWorld(point.set(-.15,.93,.3)),blend);
  hands[0].getWorldPosition(slot);
  slot.x+=.13*Math.cos(body.rotation.y);slot.z-=.13*Math.sin(body.rotation.y);
  prop.position.copy(prop.parent.worldToLocal(slot));
  level(prop,.87*pour);
  // The bundle is mounted on the left arm. The opposite hand braces it.
  reach(1,prop.localToWorld(point.set(.13,0,0)),blend);
 }
 function milk(service,pail,t,duration){
  // The cow turns broadside at the rear service point.
  const x=service.x-.705,z=service.z+.125;
  const ground=workEnvelope(t-.15,duration-.3,.53);
  const settle=workEnvelope(t,duration,.65);
  align(x+.04,z-.67,0,settle);
  milking=true;
  body.rotation.x=0;
  // Match hip descent to the bent leg length. Counter-rotate each
  // boot around its ankle so the full sole stays level through the squat.
  const bend=squat*settle,cos=Math.cos(bend),sin=Math.sin(bend);
  body.position.y=(thigh+shin)*(cos-1)-(hip-thigh-shin-boot/2)*settle;
  for(let i=0;i<2;i++){
   const shoulder=arms[i].position.copy(shoulderRest[i]);
   shoulder.x*=1-.24*settle;shoulder.z+=.19*settle;shoulder.y-=.07*settle;
   // Turn the hips outward before flexion so the knees clear the apron.
   legs[i].rotation.set(-bend,(i?1:-1)*.75*settle,0,"YXZ");
   knees[i].rotation.x=2*bend;
   boots[i].rotation.x=-bend;
   boots[i].position.y=bootRest[i].y+bootRest[i].z*sin;
   boots[i].position.z=bootRest[i].z*cos;
  }
  const wave=Math.sin(t*12);
  for(let i=0;i<2;i++){
   point.set(x+(i?.105:-.105),service.y-.025+(i?wave:-wave)*.028,z);
   reach(i,point,ground);
  }
  hands[1].getWorldPosition(point);
  // Handle apex and base sit respectively .175 above and .215 below the pivot.
  point.y-=.175;point.z-=.04;
  point.lerp(slot.set(x+.105,.215,z-.135),ground);
  pail.position.copy(pail.parent.worldToLocal(point));
  pail.parent.getWorldQuaternion(pail.quaternion).invert();
  if(ground!==1)return -1;
  const stroke=Math.floor((t*12+Math.PI/2)/Math.PI);
  if(stroke!==lastMarker){lastMarker=stroke;cue("milk");}
  return stroke%2;
 }
 function hive(cap,frame,u){
  if(!cap)return;
  const blend=workEnvelope(u,1,.115);
  const pull=frame?workEnvelope(u-.3,.4,.14):0;
  const grip=frame?workEnvelope(u-.24,.52,.06):0;
  cap.parent.localToWorld(origin.copy(cap.userData.rest));
  align(origin.x,origin.z+1.045,Math.PI,blend);
  body.rotation.order="YXZ";
  body.rotation.x=.055*blend;body.position.y=.025*blend;
  for(let i=0;i<2;i++){
   cap.userData.grips[i].getWorldPosition(point);
   if(i&&frame){
    cap.localToWorld(slot.set(-.22-.24*pull,-.07+.085*pull,.64+.19*pull));
    point.lerp(slot,grip);
   }
   reach(i,point,blend);
  }
  if(frame){frame.visible=pull>0;level(frame);}
  const marker=u>=.86?2:u>=.36&&frame?1:u>=.14?0:-1;
  if(marker>lastMarker){lastMarker=marker;cue(marker===1?"honey":"wood");}
 }
 return {collect,feed,hive,milk,clear};
}
