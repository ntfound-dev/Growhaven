import {COW_PENS,CHICKEN_RUN,APIARY,ranchAnimalCounts} from "./ranch-layout.mjs";

// Only presentation. Static timber and building meshes are batched by color.
export function buildRanchScene(T,root){
 const batches=new Map(),dummy=new T.Object3D(),unit=new T.BoxGeometry(1,1,1);
 const wood=0x88623d,rail=0xc5a16b,roof=0xa36a46,cream=0xe4cda2;
 function block(x,y,z,w,h,d,color,tilt=0){
  if(!batches.has(color))batches.set(color,[]);
  dummy.position.set(x,y,z);dummy.rotation.set(0,0,tilt);dummy.scale.set(w,h,d);dummy.updateMatrix();batches.get(color).push(dummy.matrix.clone());
 }
 function fence(s){
  for(const side of [-1,1]){
   for(const y of [.32,.77]){
    block(s.x+side*s.w/2,y,s.z,.13,.13,s.d,rail);
    block(s.x,y,s.z+side*s.d/2,s.w,.13,.13,rail);
   }
   for(let j=0;j<=Math.ceil(s.d/1.8);j++)block(s.x+side*s.w/2,.55,s.z-s.d/2+j*s.d/Math.ceil(s.d/1.8),.2,1.1,.2,wood);
   for(let j=1;j<Math.ceil(s.w/1.8);j++)block(s.x-s.w/2+j*s.w/Math.ceil(s.w/1.8),.55,s.z+side*s.d/2,.2,1.1,.2,wood);
  }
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
 for(const [i,s] of COW_PENS.entries()){
  floor(s,0xb59c69);fence(s);shelter(s.x,s.z-3.55,s.w-1,4.3);
  // One live animal slot per pen, with feeding trough and bedding.
  block(s.x,.12,s.z-.4,3.2,.18,2.9,0xc9ab69);
  block(s.x,.35,s.z+2.2,3.4,.55,.75,wood);
  block(s.x,.65,s.z+2.2,3.1,.12,.49,0xa5a04d);
  for(const a of [-1,1]){block(s.x+a*1.45,.42,s.z+2.2,.15,.6,.8,rail);block(s.x+a*2,.3,s.z-3.4,1,.6,1.15,0xd7b15c);}
  sign("CATTLE PEN 0"+(i+1),s.x,s.z+s.d/2-.18);
 }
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
 const cows=COW_PENS.map(cow),hens=Array.from({length:3},(_,i)=>hen(i));
 function setAnimals(portfolio,preview=false){const counts=ranchAnimalCounts(portfolio,preview);for(const [list,count] of [[cows,counts.cow],[hens,counts.hen]])list.forEach((v,i)=>v.g.visible=i<count);}
 setAnimals(null);
 return {setAnimals,update(t){cows.forEach((v,i)=>{if(v.g.visible)v.head.rotation.x=.07*Math.sin(t+i);});hens.forEach((v,i)=>{if(v.g.visible){v.head.rotation.x=.18*Math.sin(t*3+i);v.g.rotation.y=.35*Math.sin(t+i);}});}};
}
