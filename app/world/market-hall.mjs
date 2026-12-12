import {marketRoom,marketCollision,MARKET_STALLS} from "../village/market-layout.mjs?rev=general-market-v2";
import {markNightEmitter} from "./night-lighting.mjs";
import {buildMarketGoods} from "./market-goods.mjs";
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
// Curved lintel built from a single extruded profile, not decorative floating blocks.
function arch(T,mesh,g,cx,z,span,spring,rise,top,color){
 const half=span/2,shape=new T.Shape();shape.moveTo(-half,top);shape.lineTo(-half,spring);
 for(let i=0;i<=20;i++){const a=Math.PI-i*Math.PI/20;shape.lineTo(Math.cos(a)*half,spring+Math.sin(a)*rise);}
 shape.lineTo(half,top);shape.closePath();
 const geometry=new T.ExtrudeGeometry(shape,{depth:.24,bevelEnabled:false,curveSegments:8});
 const lintel=mesh(g,geometry,color,cx,0,z-.12);lintel.name="market-arch";
 return lintel;
}
function pillar(box,g,x,z){
 box(g,x,.30,z,.43,.60,.43,C.stone);box(g,x,1.76,z,.26,2.46,.28,C.wood);
 box(g,x,2.98,z,.43,.19,.43,C.oak);
}
function lantern(box,g,x,z,y,kind){
 box(g,x,y+.19,z,.25,.10,.25,C.wood);
 markNightEmitter(box(g,x,y,z,.18,.28,.18,0xe9c483),kind);
 for(const a of [-1,1])for(const b of [-1,1])box(g,x+a*.10,y,z+b*.10,.027,.30,.027,C.wood);
 box(g,x,y-.18,z,.25,.08,.25,C.wood);
}
function buildStall({T,g,box,mesh,makeSign},s){
 const p=new T.Group();p.name="market-stall-"+s.id;p.position.set(s.x,0,s.z);p.rotation.y=s.x<0?Math.PI/2:-Math.PI/2;g.add(p);
 const w=s.d,d=s.w,front=d/2;
 box(p,0,.64,0,w,1.03,d,C.wood);box(p,0,1.19,0,w,.13,d,C.oak);
 // Contrasting painted counter panels and timber corner joinery.
 box(p,0,.68,front-.016,w-.19,.68,.036,s.color);
 for(const x of [-w/2+.09,0,w/2-.09])box(p,x,.68,front+.004,.075,.73,.045,C.wood);
 buildMarketGoods({T,p,box,mesh},s.id);
 // A distinct shop canopy and a proper facing sign above each display.
 for(const x of [-w/2+.08,w/2-.08])box(p,x,1.99,-front+.10,.10,1.48,.10,C.wood);
 box(p,0,2.60,-front+.11,w,.36,.12,s.color);
 const canopy=new T.Group();p.add(canopy);
 for(let i=0;i<6;i++){
  const x=-w/2+(i+.5)*w/6;
  const strip=box(canopy,x,2.64,-.35,w/6-.012,.065,1.45,i%2?C.cream:s.color);strip.rotation.x=.13;
  box(canopy,x,2.48,.37,w/6-.012,.20,.045,i%2?C.cream:s.color);
 }
 makeSign?.(p,s.label,{width:w-.12,height:.30,y:2.82,depth:.42});
 // Back shelf is inside the original stall footprint; no extra collider.
 box(p,0,1.84,-front+.15,w-.17,.09,.25,C.oak);
 for(const x of [-.53,0,.53])box(p,x,2.02,-front+.16,.32,.28,.20,C.cream);
 return p;
}
function buildFront({T,g,box,mesh,roof,makeSign},h){
 const {w,front,doorW}=h,facade=new T.Group();facade.name="market-arcade";g.add(facade);
 const half=w/2,flank=(w-doorW)/2,centers=[-doorW/2-flank/2,0,doorW/2+flank/2];
 // The flanking bays have visible waist-high stone walls, matching existing collision.
 for(const side of [-1,1]){
  const cx=side*centers[2];
  box(facade,cx,.48,front,flank,.96,.24,C.stone);
  box(facade,cx,1.00,front,flank,.12,.34,C.oak);
 }
 for(const x of [-half+.14,-doorW/2,doorW/2,half-.14])pillar(box,facade,x,front);
 for(let i=0;i<3;i++)arch(T,mesh,facade,centers[i],front,i===1?doorW:flank,2.06,.91,3.63,C.wood);
 box(facade,0,3.66,front,w,.21,.32,C.oak);
 // Striped cloth awnings on the two display bays. Center remains an open entrance.
 for(const cx of [centers[0],centers[2]]){
  for(let i=0;i<8;i++){const x=cx-flank/2+(i+.5)*flank/8;const m=box(facade,x,2.94,front+.47,flank/8-.012,.07,.88,i%2?C.cream:C.roof);m.rotation.x=.20;box(facade,x,2.75,front+.89,flank/8-.012,.20,.055,i%2?C.cream:C.roof);}
 }
 for(const x of [-doorW/2-.18,doorW/2+.18])lantern(box,facade,x,front+.27,2.21,"porch");
 // Projecting center gable makes the entrance unmistakable from the town road.
 const entrance=new T.Group();entrance.position.z=front+.15;facade.add(entrance);
 const gable=mesh(entrance,new T.ExtrudeGeometry((()=>{const s=new T.Shape();s.moveTo(-2.05,0);s.lineTo(2.05,0);s.lineTo(0,1.18);s.closePath();return s;})(),{depth:.15,bevelEnabled:false}),C.wall,0,3.70,.71);
 gable.name="market-entrance-gable";
 roof(entrance,4.5,2.0,3.70,C.roof);
 for(const side of [-1,1]){const beam=box(entrance,side*1.07,4.30,.90,2.49,.13,.18,C.wood);beam.rotation.z=-side*Math.atan2(1.18,2.05);}
 box(entrance,0,3.94,.91,3.42,.53,.12,C.wood);
 makeSign?.(entrance,"Market Hall",{width:3.20,height:.43,y:3.94,depth:.99});
 return facade;
}
export function buildMarketHall({T,station,scale,g,box,mesh,roof,obstacles,makeSign}){
 const h=marketRoom(station,scale),{w,d}=h,top=new T.Group(),walls=[];g.add(top);g.name="general-market-arcade";
 box(g,0,.06,0,w,.12,d,C.stone);
 // Alternating floorboards and a stone central arcade.
 for(let i=0;i<18;i++)box(g,-w/2+(i+.5)*w/18,.13,0,w/18-.02,.025,d-.12,i%2?0xc49f75:0xcfae85);
 const back=new T.Group();g.add(back);walls.push(back);
 box(back,0,1.82,-d/2,w,3.64,.22,C.wall);
 box(back,0,.42,-d/2+.13,w,.70,.12,C.stone);
 for(const x of [-3.45,0,3.45]){
  box(back,x,2.27,-d/2+.14,1.42,1.15,.10,C.wood);
  markNightEmitter(box(back,x,2.27,-d/2+.205,1.20,.93,.05,0x8ba7a1));
  box(back,x,2.27,-d/2+.245,.065,.93,.05,C.wood);
 }
 // Side colonnades have a visible low wall along the entire collision boundary.
 for(const side of [-1,1]){
  const wing=new T.Group(),x=side*w/2;wing.position.x=x;wing.rotation.y=side*Math.PI/2;g.add(wing);walls.push(wing);
  box(wing,0,.48,0,d,.96,.24,C.stone);box(wing,0,1.00,0,d,.12,.34,C.oak);
  for(const a of [-d/2+.13,0,d/2-.13])pillar(box,wing,a,0);
  for(const a of [-d/4,d/4])arch(T,mesh,wing,a,0,d/2,2.06,.91,3.63,C.wood);
  box(wing,0,3.66,0,d,.21,.32,C.oak);
  for(const a of [-2.5,0,2.5])lantern(box,wing,a,-.20,2.22,"interior");
 }
 const facade=buildFront({T,g,box,mesh,roof,makeSign},h);
 const tiles=timberRoof({T,g:top,box,roof},w,d);
 for(const z of [-2.5,0,2.5])box(top,0,3.72,z,w,.16,.18,C.wood);
 const stalls=MARKET_STALLS.map(s=>buildStall({T,g,box,mesh,makeSign},s));
 box(g,0,.15,0,2.55,.025,d-.30,0xb8a27e);
 for(const side of [-1,1])for(let i=0;i<9;i++)box(g,side*1.20,.17,-d/2+.45+i*.91,.10,.012,.60,i%2?C.oak:C.wood);
 obstacles.push(...marketCollision(h));
 return {id:"market",h,top,ceiling:null,walls,exterior:[facade],fadeMeshes:[facade],roofTiles:tiles,stallCount:stalls.length,architecture:"arcade-market",stalls};
}
