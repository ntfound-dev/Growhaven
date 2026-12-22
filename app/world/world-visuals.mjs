// Canonical visual foundation. Chain adapters do not own rendering style.
import {meadowColors,turfTexture} from "./environment.mjs";
import {surfaceTexture,makeRoadGeometry} from "./farm-terrain.mjs";
export function createWorldVisuals(T,scene,renderer,{mobile=false}={}){
 scene.background=new T.Color(0xdce7ca);
 scene.fog=new T.Fog(0xdce7ca,32,96);
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.toneMappingExposure=1.03;
 const camera=new T.PerspectiveCamera(54,1,.1,145);
 const hemisphere=new T.HemisphereLight(0xfff4dd,0x647e52,1.85);
 scene.add(hemisphere);
 const sun=new T.DirectionalLight(0xffe9c5,2.65);
 sun.position.set(-13,25,12);sun.castShadow=true;
 sun.shadow.mapSize.set(mobile?1024:1536,mobile?1024:1536);
 Object.assign(sun.shadow.camera,{left:-25,right:25,top:25,bottom:-25,near:1,far:65});
 sun.shadow.bias=-.0005;scene.add(sun);
 renderer.domElement.dataset.worldVisuals="shared";
 function resizeCamera(width,height){
  if(!(width>0&&height>0))return;
  camera.aspect=width/height;camera.fov=camera.aspect<.8?65:54;camera.updateProjectionMatrix();
 }
 return {camera,hemisphere,sun,resizeCamera};
}
export function createWorldGround(T,scene,renderer,{size=180,segments=90}={}){
 const ground=new T.Mesh(meadowColors(T,new T.PlaneGeometry(size,size,segments,segments)),new T.MeshStandardMaterial({map:turfTexture(T,renderer),roughness:1,vertexColors:true}));
 ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);return ground;
}
export function createWorldRoads(T,scene,renderer,roads){
 const road=new T.Mesh(makeRoadGeometry(T,roads),new T.MeshStandardMaterial({map:surfaceTexture(T,renderer,"dirt"),roughness:1}));
 road.receiveShadow=true;scene.add(road);return road;
}
