import {tuftGeometry,windGrass} from "./environment.mjs";
import {landscapeClear,inBorderBand,TREES,GRASS_PATCHES} from "./nature.mjs";

export function mountFarmMeadow({T,scene,renderer,rand,mobileRender,fullMode,reducedMotion}){
 const grassMat=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:1,side:T.DoubleSide});
 const meadowWind=windGrass(grassMat,{reduced:reducedMotion});
 const grassDummy=new T.Object3D(),grassTint=new T.Color();
 function instanceAt(m,i,x,y,z,sx,sy,sz,angle,color){grassDummy.position.set(x,y,z);grassDummy.rotation.set(0,angle,0);grassDummy.scale.set(sx,sy,sz);grassDummy.updateMatrix();m.setMatrixAt(i,grassDummy.matrix);m.setColorAt(i,color)}
 const meadow=new T.InstancedMesh(tuftGeometry(T),grassMat,7600);let grassN=0;
 // Jittered grid fills the meadow evenly, with organic clusters. Never covers paths,
 // building footprints, reserved fields, or the mowing patches.
 const meadowStep=mobileRender?.49:.43,meadowGrid=Math.floor(53/meadowStep);
 for(let iz=0;iz<meadowGrid;iz++)for(let ix=0;ix<meadowGrid;ix++){
  if(grassN>=7600)continue;const x=-26.5+(ix+rand())*meadowStep,z=-26.5+(iz+rand())*meadowStep;
  if(!inBorderBand(x,z)&&rand()<.35)continue;
  if(!landscapeClear(x,z,.38,fullMode)||TREES.some(t=>Math.hypot(x-t.x,z-t.z)<.52)||GRASS_PATCHES.some(t=>Math.hypot(x-t.x,z-t.z)<1.05))continue;
  const cluster=.5+.5*Math.sin(x*.89+Math.cos(z*.71)*2),size=.72+rand()*.45;
  grassTint.setHSL(.225+rand()*.05,.49+rand()*.1,.30+rand()*.12);
  instanceAt(meadow,grassN++,x,.017,z,size,inBorderBand(x,z)?.24+rand()*.24+cluster*.08:.16+rand()*.16,size,rand()*6.283,grassTint);
 }
 meadow.count=grassN;meadow.receiveShadow=true;if(fullMode)meadow.userData.workspaceLayer="starter";scene.add(meadow);renderer.domElement.dataset.meadowTufts=String(grassN);renderer.domElement.dataset.meadowTriangles=String(grassN*8);renderer.domElement.dataset.turfStyle="short-v2";
 return {grassMat,grassDummy,grassTint,meadowWind,instanceAt,meadowStep,meadowGrid};
}
