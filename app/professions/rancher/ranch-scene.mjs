import {animalAtSlot} from "../../world/profession-tool-scene.mjs";
import {CATTLE_BARN,CATTLE_ROOF,RANCH_GATES,cattleGateParts,cattleRearWallSegments,COW_STALLS,STALL_FEED,STALL_WATER,cowWorkTarget,CHICKEN_RUN,HEN_MANURE_POINTS,RANCH_PROCESS_STATIONS,APIARY,ranchAnimalCounts,ranchFenceSegments} from "./ranch-layout.mjs?v=ranch18";
import {createRanchActors} from "./ranch-actors.mjs?v=ranch18";
import {createManurePiles} from "./ranch-manure.mjs?v=ranch18";
import {createRanchGates} from "./ranch-gates.mjs?v=ranch18";
import {buildChickenCoop} from "./ranch-hens.mjs?v=ranch18";
import {buildApiary} from "./ranch-apiary.mjs?v=ranch18";
import {buildRanchAnnex} from "./ranch-annex-scene.mjs";

// Only presentation. Static timber and building meshes are batched by color.
export function buildRanchScene(T,root,{expanded=false,productionStations=false}={}){
 const batches=new Map(),roofBatches=new Map(),dummy=new T.Object3D(),unit=new T.BoxGeometry(1,1,1);let buildingRoof=false;const roofMeshes=[];
 const wood=0x88623d,rail=0xc5a16b,roof=0xa36a46,cream=0xe4cda2;
 function block(x,y,z,w,h,d,color,tilt=0,tiltX=0){
  const batch=buildingRoof?roofBatches:batches;if(!batch.has(color))batch.set(color,[]);
  dummy.position.set(x,y,z);dummy.rotation.set(tiltX,0,tilt);dummy.scale.set(w,h,d);dummy.updateMatrix();batch.get(color).push(dummy.matrix.clone());
 }
 function fence(s){
  for(const e of ranchFenceSegments(s)){
   const vertical=e.d>e.w,len=Math.max(e.w,e.d),n=Math.ceil(len/1.8);
   for(const y of [.32,.77])block(e.x,y,e.z,e.w,.13,e.d,rail);
   for(let j=0;j<=n;j++){const k=-len/2+j*len/n;block(e.x+(vertical?0:k),.55,e.z+(vertical?k:0),.2,1.1,.2,wood);}
  }
  if(s.gate&&s.kind!=="cow"&&s.kind!=="hen"&&s.kind!=="honey"){const z=s.z+(s.kind==="cow"?1:-1)*s.d/2;for(const side of [-1,1]){block(s.x+side*s.gate/2,.77,z,.25,1.54,.25,wood);block(s.x+side*(s.gate/2+.64),.65,z,1.28,.14,.13,wood);block(s.x+side*(s.gate/2+.64),.32,z,1.28,.14,.13,wood);}}
 }
 function floor(s,color){block(s.x,.025,s.z,s.w-.12,.06,s.d-.12,color);}
 function shelter(x,z,w,d){
  for(const a of [-1,1])for(const b of [-1,1])block(x+a*(w/2-.2),1.25,z+b*(d/2-.2),.2,2.5,.2,wood);
  block(x,1.15,z-d/2,w,2.3,.14,cream);
  for(const side of [-1,1]){
   block(x+side*w/4,2.65,z,w*.56,.18,d+.65,roof,-side*.25);
   block(x+side*w/2,1,z-.6,.14,2,Math.max(.5,d-1.2),wood);
  }
  block(x,3,z,.15,.18,d+.72,wood);
 }
 function sign(label,x,z){
  const canvas=document.createElement("canvas");canvas.width=512;canvas.height=112;
  const c=canvas.getContext("2d");c.fillStyle="#795733";c.fillRect(0,0,512,112);c.strokeStyle="#e4cda2";c.lineWidth=5;c.strokeRect(8,8,496,96);c.fillStyle="#fff0d6";c.font="bold 36px Georgia";c.textAlign="center";c.textBaseline="middle";c.fillText(label,256,56,470);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const board=new T.Sprite(new T.SpriteMaterial({map}));board.position.set(x,1.55,z);board.scale.set(3.8,.83,1);root.add(board);
  for(const dx of [-1.55,1.55])block(x+dx,.52,z,.14,1.04,.14,wood);
 }
 if(productionStations)for(const s of RANCH_PROCESS_STATIONS){
  const x=s.fixtureX,z=s.fixtureZ;
  block(x,.07,z,s.w,.14,s.d,0xb59c69);
  if(s.zone==="feedMill"){
   block(x,.48,z,1.72,.72,1.04,wood);block(x,.91,z,1.9,.16,1.17,rail);
   block(x-.35,1.18,z,.7,.44,.72,0x726b5b);block(x-.35,1.47,z,.92,.13,.87,0xc5a16b);
   block(x+.54,1.03,z,.55,.22,.58,0xd0ba86);block(x+.72,.65,z+.4,.39,.55,.38,0xb9a477);
  }else{
   block(x,.39,z,1.85,.58,1.12,0x87623e);block(x,.72,z,1.65,.14,.93,0x6d5136);
   for(const side of [-1,1])block(x+side*.96,.54,z,.13,.86,1.18,rail);
  }
  sign(s.label,x,z-.43);
 }
 const feedPiles=[],waterSurfaces=[];
 const bladeGeo=new T.BoxGeometry(1,1,1),bladeMats=[0x688941,0x86a252,0xa7b65b,0xb9a45e].map(color=>new T.MeshStandardMaterial({color,roughness:1}));
 const barn=CATTLE_BARN;
 floor(barn,0xb59c69);fence(barn);
 for(const g of RANCH_GATES){
  for(const part of cattleGateParts(g)){
   if(part.post){block(part.x,.83,part.z,part.w,1.66,part.d,wood);block(part.x,1.68,part.z,.32,.12,.32,rail);}
   // Moving leaves are rendered separately by createRanchGates.
  }
  // The lintel is above avatar height; hinged leaves are attached to the posts.
  block(g.x,2.56,g.z,g.width+.48,.22,.27,wood);
  for(const dir of [-1,1])block(g.x+dir*g.width/2,2.04,g.z,.24,.78,.24,wood);
 }
 // Ventilated continuous roof covers every cow and both troughs.
 const {z:rearZ,w:roofWidth,d:roofDepth}=CATTLE_ROOF;
 for(const x of [-10.65,-7,-3.5,0,3.5,7,10.65]){
  block(x,1.65,-9.72,.23,3.3,.23,wood);
  if(x!==0)block(x,1.65,-17.82,.23,3.3,.23,wood);
 }
 for(const wall of cattleRearWallSegments())for(let i=0;i<7;i++)block(wall.x,.22+i*.35,wall.z,wall.w,.31,wall.d,i%2?0xb89062:0xc6a172);
 // Rear doorway has its own high header instead of a central blocking post.
 block(0,3.19,-17.82,barn.rearGate+.45,.22,.24,wood);
 for(const x of [-10.65,10.65])for(const y of [2.84,3.15])block(x,y,rearZ,.18,.16,8.1,wood);
 buildingRoof=true;
 for(const side of [-1,1]){
  for(let j=0;j<15;j++){const off=(j+.5)*roofDepth/30,zz=rearZ+side*off;
   block(0,4.35-off*.22,zz,roofWidth,.16,.37,(j%3===0?0xb87a4e:side<0?0xa86a47:0xb3734b),0,side*.216);
  }
  block(0,3.26,rearZ+side*roofDepth/2,roofWidth+.1,.22,.20,wood);
 }
 block(0,4.40,rearZ,roofWidth+.1,.22,.25,wood);
 buildingRoof=false;
 // Front service aisle is unobstructed; six individual cow bays have feed and water.
 block(0,.067,-8.35,20.9,.035,3.1,0xd6c19a);
 block(0,.067,-16.4,21.6,.035,2.7,0xc5b28e);
 // Open side access to the rear service aisle. No gate rail spans the entrance.
 for(const z of [barn.serviceZ-barn.serviceGate/2,barn.serviceZ+barn.serviceGate/2])block(barn.x+barn.w/2,.77,z,.23,1.54,.23,wood);
 function trough(s,v,water){
  const x=s.x+v.x,z=s.z+v.z;block(x,.28,z,v.w,.44,v.d,water?0x8c9c9b:wood);
  for(const side of [-1,1]){block(x,.54,z+side*(v.d/2-.045),v.w,.22,.09,water?0xc4c9b9:rail);block(x+side*(v.w/2-.05),.54,z,.1,.22,v.d,water?0xc4c9b9:rail);}
  block(x,.36,z,v.w-.20,.045,v.d-.18,water?0x748f91:0x997e50);
  if(water){const fill=new T.Group();fill.position.set(x,.53,z);root.add(fill);const liquid=new T.Mesh(unit,new T.MeshStandardMaterial({color:0x539db4,roughness:.28}));liquid.scale.set(v.w-.20,.035,v.d-.18);fill.add(liquid);const glint=new T.Mesh(unit,new T.MeshStandardMaterial({color:0xa3d4d6,roughness:.3}));glint.position.set(-.16,.024,.07);glint.scale.set(.43,.012,.055);fill.add(glint);waterSurfaces.push(fill);}
  else{const pile=new T.Group();pile.position.set(x,.50,z);root.add(pile);for(let k=0;k<4;k++){const blades=new T.InstancedMesh(bladeGeo,bladeMats[k],16);for(let i=0;i<16;i++){const n=i*4+k,xx=((n*37%61)/60-.5)*(v.w-.23),zz=((n*19%59)/58-.5)*(v.d-.21);dummy.position.set(xx,.055+(n%3)*.022,zz);dummy.scale.set(.045,.07,.12+(n%4)*.025);dummy.rotation.set(.4+n*.19,n*2.4,.2+n*.31);dummy.updateMatrix();blades.setMatrixAt(i,dummy.matrix);}blades.castShadow=true;blades.computeBoundingSphere();pile.add(blades);}feedPiles.push(pile);}
 }
 for(const s of COW_STALLS){
  block(s.x,.10,s.z,s.w-.15,.13,s.d-.18,0xc7aa70);
  for(const side of [-1,1]){block(s.x+side*(s.w/2-.10),.6,s.z,.14,.13,s.d,rail);for(const dz of [-2.6,0,2.6])block(s.x+side*(s.w/2-.10),.55,s.z+dz,.16,1.1,.16,wood);}
  trough(s,STALL_FEED,false);trough(s,STALL_WATER,true);
  block(s.x-.85,.31,s.z-2.15,.72,.58,.8,0xd7b15c);
 }
 sign("CATTLE BARN",barn.x+5.9,barn.z+barn.d/2-.18);
 sign("MILK & MANURE",barn.x+5.9,barn.z-barn.d/2-.35);
 const c=CHICKEN_RUN;floor(c,0xc2aa7c);fence(c);
 const chickens=buildChickenCoop(T,root,block);
 // Small physical sign fixed to the gate header, rather than a floating billboard.
 const coopCanvas=document.createElement("canvas");coopCanvas.width=512;coopCanvas.height=96;
 const cc=coopCanvas.getContext("2d");cc.fillStyle="#795733";cc.fillRect(0,0,512,96);cc.strokeStyle="#e4cda2";cc.lineWidth=4;cc.strokeRect(5,5,502,86);cc.fillStyle="#fff0d6";cc.font="bold 36px Georgia";cc.textAlign="center";cc.textBaseline="middle";cc.fillText("CHICKEN COOP",256,48);
 const coopMap=new T.CanvasTexture(coopCanvas);coopMap.colorSpace=T.SRGBColorSpace;
 const coopBoard=new T.Mesh(new T.PlaneGeometry(2.42,.45),new T.MeshBasicMaterial({map:coopMap}));coopBoard.position.set(c.x,2.56,c.z-c.d/2-.155);coopBoard.rotation.y=Math.PI;root.add(coopBoard);
 const a=APIARY;floor(a,0xa7b379);fence(a);
 const apiary=buildApiary(T,root,block);
 // Low paths between the rows and small fixed sign above the gate.
 block(a.x,.066,11.96,10.4,.025,1.65,0xd2c29a);
 block(a.x,.066,15.25,10.4,.025,1.42,0xd2c29a);
 for(const x of [10.2,13.8])block(x,.066,11.9,1.45,.025,7.9,0xd2c29a);
 const apiCanvas=document.createElement("canvas");apiCanvas.width=512;apiCanvas.height=96;
 const ac=apiCanvas.getContext("2d");ac.fillStyle="#795733";ac.fillRect(0,0,512,96);ac.strokeStyle="#e4cda2";ac.lineWidth=4;ac.strokeRect(5,5,502,86);ac.fillStyle="#fff0d6";ac.font="bold 36px Georgia";ac.textAlign="center";ac.textBaseline="middle";ac.fillText("APIARY",256,48);
 const apiMap=new T.CanvasTexture(apiCanvas);apiMap.colorSpace=T.SRGBColorSpace;const apiBoard=new T.Mesh(new T.PlaneGeometry(2.42,.45),new T.MeshBasicMaterial({map:apiMap}));apiBoard.position.set(a.x,2.56,a.z-a.d/2-.155);apiBoard.rotation.y=Math.PI;root.add(apiBoard);
 for(const [batch,isRoof] of [[batches,false],[roofBatches,true]])for(const [color,matrices] of batch){const mesh=new T.InstancedMesh(unit,new T.MeshStandardMaterial({color,roughness:.88}),matrices.length);matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.castShadow=true;mesh.receiveShadow=true;mesh.computeBoundingSphere();root.add(mesh);if(isRoof)roofMeshes.push(mesh);}
 const gates=createRanchGates(T,root);
 const manurePiles=createManurePiles(T,root,COW_STALLS.map((_,i)=>cowWorkTarget(i,"clean")));
 const henManurePiles=createManurePiles(T,root,HEN_MANURE_POINTS);for(const p of henManurePiles)p.scale.setScalar(.55);
 let isPreview=false,liveManure=[],ownedAssets=[],liveCow=null,liveHen=null;
 const actors=createRanchActors(T,root),annex=expanded?buildRanchAnnex(T,root):null;
 function setAnimals(portfolio,preview=false,estate=null){annex?.setEstate(estate,portfolio);isPreview=preview;liveCow=null;liveHen=null;apiary.setLive(null,preview);ownedAssets=portfolio?.claimed?portfolio.assets:[];const counts=ranchAnimalCounts(portfolio,preview);liveManure=portfolio?.claimed?portfolio.assets.filter(a=>a.collection==="GH_ASSET"&&a.kind==="cow"):[];const cap=estate?.capacity?.find(c=>c.kind==="barnExpansion")?.capacity;actors.setAnimals(!preview&&[3,6,12,24].includes(cap)?Math.min(6,cap,liveManure.length):counts.cow,preview);chickens.setAnimals(counts.hen,preview,portfolio);}
 function setLiveCare(kind,data){if(kind==="apiary"){apiary.setLive(data,false);annex?.setApiary(data);}else if(kind==="hen"){liveHen=data;chickens.setLiveCare(data);}else if(kind==="cow"){liveCow=data;actors.setLiveCare(data);}}
 setAnimals(null);
 return {nestEggs:chickens.eggs,gates,apiary,setAnimals,setLiveCare,annexMapPlaces:()=>annex?.mapPlaces()??[],annexColliders:()=>annex?.colliders()??[],annexInteraction:(x,z)=>annex?.interaction(x,z)??null,animalId:(kind,slot)=>animalAtSlot(ownedAssets,kind,slot),status:(slot,kind="cow")=>kind==="hen"?chickens.status(slot):actors.status(slot),care:(slot,action,kind="cow")=>kind==="hen"?chickens.care(slot,action):actors.care(slot,action),setMilking:actors.setMilking,cueHen:chickens.cue,nearestHenLitter:chickens.nearestLitter,getHenLitter:chickens.getLitter,collectHenLitter:chickens.collectLitter,henLitterCount:chickens.litterCount,update(t,player,camera){
  // Fade only the roof when the camera looks through it, preserving the structure and shadow.
  const inside=player&&Math.abs(player.x)<11.4&&player.z>-18.5&&player.z<-5.8;
  const obstructed=player&&camera&&player.z<-5.5&&camera.z<-9.3&&Math.abs(camera.x)<13;
  const fade=!!(inside||obstructed);for(const m of roofMeshes){if(m.material.transparent!==fade){m.material.transparent=fade;m.material.opacity=fade?.19:1;m.material.depthWrite=!fade;m.material.needsUpdate=true;}}
  actors.update(t);for(let i=0;i<henManurePiles.length;i++){const id=animalAtSlot(ownedAssets,"hen",i),a=liveHen?.animals?.find(a=>a.id===id),c=a?.status;henManurePiles[i].visible=!isPreview&&a?.price===0&&c?.manure>0&&c.manure<=Date.now()/1000&&c.amount>0;}for(let i=0;i<manurePiles.length;i++){const info=isPreview?actors.status(i):null,a=liveManure[i],care=liveCow?.animals?.find(x=>x.id===a?.id)?.status;manurePiles[i].visible=isPreview?!!info?.manureReady:!!(a&&a.price===0&&care?.manure>0&&care.manure<=Date.now()/1000&&care.amount>0);}for(let i=0;i<feedPiles.length;i++){const s=isPreview?actors.status(i):null;const a=liveManure[i],care=liveCow?.animals?.find(x=>x.id===a?.id)?.status;feedPiles[i].visible=isPreview?!!s&&(s.hunger<72||s.state==="eat"):!!care&&care.fed>Date.now()/1000;waterSurfaces[i].visible=isPreview?!!s&&(s.thirst<72||s.state==="drink"):(liveCow?.water??0)>0;}chickens.update(t);apiary.update(t);
 }};
}
