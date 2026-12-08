import {CATTLE_BARN,COW_STALLS,CHICKEN_RUN,APIARY,ranchAnimalCounts,ranchFenceSegments} from "./ranch-layout.mjs?v=ranch3";

// Only presentation. Static timber and building meshes are batched by color.
export function buildRanchScene(T,root){
 const batches=new Map(),dummy=new T.Object3D(),unit=new T.BoxGeometry(1,1,1);
 const wood=0x88623d,rail=0xc5a16b,roof=0xa36a46,cream=0xe4cda2;
 function block(x,y,z,w,h,d,color,tilt=0,tiltX=0){
  if(!batches.has(color))batches.set(color,[]);
  dummy.position.set(x,y,z);dummy.rotation.set(tiltX,0,tilt);dummy.scale.set(w,h,d);dummy.updateMatrix();batches.get(color).push(dummy.matrix.clone());
 }
 function fence(s){
  for(const e of ranchFenceSegments(s)){
   const vertical=e.d>e.w,len=Math.max(e.w,e.d),n=Math.ceil(len/1.8);
   for(const y of [.32,.77])block(e.x,y,e.z,e.w,.13,e.d,rail);
   for(let j=0;j<=n;j++){const k=-len/2+j*len/n;block(e.x+(vertical?0:k),.55,e.z+(vertical?k:0),.2,1.1,.2,wood);}
  }
  if(s.gate){const z=s.z+(s.kind==="cow"?1:-1)*s.d/2;for(const side of [-1,1]){block(s.x+side*s.gate/2,.77,z,.25,1.54,.25,wood);block(s.x+side*(s.gate/2+.64),.65,z,1.28,.14,.13,wood);block(s.x+side*(s.gate/2+.64),.32,z,1.28,.14,.13,wood);}}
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
 const barn=CATTLE_BARN;
 floor(barn,0xb59c69);fence(barn);
 // Continuous long roof across the three stalls; front service aisle stays uncovered.
 const rearZ=barn.z-3.9,roofWidth=barn.w-1.1,roofDepth=4.1;
 for(const x of [-10,-7,-3.5,0,3.5,7,10]){
  for(const z of [rearZ-roofDepth/2+.18,rearZ+roofDepth/2-.18])block(x,1.55,z,.24,3.1,.24,wood);
 }
 for(let i=0;i<8;i++)block(0,.22+i*.34,rearZ-roofDepth/2,roofWidth,.31,.16,i%2?0xb89062:0xc6a172);
 // Slope along the depth, ridge along the length.
 for(const side of [-1,1]){
  const z=rearZ+side*roofDepth/4;
  const color=side<0?0x9f6242:0xb8794b;
  // Individual long overlapping strips create a more finished timber/clay roof.
  for(let j=0;j<7;j++){
   const zz=z+(j-3)*.31,y=3.42-Math.abs(zz-rearZ)*.34;
   // block supports X tilt through its own world transform below.
   block(0,y,zz,roofWidth+.7,.16,.4,color,0,side*.31);
  }
  block(0,2.62,rearZ+side*(roofDepth/2+.16),roofWidth+.85,.18,.18,wood);
 }
 block(0,3.52,rearZ,roofWidth+.8,.22,.21,wood);
 // Walkway is entirely clear; bedding, partitions and troughs remain inside stall boundaries.
 block(0,.067,-8.35,20.9,.035,3.1,0xd6c19a);
 for(const [i,s] of COW_STALLS.entries()){
  block(s.x,.10,s.z,s.w-.15,.13,s.d-.18,0xc7aa70);
  for(const side of [-1,1]){
   block(s.x+side*(s.w/2-.12),.60,s.z,.16,.13,s.d,rail);
   for(const dz of [-2.6,0,2.6])block(s.x+side*(s.w/2-.12),.55,s.z+dz,.18,1.1,.18,wood);
  }
  const tz=s.z+2.35;
  block(s.x,.28,tz,4.9,.44,.65,wood);
  block(s.x,.54,tz,4.65,.10,.43,0x9da04d);
  for(const side of [-1,1])block(s.x,.54,tz+side*.27,4.9,.22,.09,rail);
  for(const dx of [-2.35,2.35])block(s.x+dx,.54,tz,.13,.22,.62,rail);
  block(s.x-2.1,.32,s.z-2.05,.9,.62,.85,0xd7b15c);
 }
 sign("CATTLE BARN",barn.x+5.9,barn.z+barn.d/2-.18);
 const c=CHICKEN_RUN;floor(c,0xc2aa7c);fence(c);
 for(const x of [c.x-3,c.x+3]){shelter(x,c.z+2.35,3.9,3);block(x,.48,c.z+2.4,3.5,.8,2.5,0xb08a55);block(x,.62,c.z+1.08,2.7,.5,.16,wood);for(const a of [-1,1])block(x+a*.75,.34,c.z+.65,.65,.14,.9,rail,.0);}
 block(c.x,.22,c.z-.6,2,.38,.7,wood);block(c.x,.43,c.z-.6,1.8,.08,.5,0xc5a25b);sign("CHICKEN COOP",c.x,c.z-c.d/2+.18);
 const a=APIARY;floor(a,0xa6ad70);fence(a);
 for(const dx of [-3.6,0,3.6])for(const dz of [-1.8,1.8]){
  const x=a.x+dx,z=a.z+dz;
  for(const side of [-1,1])block(x+side*.39,.25,z,.13,.5,.75,wood);
  for(let i=0;i<3;i++)block(x,.65+i*.32,z,1.12,.31,.82,i%2?cream:0xd6a94e);
  block(x,1.47,z,1.25,.15,.95,roof);block(x,.62,z-.425,.42,.08,.07,wood);
  for(const k of [-1,1]){block(x+k*.75,.17,z+.45,.07,.34,.07,0x617d3d);block(x+k*.75,.36,z+.45,.22,.10,.22,0xe9c65d);}
 }
 sign("APIARY · PLANNED",a.x,a.z-a.d/2+.18);
 for(const [color,matrices] of batches){const mesh=new T.InstancedMesh(unit,new T.MeshStandardMaterial({color,roughness:.88}),matrices.length);matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.castShadow=true;mesh.receiveShadow=true;mesh.computeBoundingSphere();root.add(mesh);}
 const animalGeo=new T.IcosahedronGeometry(1,1),materials=new Map();
 function shape(parent,color,x,y,z,sx,sy,sz){
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.9}));
  const m=new T.Mesh(animalGeo,materials.get(color));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
 }
 function cow(s){
  const g=new T.Group();g.position.set(s.x,0,s.z);root.add(g);const white=0xf3e8d5,dark=0x59483b;
  shape(g,white,0,1,0,.7,.65,1.15);shape(g,dark,.58,1,-.2,.16,.4,.49);shape(g,dark,-.58,1,.26,.16,.39,.42);
  const head=new T.Group();head.position.set(0,1.12,.95);g.add(head);shape(head,white,0,0,0,.43,.44,.39);shape(head,0xe2a89d,0,-.14,.26,.34,.20,.22);
  for(const side of [-1,1]){shape(head,dark,side*.43,.1,-.03,.21,.09,.13);shape(head,dark,side*.26,.06,.25,.045,.045,.045);shape(head,cream,side*.22,.41,-.08,.085,.18,.085);for(const z of [-.62,.59]){shape(g,white,side*.42,.43,z,.15,.41,.15);shape(g,dark,side*.42,.12,z,.18,.11,.19);}}
  shape(g,dark,0,.8,-1.03,.07,.32,.07);return {g,head};
 }
 function hen(i){const g=new T.Group();g.position.set(c.x-2+i*2,0,c.z-.25);root.add(g);const color=[0xf4e8d1,0xba7c45,0xe2c19a][i];shape(g,color,0,.35,0,.25,.3,.36);const head=new T.Group();head.position.set(0,.57,.19);g.add(head);shape(head,color,0,0,0,.15,.16,.15);shape(head,0xd29a36,0,-.025,.16,.07,.045,.12);shape(head,0xb94f35,0,.15,0,.06,.09,.1);for(const side of [-1,1]){shape(g,color,side*.18,.36,0,.1,.17,.24);shape(g,0xcc963e,side*.09,.12,0,.035,.12,.04);}return {g,head};}
 const cows=COW_STALLS.map(cow),hens=Array.from({length:3},(_,i)=>hen(i));
 function setAnimals(portfolio,preview=false){const counts=ranchAnimalCounts(portfolio,preview);for(const [list,count] of [[cows,counts.cow],[hens,counts.hen]])list.forEach((v,i)=>v.g.visible=i<count);}
 setAnimals(null);
 return {setAnimals,update(t){cows.forEach((v,i)=>{if(v.g.visible)v.head.rotation.x=.07*Math.sin(t+i);});hens.forEach((v,i)=>{if(v.g.visible){v.head.rotation.x=.18*Math.sin(t*3+i);v.g.rotation.y=.35*Math.sin(t+i);}});}};
}
