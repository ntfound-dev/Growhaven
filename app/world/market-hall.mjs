import {marketRoom,marketCollision,MARKET_STALLS} from "../village/market-layout.mjs?rev=general-market-v2";
import {markNightEmitter} from "./night-lighting.mjs";
const C=Object.freeze({stone:0xb8ac95,wall:0xe7d6b4,wood:0x745035,oak:0xb38b58,roof:0xa65e43,cream:0xf0dfbc});
function timberRoof({T,g,box,roof},w,d){
 const root=new T.Group();root.rotation.y=Math.PI/2;g.add(root);
 const width=d+.64,length=w+.64,y=3.85,rise=1.2;
 roof(root,width,length,y,C.roof);
 const rows=10,cols=20,tiles=new T.InstancedMesh(new T.BoxGeometry(width/2/rows+.035,.06,length/cols+.015),new T.MeshStandardMaterial({color:0xffffff,roughness:.94}),2*rows*cols);
 const o=new T.Object3D(),c=new T.Color(),palette=[0xa65e43,0xb67554,0x9c573f,0xb98260],slope=Math.atan2(rise,width/2);let i=0;
 for(const side of [-1,1])for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
  const x=side*(row+.5)*width/2/rows;
  o.position.set(x,y+rise*(1-Math.abs(x)/(width/2))+.045,-length/2+(col+.5)*length/cols);o.rotation.set(0,0,-side*slope);o.updateMatrix();tiles.setMatrixAt(i,o.matrix);tiles.setColorAt(i++,c.set(palette[(row*3+col*7+(side===1?1:0))%4]));
 }
 tiles.computeBoundingSphere();tiles.receiveShadow=true;root.add(tiles);
 box(g,0,y+rise+.045,0,length,.14,.2,C.roof);
 for(const side of [-1,1])box(g,0,y-.05,side*width/2,length,.16,.17,C.wood);
 return tiles.count;
}
function buildStall({T,g,box,mesh,makeSign},s){
 // In local coordinates +Z faces the aisle; the layout footprint is in world coordinates.
 const p=new T.Group();p.position.set(s.x,0,s.z);p.rotation.y=s.x<0?Math.PI/2:-Math.PI/2;g.add(p);
 const w=s.d,d=s.w,front=d/2;
 box(p,0,.64,0,w,1.03,d,C.wood);box(p,0,1.19,0,w,.13,d,C.oak);
 for(const x of [-.61,0,.61])box(p,x,.65,front-.015,.52,.60,.025,0x926c47);
 const tray=(x,z)=>box(p,x,1.37,z,.52,.20,.67,C.wood);
 for(let i=0;i<3;i++){
  const x=(i-1)*.60,z=.65;tray(x,z);
  if(s.id==="services"){box(p,x,1.51,z,.42,.065,.49,C.cream);box(p,x,1.55,z,.02,.018,.45,C.wood);continue;}
  if(s.id==="craftsman"){
   for(let j=0;j<3;j++)box(p,x,1.54+j*.10,z,.38,.085,.48,[0x929c99,0xa77b4e,0xc6b08c][i]);continue;
  }
  if(s.id==="farmer"||s.id==="rancher"){
   const sack=mesh(p,new T.IcosahedronGeometry(.22,1),i===0?0xc2a471:i===1?0xb9ad7b:0x9b8053,x,1.63,z);sack.scale.set(.82,1.12,.86);
   box(p,x,1.80,z,.18,.055,.16,C.wood);box(p,x,1.64,z+.19,.17,.17,.018,s.color);continue;
  }
  if(s.id==="daily"&&i===2){
   mesh(p,new T.CylinderGeometry(.12,.15,.32,10),0x8eb9c0,x,1.61,z);box(p,x,1.80,z,.14,.07,.14,C.cream);continue;
  }
  for(let j=0;j<3;j++){const m=mesh(p,new T.IcosahedronGeometry(.13,1),s.id==="daily"?0xd4a461:[0xe4ce92,0x87a15b,0xb75e44][i],x+(j-1)*.13,1.53,z);m.scale.set(s.id==="daily"?1.5:.9,.9,.85);}
 }
 for(const x of [-w/2+.08,w/2-.08])box(p,x,1.96,-front+.12,.09,1.50,.09,C.wood);
 box(p,0,2.56,-front+.12,w,.49,.12,s.color);
 makeSign?.(p,s.label,{width:w-.12,height:.31,y:2.56,depth:-front+.20});
}
export function buildMarketHall({T,station,scale,g,box,mesh,roof,obstacles,makeSign}){
 const h=marketRoom(station,scale),{w,d,front,doorW}=h,top=new T.Group(),facade=new T.Group(),walls=[];g.add(top,facade);
 box(g,0,.06,0,w,.12,d,C.stone);
 for(let i=0;i<18;i++)box(g,-w/2+(i+.5)*w/18,.13,0,w/18-.02,.025,d-.12,i%2?0xc49f75:0xcfae85);
 const wall=(p,x,z,ww,dd)=>box(p,x,1.82,z,ww,3.64,dd,C.wall);
 walls.push(wall(g,0,-d/2,w,.22));
 for(const side of [-1,1]){
  const x=side*w/2,wing=new T.Group();g.add(wing);wall(wing,x,0,.22,d);walls.push(wing);
  const fw=(w-doorW)/2,cx=side*(doorW/2+fw/2);wall(facade,cx,front,fw,.22);
  for(const z of [-d/2+.25,0,d/2-.25])box(wing,x,1.82,z,.24,3.64,.24,C.wood);
  box(wing,x,.42,0,.26,.7,d,C.stone);
  box(facade,cx,.42,front+.03,fw,.70,.24,C.stone);
  box(facade,cx,2.06,front+.14,1.80,1.25,.11,C.wood);
  markNightEmitter(box(facade,cx,2.06,front+.21,1.54,1.0,.06,0x8ba7a1));
  box(facade,cx,2.06,front+.26,.09,1.0,.05,C.wood);box(facade,cx,2.06,front+.26,1.54,.09,.05,C.wood);
  for(const a of [doorW/2+.12,w/2-.14]){box(facade,side*a,1.75,front+.10,.26,3.5,.30,C.wood);box(facade,side*a,.31,front+.11,.4,.52,.40,C.stone);}
  for(let i=0;i<7;i++){const m=box(facade,cx-1.12+i*.37,2.99,front+.43,.365,.08,.78,i%2?C.cream:C.roof);m.rotation.x=.20;}
 }
 box(facade,0,3.40,front,doorW,.48,.25,C.wall);
 box(facade,0,3.61,front+.13,w,.24,.30,C.wood);
 for(let i=0;i<=10;i++){const a=Math.PI*i/10,m=box(facade,Math.cos(a)*1.63,2.26+Math.sin(a)*.8,front+.16,.31,.20,.22,C.stone);m.rotation.z=a-Math.PI/2;}
 makeSign?.(facade,"Market Hall",{width:3.2,height:.44,y:3.40,depth:front+.30});
 for(const side of [-1,1]){box(facade,side*1.97,2.70,front+.25,.23,.37,.22,C.wood);markNightEmitter(box(facade,side*1.97,2.70,front+.38,.15,.27,.08,0xe8c27c),"porch");}
 const tiles=timberRoof({T,g:top,box,roof},w,d);
 for(const z of [-2.5,0,2.5])box(top,0,3.72,z,w,.16,.18,C.wood);
 // Wall lamps remain visible when the roof cuts away.
 for(const side of [-1,1])for(const z of [-2.5,0,2.5]){box(g,side*(w/2-.20),2.98,z,.22,.36,.27,C.wood);markNightEmitter(box(g,side*(w/2-.34),2.96,z,.10,.24,.19,0xe9c483),"interior");}
 for(const s of MARKET_STALLS)buildStall({T,g,box,mesh,makeSign},s);
 box(g,0,.15,0,2.55,.025,d-.30,0xb8a27e);
 for(const side of [-1,1])box(g,side*1.20,.17,0,.045,.012,d-.40,C.wood);
 obstacles.push(...marketCollision(h));
 return {id:"market",h,top,ceiling:null,walls,exterior:[facade],fadeMeshes:[facade],roofTiles:tiles,stallCount:MARKET_STALLS.length};
}
