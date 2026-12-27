import {surfaceTexture} from "../../world/farm-terrain.mjs";
import {createCropMeshes} from "./crop-meshes.mjs";

// One visual model per scene. Both callers decide what the player may do.
export function createFieldVisuals({T,renderer,mat,box,mesh,rand}){
const soilTexture=surfaceTexture(T,renderer,"soil");soilTexture.repeat.set(2,2);
const drySoil=new T.MeshStandardMaterial({color:0x8d5738,map:soilTexture,roughness:1}),wetSoil=new T.MeshStandardMaterial({color:0x513825,map:soilTexture,roughness:1});
const stemGeo=new T.CylinderGeometry(.025,.04,.64,5),leafGeo=new T.SphereGeometry(.16,5,3),grainGeo=new T.ConeGeometry(.105,.26,6);
const stemMat=mat(0x66853e),leafMat=mat(0x699b43),grainMat=new T.MeshStandardMaterial({color:0xffffff,roughness:.86});
const dummy=new T.Object3D(),grainGreen=new T.Color(0x95b64d),grainGold=new T.Color(0xe3b64d);
const {vegetableMeshes,vegetablePlant}=createCropMeshes(T,setInstance);
function setInstance(obj,index,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){
 dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();obj.setMatrixAt(index,dummy.matrix);
}
function bed(node){
 const crops=[];
 // Low earth bed, weathered edging and rounded raised furrows rather than tall boards.
 box(node,0,.065,0,3.72,.13,3.42,0x785337);
 for(const xx of [-1.79,1.79])box(node,xx,.11,0,.11,.13,3.42,0xa27d51);
 for(const zz of [-1.65,1.65])box(node,0,.11,zz,3.5,.13,.11,0xa27d51);
 const soil=box(node,0,.095,0,3.46,.13,3.17,0x8d5738);soil.material=drySoil;
 const rows=[];
 for(let j=0;j<4;j++){const ridge=mesh(node,new T.CylinderGeometry(.27,.27,2.97,8),0x946044,-1.2+j*.8,.19,0);ridge.rotation.x=Math.PI/2;ridge.scale.set(1,1,.30);ridge.material=drySoil;rows.push(ridge)}
 // Small clods are instanced to keep the mobile draw count low.
 const clods=new T.InstancedMesh(new T.IcosahedronGeometry(.045,0),mat(0xa47a51),24);
 for(let j=0;j<24;j++){dummy.position.set((rand()-.5)*3.2,.16,(rand()-.5)*2.95);dummy.rotation.set(rand(),rand()*6,0);dummy.scale.set(1+rand(),.55,1);dummy.updateMatrix();clods.setMatrixAt(j,dummy.matrix)}node.add(clods);
 const stems=new T.InstancedMesh(stemGeo,stemMat,16),leaves=new T.InstancedMesh(leafGeo,leafMat,32),grains=new T.InstancedMesh(grainGeo,grainMat,48);
 for(const obj of [stems,leaves,grains]){obj.castShadow=true;obj.receiveShadow=true;obj.frustumCulled=false;obj.count=0;node.add(obj)}
 for(let j=0;j<16;j++)crops.push({x:-1.2+j%4*.8+(rand()-.5)*.12,z:-1.16+Math.floor(j/4)*.77+(rand()-.5)*.12});
 return {soil,rows,stems,leaves,grains,crops,veggies:vegetableMeshes(node)};
}
function render(v,id,stage,indices){
  for(const m of Object.values(v.veggies))m.count=0;
  if(id!=="wheat"){v.stems.count=v.leaves.count=v.grains.count=0;for(const j of indices){const c=v.crops[j];vegetablePlant(v.veggies,id,c.x,c.z,stage,j)}for(const m of Object.values(v.veggies)){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}return}
  const n=indices.length;v.stems.count=n;v.leaves.count=n*2;v.grains.count=stage>=.56?n*3:0;
  for(let j=0;j<n;j++){const c=v.crops[indices[j]],height=.12+stage*.80;
   setInstance(v.stems,j,c.x,.18+height/2,c.z,1,height/.64,1,0,j*.4);
   for(let k=0;k<2;k++){const sign=k?1:-1;setInstance(v.leaves,j*2+k,c.x+sign*height*.12,.18+height*(.36+k*.19),c.z,.45+stage*.55,.25,.42+stage*.30,0,j*.5,sign*.66)}
   if(stage>=.56)for(let k=0;k<3;k++){setInstance(v.grains,j*3+k,c.x+(k-1)*.055,.18+height+.065+Math.abs(k-1)*-.025,c.z,.65+stage*.35,.55+stage*.45,.7,0,j*.3,(k-1)*.26);v.grains.setColorAt(j*3+k,stage>=1?grainGold:grainGreen)}
  }
  for(const obj of [v.stems,v.leaves,v.grains]){obj.instanceMatrix.needsUpdate=true;if(obj.instanceColor)obj.instanceColor.needsUpdate=true}
}
return {bed,render,drySoil,wetSoil};
}
