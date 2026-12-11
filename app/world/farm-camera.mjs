import {cameraHit} from "./rooms.mjs";
import {treeGrowth,treeOccludes} from "./nature.mjs";
import {approach} from "../ui/controls.mjs";

// Follow camera, building cutaways and tree occlusion share a single frame update.
export function updateFarmCamera({camera,player,body,seatScene,currentRoom,camZoom,angle,desired,focus,houses,forest,woodTrees,state,dt}){
 const portrait=camera.aspect<.8,dist=(currentRoom?6.0:portrait?9.8:8.8)*camZoom,height=(currentRoom?6.8:portrait?7.6:6.2)*camZoom;
 const viewX=player.position.x+(seatScene?body.position.x:0),viewZ=player.position.z+(seatScene?body.position.z:0);
 desired.set(viewX+Math.sin(angle)*dist,height,viewZ+Math.cos(angle)*dist);
 for(const h of houses){
  const inside=h===currentRoom;
  // Cut away the roof and camera-facing walls indoors; outdoors remove occluding shell
  // only when a camera-to-player segment intersects the building below its roofline.
  const hit=cameraHit(h,player.position.x,player.position.z,camera.position.x,camera.position.z,camera.position.y)||cameraHit(h,player.position.x,player.position.z,desired.x,desired.z,desired.y);
  const occludes=!inside&&hit;
  h.roof.visible=!(inside||occludes);
  const rx=desired.x-h.x,rz=desired.z-h.z;
  for(const {side,m} of h.walls){
   const facing=side==="front"?rz>0:side==="back"?rz<0:side==="left"?rx<0:rx>0;
   m.visible=!((inside||occludes)&&facing);
  }
  h.lamp.visible=inside;
 }

 camera.position.lerp(desired,1-Math.exp(-dt*7));
 // Hide only crowns that obstruct the avatar from the current camera. Trunks and collision remain.
 for(const t of forest){const cut=woodTrees.findIndex(w=>w.g===t.g);const grown=cut<0||treeGrowth(state.nature.treeCut[cut],Date.now())>.12;t.crown.visible=grown&&!treeOccludes(player.position.x,player.position.z,camera.position.x,camera.position.z,t.g.position.x,t.g.position.z)}
 focus.x=approach(focus.x,viewX-Math.sin(angle)*1.0,10,dt);focus.z=approach(focus.z,viewZ-Math.cos(angle)*1.0,10,dt);camera.lookAt(focus);
}
