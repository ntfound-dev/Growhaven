import {markNightEmitter} from "./night-lighting.mjs";
import {detailCottageWalls,decorateTable,detailCabinet} from "./cottage-details.mjs";
import {HOME_SEAT} from "../player/home-pose.mjs";
import {CROPS,VEGETABLES,STORAGE_ITEMS} from "../professions/farmer/crops.mjs";
import {buildFarmerToolRack} from "../professions/farmer/farmer-warehouse-scene.mjs";
import {buildProfessionToolRack} from "./profession-tool-scene.mjs";
import {rect,roomWalls} from "./rooms.mjs";

export function buildFarmCottage({T,group,box,ball,mesh,scene,milkJug,eggModel,v012Mode},x,z,name,variant){
 const g=group(x,z),shell=new T.Group(),roof=new T.Group(),furniture=new T.Group();
 g.add(shell,roof,furniture);
 const w=6.2,d=5.6,h=2.85,front=d/2,doorW=1.65,th=.22;
 const room={x,z,w,d,front,doorW,name,warehouse:variant,g,roof,shell,furniture,walls:[],colliders:[],open:false,progress:0};
 // Split the facade vertically rather than covering a full-height wall with
 // another coplanar box. End walls own the corner; side walls butt into them.
 const plinth=new T.Group();plinth.name="cottage-foundation";g.add(plinth);room.foundation=plinth;room.foundationSides=[];
 function wall(side,cx,cy,cz,ww,hh,dd){
  if(hh<1){const m=box(shell,cx,cy,cz,ww,hh,dd,0xe5cf9b);room.walls.push({side,m});return m;}
  const sideWall=side==="left"||side==="right",back=side==="back",frontWall=side==="front";
  const topW=sideWall?ww:ww+(back?th:th/2),topD=sideWall?dd-th:dd;
  const px=frontWall?cx+Math.sign(cx)*th/4:cx;
  const baseH=.52,capH=.10,cut=baseH+capH;
  const baseW=sideWall?ww+.10:topW+.10,baseD=sideWall?topD-.10:dd+.10;
  // Front door retains its exact original clear width.
  const width=frontWall?topW+.05:baseW;
  const center=frontWall?px+Math.sign(px)*.025:px;
  const foundation=box(plinth,center,baseH/2,cz,width,baseH,baseD,0x9c805e);foundation.name="foundation-stone";
  const cap=box(plinth,center,baseH+capH/2,cz,width,capH,baseD,0xc7aa7e);cap.name="foundation-cap";room.foundationSides.push({side,m:foundation},{side,m:cap});
  const upper=box(shell,px,(h+cut)/2,cz,topW,h-cut,topD,0xe5cf9b);
  upper.name="upper-wall";room.walls.push({side,m:upper});return upper;
 }
 function solid(cx,cz,ww,dd){room.colliders.push(rect(x+cx,z+cz,ww,dd))}
 // Floor with wooden planks, threshold and foundation.
 box(g,0,.035,0,w,.08,d,0x9e7750);
 for(let i=0;i<10;i++)box(g,-w/2+.31+i*.62,.082,0,.607,.02,d-.2,i%3===0?0xc2a177:0xb79669);
 box(g,0,.045,front+.31,doorW+.6,.09,.65,0xb5a18a);
 // Four walls; front has a real doorway, not a painted-on door.
 wall("back",0,h/2,-d/2,w,h,th);
 for(const s of [-1,1]){
  const side=s<0?"left":"right";wall(side,s*w/2,h/2,0,th,h,d);
  const fw=(w-doorW)/2,cx=s*(doorW/2+fw/2);
  wall("front",cx,h/2,front,fw,h,th);
 }
 wall("front",0,2.58,front,doorW,.54,th);
 room.colliders.push(...roomWalls(room));
 const trim=new T.Group();g.add(trim);
 for(const s of [-1,1]){room.walls.push({side:"front",m:box(trim,s*(doorW/2+.05),1.49,front,.13,1.74,.32,0x77543c)});box(trim,s*(doorW/2+.05),.31,front,.13,.62,.32,0x77543c)}
 room.walls.push({side:"front",m:box(trim,0,2.36,front,doorW+.3,.16,.32,0x77543c)});
 const hinge=new T.Group();hinge.position.set(-doorW/2,0,front);g.add(hinge);room.hinge=hinge;
 box(hinge,doorW/2,1.15,0,doorW-.06,2.25,.13,0x8e5e3c);
 for(const yy of [.32,1.14,1.94])box(hinge,doorW/2,yy,.08,doorW-.15,.09,.035,0x6f462e);
 ball(hinge,doorW-.22,1.12,.12,.085,0xe5b956);ball(hinge,doorW-.22,1.12,-.12,.085,0xe5b956);
 // Gable roof: two slopes, ridge and chimney. Roof is removed in cutaway mode.
 const slope=Math.atan2(1.45,w/2+.32),length=Math.hypot(w/2+.32,1.45);
 for(const s of [-1,1]){const r=box(roof,s*(w/2+.32)/2,h+.64,0,length,.20,d+.65,variant?0x68847a:0xad6244);r.rotation.z=-s*slope}
 box(roof,0,h+1.41,0,.17,.19,d+.68,0x79523e);
 if(!variant)box(roof,1.45,h+.89,-.85,.55,1.55,.55,0x815a46);
 // Roof shingle detail is instanced: both slopes cost a single extra draw call.
 const shingles=new T.InstancedMesh(new T.BoxGeometry(.49,.055,.62),new T.MeshStandardMaterial({color:0xffffff,roughness:.95}),154);
 const tile=new T.Object3D(),shade=new T.Color();let tileN=0;
 for(const side of [-1,1])for(let row=0;row<7;row++)for(let col=0;col<11;col++){
  const u=(row-3)*.48;tile.position.set(side*(w/2+.32)/2+u*Math.cos(slope),h+.64-side*u*Math.sin(slope)+.125,-(d+.65)/2+.30+col*.56);
  tile.rotation.set(0,0,-side*slope);tile.updateMatrix();shingles.setMatrixAt(tileN,tile.matrix);
  shade.setHex(variant?[0x68847a,0x78958a,0x607c73][(row+col)%3]:[0xad6244,0xbd7650,0xa45d41][(row+col)%3]);shingles.setColorAt(tileN++,shade);
 }
 shingles.count=tileN;shingles.castShadow=true;shingles.receiveShadow=true;roof.add(shingles);
 for(const side of [-1,1])for(const zEdge of [-d/2-.34,d/2+.34]){const fascia=box(roof,side*(w/2+.32)/2,h+.64,zEdge,length+.05,.18,.12,0x805a3f);fascia.rotation.z=-side*slope;}
 // Close the exposed gables with triangular wall panels.
 const shape=new T.Shape();shape.moveTo(-w/2,0);shape.lineTo(w/2,0);shape.lineTo(0,1.38);shape.closePath();
 for(const side of [-1,1]){const panel=mesh(roof,new T.ExtrudeGeometry(shape,{depth:.12,bevelEnabled:false}),variant?0xb28b5e:0xe5cf9b,0,h,side*(d/2)-.06)}
 if(variant){
  box(g,0,2.60,front+.20,1.76,.30,.11,0x785438);
  const signCanvas=document.createElement("canvas");signCanvas.width=256;signCanvas.height=48;const sc=signCanvas.getContext("2d");sc.fillStyle="#785438";sc.fillRect(0,0,256,48);sc.fillStyle="#f5e6bb";sc.font="bold 28px sans-serif";sc.textAlign="center";sc.textBaseline="middle";sc.fillText("WAREHOUSE",128,24);
  const st=new T.CanvasTexture(signCanvas);st.colorSpace=T.SRGBColorSpace;const sign=new T.Mesh(new T.PlaneGeometry(1.68,.29),new T.MeshBasicMaterial({map:st}));sign.position.set(0,2.60,front+.27);g.add(sign);
 }
 for(const s of [-1,1]){const win=markNightEmitter(box(shell,s*1.86,1.65,front+.13,1.02,.86,.10,0x6a99a3));room.walls.push({side:"front",m:win});for(const yy of [-.44,.44])room.walls.push({side:"front",m:box(shell,s*1.86,1.65+yy,front+.19,1.16,.08,.10,0xf0d6a0)});room.walls.push({side:"front",m:box(shell,s*1.86,1.65,front+.19,.08,.86,.10,0xf0d6a0)})}
 // Window boxes, timber corners and lanterns stay within the facade/roof footprint
 // and participate in the same camera cutaway as the front wall.
 for(const side of [-1,1]){
  const xw=side*1.86;
  room.walls.push({side:"front",m:box(shell,xw,1.12,front+.18,1.24,.22,.24,0x936b45)});
  if(!variant)for(let i=0;i<5;i++){const x=xw-.46+i*.23;room.walls.push({side:"front",m:ball(shell,x,1.27,front+.22,.12,i%2?0x7e9d56:0xdcb36d)});}
  for(const y of [.74,2.44])room.walls.push({side:"front",m:box(shell,side*(w/2-.12),y,front+.11,.19,.26,.12,0x886443)});
  room.walls.push({side:"front",m:box(shell,side*(doorW/2+.37),2.0,front+.17,.16,.27,.20,0x72543d)});
  room.walls.push({side:"front",m:markNightEmitter(box(shell,side*(doorW/2+.37),2.0,front+.28,.10,.17,.06,0xe5b966),"porch")});
 }
 detailCottageWalls({parent:shell,box,w,d,h,warehouse:variant,add:(side,m)=>room.walls.push({side,m})});
 // Interior furniture sits on the same walkable world, with independent collision.
 if(!variant){
 box(furniture,-1.8,.34,-1.6,1.52,.51,1.8,0x805b41);box(furniture,-1.8,.67,-1.6,1.42,.22,1.72,0xf2e6ce);box(furniture,-1.8,.83,-1.97,1.28,.18,.58,0xe7eee4);box(furniture,-1.8,.81,-1.23,1.42,.13,1.04,variant?0x658c84:0xb96c55);box(furniture,-1.8,.85,-2.48,1.55,1.02,.16,0x6c4d38);solid(-2.04,-1.72,1.99,2.05);
 // Quilt stitching and timber bed details, within the original furniture footprint.
 for(const dx of [-.47,0,.47])box(furniture,-1.8+dx,.882,-1.23,.025,.013,.98,0xdba58b);
 for(const dz of [-1.58,-1.23,-.88])box(furniture,-1.8,.882,dz,1.36,.013,.025,0xdba58b);
 box(furniture,-1.8,.888,-.77,1.39,.016,.12,0xe4b58c);
 for(const xx of [-2.46,-1.14])box(furniture,xx,.22,-.79,.12,.40,.12,0x6c4d38);
 box(furniture,1.95,.53,-1.95,1.38,.96,.91,0x996c47);box(furniture,1.95,1.04,-1.95,1.51,.13,1.03,0xc79d62);solid(2.12,-2.06,1.76,1.36);
 for(let i=0;i<3;i++){box(furniture,1.95,.33+i*.29,-1.45,1.15,.23,.06,0xb38353);detailCabinet(furniture,box,1.95,.33+i*.29,-1.40);}
 box(furniture,2.04,.69,.38,1.37,.13,1.06,0xc89b61);for(const xx of [1.5,2.58])for(const zz of [0,.76])box(furniture,xx,.36,zz,.12,.60,.12,0x845b41);solid(2.14,.38,1.72,1.16);
  // Small wooden stool beside the table, with a clear aisle to the door.
  box(furniture,HOME_SEAT.x,HOME_SEAT.top-.05,HOME_SEAT.z,.54,.10,.54,0xc89b61);for(const dx of [-.19,.19])for(const dz of [-.19,.19])box(furniture,HOME_SEAT.x+dx,.17,HOME_SEAT.z+dz,.075,.34,.075,0x845b41);solid(HOME_SEAT.x,HOME_SEAT.z,.54,.54);
 decorateTable(furniture,box,1.85,.762,.38,"farm");
 const vase=mesh(furniture,new T.CylinderGeometry(.12,.17,.25,9),0x6e9790,2.18,.9,.34);ball(furniture,2.18,1.12,.34,.20,0x71964a);
 box(furniture,0,.108,-.33,1.42,.015,1.62,0x69877a);for(const s of [-1,1])box(furniture,s*.63,.12,-.33,.08,.015,1.45,0xe3c58b);
 }else{
  // Walkable storage room: racks at the rear and sides, open central aisle.
  const stored=Object.fromEntries(STORAGE_ITEMS.map(k=>[k,[]]));room.stored=stored;
  for(const side of [-1,1]){
   const xx=side*2.17;
   for(const zz of [-2.24,-.75])for(const yy of [.10,1.12])box(furniture,xx,yy,zz,.98,.13,1.45,0xa77b4a);
   for(const dx of [-.48,.48])for(const zz of [-2.95,-1.52,-.03])box(furniture,xx+dx,.82,zz+.25,.11,1.63,.11,0x745337);
   solid(xx,-1.48,1.14,2.90);
  }
  const counter=group(x,z);g.remove(counter);scene.remove(counter);g.add(counter);counter.position.set(0,0,-2.06);
  box(counter,0,.43,0,1.30,.70,.84,0x92704a);box(counter,0,.84,0,1.48,.14,.96,0xd1ae76);solid(0,-2.06,1.48,.96);
  for(let i=0;i<6;i++){
   const sack=new T.Group();furniture.add(sack);sack.position.set(-2.17,.32+Math.floor(i/3)*1.02,-2.20+(i%3)*.52);
   const bag=ball(sack,0,0,0,.25,0xd5b780);bag.scale.set(.9,1.17,.9);box(sack,0,.24,0,.15,.09,.15,0x987340);stored.wheat.push(sack);
   const crate=new T.Group();furniture.add(crate);crate.position.set(2.17,.34+Math.floor(i/3)*1.02,-2.20+(i%3)*.52);
   box(crate,0,0,0,.43,.40,.43,0xa97b49);for(const yy of [-.12,.12])box(crate,0,yy,.225,.43,.065,.03,0xe0b17a);stored.seeds.push(crate);
  }
  for(let i=0;i<3;i++){const bottle=new T.Group();counter.add(bottle);bottle.position.set(-.43+i*.42,.98,.03);milkJug(bottle);stored.milk.push(bottle)}
  for(let i=0;i<4;i++){const egg=eggModel(counter,-.45+i*.28,.93,.28);stored.eggs.push(egg)}
  for(let i=0;i<VEGETABLES.length;i++){
   const id=VEGETABLES[i],c=CROPS[id],side=i%2?1:-1,x=side*2.17,z=-.89+Math.floor(i/2)*.24,y=1.28;
   const display=new T.Group();furniture.add(display);display.position.set(x,y,z);
   for(let k=0;k<3;k++){const item=ball(display,(k-1)*.11,0,0,.085,c.color);item.scale.set(id==="carrot"?.55:1,id==="carrot"||id==="corn"?1.6:.85,1)}
   stored[id].push(display);
   const seedBag=ball(furniture,x,.28,z,.095,0xd9be8b);seedBag.scale.set(.85,1.2,.85);stored[c.seedKey].push(seedBag);
  }
  room.storagePoint={x,z:z-.77};
  if(v012Mode){room.farmerRack=buildFarmerToolRack({T,parent:furniture,box,mesh});room.ranchRack=buildProfessionToolRack({T,parent:furniture,box,mesh,role:"Rancher",positions:[[-2.17,.22,-2.05],[-2.17,1.2,-1.35],[2.17,.65,-1.95],[2.17,.2,-.75],[0,.93,-2.06]]});room.ranchRack.root.visible=false;}
 }
 box(furniture,0,2.54,-.6,.32,.12,.32,0x76543a);markNightEmitter(box(furniture,0,2.42,-.6,.22,.16,.22,0xe9c98b),"window");
 const lamp=new T.PointLight(0xffd6a0,6,8,2);lamp.position.set(0,2.2,-.6);lamp.visible=false;g.add(lamp);room.lamp=lamp;
 return room;
}
