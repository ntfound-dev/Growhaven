import {LIVESTOCK_HALL,livestockBounds} from "../village/livestock-layout.mjs?rev=trade-hall-west";
import {markNightEmitter} from "./night-lighting.mjs";

const PALETTE=Object.freeze({stone:0xb6ac99,plaster:0xe4d4b1,wood:0x6f4c33,oak:0xb58a57,roof:0xa76549,iron:0x4c514b,glass:0x8ca6a0});
function buildRoof(T,g,box,roof,w,d){
 const root=new T.Group();root.rotation.y=Math.PI/2;g.add(root);
 const base=3.70,rise=1.2;
 roof(root,d,w,base,PALETTE.roof);
 const rows=7,cols=18,count=2*rows*cols;
 const tiles=new T.InstancedMesh(new T.BoxGeometry(.43,.06,.54),new T.MeshStandardMaterial({color:0xffffff,roughness:.94}),count);
 const obj=new T.Object3D(),color=new T.Color(),slope=Math.atan2(rise,d/2),colors=[0xa76549,0xb47555,0x9d5c43,0xbd7d5c];let index=0;
 for(const side of [-1,1])for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
  const x=side*(row+.5)*d/2/rows,z=-w/2+(col+.5)*w/cols;
  obj.position.set(x,base+rise*(1-Math.abs(x)/(d/2))+.04,z);obj.rotation.set(0,0,-side*slope);obj.updateMatrix();
  tiles.setMatrixAt(index,obj.matrix);tiles.setColorAt(index++,color.set(colors[(row*7+col*3+(side===1?1:0))%colors.length]));
 }
 tiles.computeBoundingSphere();tiles.receiveShadow=true;root.add(tiles);
 box(g,0,base+rise+.04,0,w,.14,.20,PALETTE.roof);
 for(const side of [-1,1])box(g,0,base-.05,side*d/2,w,.19,.16,PALETTE.wood);
 return count;
}
function buildCounter({T,g,box,mesh,makeCounterSign},counter,front){
 const {x,label}=counter;
 const p=new T.Group();p.position.x=x;g.add(p);
 box(p,0,.66,front-.45,2.63,1.06,.72,PALETTE.wood);
 box(p,0,1.25,front-.45,2.75,.14,.88,PALETTE.oak);
 for(const side of [-1,1])box(p,side*.88,.69,front-.065,.09,.73,.06,PALETTE.oak);
 for(const y of [.35,1.03])box(p,0,y,front-.065,1.85,.08,.06,PALETTE.oak);
 box(p,0,.69,front-.045,1.64,.48,.05,0x956c47);
 box(p,-.37,1.35,front-.47,.52,.06,.35,0xf4e4c8);
 box(p,.66,1.45,front-.55,.38,.24,.34,PALETTE.oak);
 makeCounterSign?.(p,label);
}
function buildShell({T,g,box,mesh},w,d){
 const front=d/2,back=-front;
 box(g,0,.14,0,w,.28,d,PALETTE.stone);
 box(g,0,1.96,back+.12,w,3.32,.24,PALETTE.plaster);
 for(const side of [-1,1]){
  const x=side*(w/2-.14);
  box(g,x,1.96,0,.28,3.32,d,PALETTE.plaster);
  box(g,x,.55,0,.30,.55,d,PALETTE.stone);
  for(const z of [-1.8,.45]){
   box(g,x+side*.15,2.19,z,.10,1.20,1.30,PALETTE.wood);
   markNightEmitter(box(g,x+side*.21,2.19,z,.04,.96,1.04,PALETTE.glass));
   box(g,x+side*.25,2.19,z,.04,.96,.06,PALETTE.wood);
   box(g,x+side*.25,2.19,z,.04,.06,1.04,PALETTE.wood);
  }
 }
 // Four substantial piers separate the service bays; all stay inside the foundation.
 for(const x of [-4.4,-1.45,1.45,4.4]){
  box(g,x,.45,front-.18,.45,.48,.40,PALETTE.stone);
  box(g,x,2.01,front-.18,.29,2.72,.29,PALETTE.wood);
  box(g,x,3.27,front-.18,.48,.18,.42,PALETTE.oak);
 }
 box(g,0,3.45,front-.15,w,.49,.32,PALETTE.wood);
 box(g,0,3.13,front-.03,w,.12,.18,PALETTE.oak);
 // Central raised signboard and crest, part of the facade.
 box(g,0,3.54,front+.025,4.5,.68,.15,PALETTE.wood);
 box(g,0,3.54,front+.125,4.24,.53,.06,PALETTE.oak);
 for(const x of [-4.0,4.0]){
  box(g,x,2.75,front+.025,.20,.37,.17,PALETTE.wood);
  markNightEmitter(box(g,x,2.75,front+.14,.14,.26,.08,0xe9c783),"porch");
 }
 // Rear archive shelving remains behind the counters, not in the customer path.
 for(const x of [-2.9,0,2.9]){
  for(const y of [1.05,1.72,2.39])box(g,x,y,back+.44,2.35,.10,.50,PALETTE.wood);
  for(let i=0;i<4;i++)box(g,x-.84+i*.55,1.96,back+.42,.37,.36,.32,i%2?0xc5a16b:0x92714c);
 }
}
export function buildLivestockExchange({T,g,station,scale=2.4,box,mesh,roof,obstacles,makeSign,makeCounterSign}){
 const {width,depth,roofOverhang,counters}=LIVESTOCK_HALL;
 g.rotation.y=station.yaw;g.userData.building="livestock-trading-hall";
 buildShell({T,g,box,mesh},width,depth);
 for(const counter of counters)buildCounter({T,g,box,mesh,makeCounterSign},counter,depth/2);
 makeSign?.(g);
 const roofTiles=buildRoof(T,g,box,roof,width+2*roofOverhang,depth+2*roofOverhang);
 obstacles.push(livestockBounds(station,scale));
 return {roofTiles,counterCount:counters.length};
}
