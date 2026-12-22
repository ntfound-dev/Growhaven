import {cameraHit} from "./rooms.mjs";
import {treeGrowth} from "./nature.mjs";
import {fadeSceneObject,canopyOccludes} from "./occlusion-fade.mjs";
import {farmCameraOrbit,skyLookLift} from "../ui/camera-gestures.mjs";
import {approach} from "../ui/controls.mjs";

// Follow camera, building cutaways and tree occlusion share a single frame update.
export function updateFarmCamera({camera,player,body,seatScene,sleepScene=null,currentRoom,camZoom,angle,pitch=0,desired,focus,houses,forest,woodTrees,state,dt}){
 const {distance:dist,height}=farmCameraOrbit({portrait:camera.aspect<.8,indoors:!!currentRoom,zoom:camZoom,pitch});
 const viewX=player.position.x+((seatScene||sleepScene)?body.position.x:0),viewZ=player.position.z+((seatScene||sleepScene)?body.position.z:0);
 desired.set(viewX+Math.sin(angle)*dist,height,viewZ+Math.cos(angle)*dist);
 for(const h of houses){
  const inside=h===currentRoom;
  // Cut away the roof and camera-facing walls indoors; outdoors remove occluding shell
  // only when a camera-to-player segment intersects the building below its roofline.
  const hit=cameraHit(h,player.position.x,player.position.z,camera.position.x,camera.position.z,camera.position.y)||cameraHit(h,player.position.x,player.position.z,desired.x,desired.z,desired.y);
  const occludes=!inside&&hit;
  fadeSceneObject(h.roof,inside?0:occludes?.18:1,dt);
  const rx=desired.x-h.x,rz=desired.z-h.z;
  for(const {side,m} of h.walls){
   const facing=side==="front"?rz>0:side==="back"?rz<0:side==="left"?rx<0:rx>0;
   fadeSceneObject(m,inside&&facing?0:occludes&&facing?.24:1,dt);
  }
  for(const {side,m} of h.foundationSides??[]){const facing=side==="front"?rz>0:side==="back"?rz<0:side==="left"?rx<0:rx>0;fadeSceneObject(m,inside&&facing?0:1,dt);}
  h.lamp.visible=inside;
 }

 followWorldCameraPosition(camera,desired,dt);
 // Hide only crowns that obstruct the avatar from the current camera. Trunks and collision remain.
 for(const t of forest){const cut=woodTrees.findIndex(w=>w.g===t.g);const grown=cut<0||treeGrowth(state.nature.treeCut[cut],Date.now())>.12;t.crown.visible=grown;if(grown)fadeSceneObject(t.crown,canopyOccludes(player.position,camera.position,t.g.position.x,t.g.position.z,t.canopyHeight??3.1,t.canopyRadius??1.85)?.23:1,dt)}
 aimWorldCamera(camera,focus,{viewX,viewZ,angle,dist,pitch,indoors:!!currentRoom,dt});
}

// Shared camera smoothing. The environment-specific cutaways stay in their adapters.
export function followWorldCameraPosition(camera,desired,dt){camera.position.lerp(desired,1-Math.exp(-dt*7));}
export function aimWorldCamera(camera,focus,{viewX,viewZ,angle,dist,pitch=0,indoors=false,dt}){
 focus.x=approach(focus.x,viewX-Math.sin(angle),10,dt);
 focus.z=approach(focus.z,viewZ-Math.cos(angle),10,dt);
 focus.y=approach(focus.y,1+skyLookLift(dist,pitch,indoors),10,dt);
 camera.lookAt(focus);
}
