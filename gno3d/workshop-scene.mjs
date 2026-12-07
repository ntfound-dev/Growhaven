// Workshop props and interaction coordinates share a single measured layout.
export const WORKSHOP_FIXTURES=Object.freeze([
 {id:"tools",label:"Tool workbench",kind:"hammer",x:-2.9,z:-3.5,w:3.6,d:1.05,ax:-2.9,az:-2.35,tab:"craft"},
 {id:"parts",label:"Assembly bench",kind:"assemble",x:2.9,z:-3.5,w:3.6,d:1.05,ax:2.9,az:-2.35,tab:"craft"},
 {id:"saw",label:"Saw table",kind:"saw",x:-3.65,z:-.5,w:2.15,d:1.05,ax:-2.05,az:-.5,tab:"craft"},
 {id:"forge",label:"Forge and anvil",kind:"forge",x:3.8,z:-.65,w:1.55,d:1.35,ax:2.45,az:-.65,tab:"craft"},
 {id:"furniture",label:"Furniture bench",kind:"assemble",x:-3.05,z:2.1,w:2.8,d:1.1,ax:-1.15,az:2.1,tab:"craft"},
 {id:"materials",label:"Material rack",kind:"stock",x:4.55,z:1.25,w:.8,d:1.4,ax:3.5,az:1.25,tab:"stock"},
 {id:"storage",label:"Finished goods",kind:"stock",x:4.55,z:2.95,w:.8,d:1.4,ax:3.5,az:2.95,tab:"stock"},
 {id:"pickup",label:"Pickup counter",kind:"collect",x:2.0,z:3.6,w:1.5,d:.8,ax:2,az:2.6,tab:"craft"},
 {id:"yard-saw",label:"Outdoor woodworking",kind:"saw",x:-3.65,z:6.45,w:2.5,d:1.05,ax:-3.65,az:7.45,outside:true},
 {id:"yard-fence",label:"Fence assembly",kind:"assemble",x:3.65,z:6.45,w:2.5,d:1.05,ax:3.65,az:7.45,outside:true}
].map(Object.freeze));
export function workshopInteractions(h){return WORKSHOP_FIXTURES.map(p=>({...p,id:"workshop-"+p.id,facility:"workshop",x:h.x+p.ax,z:h.z+p.az,yaw:Math.atan2(p.x-p.ax,p.z-p.az)}));}
export function workshopMotion(command){if(command.action==="FinishCraft")return {id:"pickup",kind:"collect"};if(command.action!=="StartCraft")return null;return ({tool:{id:"tools",kind:"hammer"},parts:{id:"parts",kind:"assemble"},fence:{id:"saw",kind:"saw"},furniture:{id:"furniture",kind:"assemble"}}[command.args[1]]??null);}
export function buildWorkshop({T,g,box,cyl,mesh,rect,obstacles,h,top}){
 const oak=0x9d754e,wood=0x694c35,steel=0x59676a,iron=0x39464a,stone=0xb1a89a,sand=0xd0b08a,cream=0xe8d9b9,blue=0x7894a0,brass=0xc9a063;
 const exterior=[],fx=[];
 const b=(x,y,z,w,hh,d,c)=>box(g,x,y,z,w,hh,d,c),cy=(x,y,z,rt,rb,hh,c,n=12)=>cyl(g,x,y,z,rt,rb,hh,c,n);
 const ext=(...args)=>{const m=b(...args);exterior.push(m);return m;};
 const label=(name,x,z,width=2.3)=>{const cv=document.createElement("canvas");cv.width=512;cv.height=112;const ctx=cv.getContext("2d");ctx.fillStyle="#4e4034";ctx.fillRect(0,0,512,112);ctx.strokeStyle="#d4ab73";ctx.lineWidth=5;ctx.strokeRect(7,7,498,98);ctx.fillStyle="#fff3dd";ctx.font="bold 38px Georgia";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(name,256,58,470);const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(width,width*112/512),new T.MeshBasicMaterial({map:tex}));m.position.set(x,2.36,z);g.add(m);};
 // Heavy timber facade, mullioned windows, plinth, wide lintel and roof chimney.
 for(const side of [-1,1]){
  const a=side*3.55;
  ext(a,1.57,h.front+.14,2.0,1.30,.14,wood);ext(a,1.57,h.front+.22,1.78,1.08,.055,blue);ext(a,1.57,h.front+.26,.08,1.1,.08,cream);ext(a,1.57,h.front+.26,1.8,.08,.08,cream);
  for(const x of [side*(h.w/2-.12),side*(h.doorW/2+.10)])ext(x,1.38,h.front+.14,.23,2.74,.28,wood);
  ext(side*(h.w+h.doorW)/4,.20,h.front+.13,(h.w-h.doorW)/2,.35,.25,stone);
  ext(side*h.w/2,2.70,0,.22,.16,h.d+.22,wood);
 }
 ext(0,2.65,h.front+.15,h.doorW+.38,.25,.33,wood);ext(0,2.9,h.front+.25,3.8,.14,.65,oak);
 // Chimney belongs to the roof so it disappears only when the roof is cut away.
 box(top,3.65,.75,-2.6,.76,1.5,.76,steel);box(top,3.65,1.49,-2.6,.94,.16,.94,iron);
 label("TOOLS",-2.9,-h.d/2+.16);label("ASSEMBLY",2.9,-h.d/2+.16);
 for(const p of WORKSHOP_FIXTURES){
  const {x,z,w,d,id}=p;obstacles.push(rect(h.x+x,h.z+z,w,d));
  if(id==="materials"||id==="storage"){
   for(const dz of [-.60,.60])for(const dx of [-.30,.30])b(x+dx,1.02,z+dz,.09,2.04,.09,wood);
   for(const y of [.25,.90,1.55]){b(x,y,z,.76,.10,1.35,oak);for(const dz of [-.30,.30]){b(x,y+.20,z+dz,.58,.34,.53,sand);b(x-.31,y+.19,z+dz,.025,.09,.18,cream);}}
   continue;
  }
  if(id==="forge"){
   b(x,.42,z,1.45,.84,1.23,stone);b(x,.87,z,1.30,.15,1.06,iron);
   b(x,.98,z,1.06,.075,.84,0x8b4e37);
   for(let i=0;i<5;i++)b(x+(i%3-1)*.23,1.04,z+Math.floor(i/3)*.18-.12,.20,.13,.17,i%2?0xe49943:0x64443b);
   b(x-.25,1.15,z+.25,.50,.19,.38,steel);b(x-.25,1.31,z+.25,.77,.13,.30,iron);
   const horn=mesh(g,new T.ConeGeometry(.15,.38,6),steel,x+.26,1.32,z+.25);horn.rotation.z=-Math.PI/2;
   continue;
  }
  for(const dx of [-w/2+.18,w/2-.18])for(const dz of [-d/2+.14,d/2-.14])b(x+dx,.52,z+dz,.16,1.04,.16,wood);
  b(x,1.07,z,w,.14,d,oak);b(x,.29,z,w-.22,.10,d-.14,oak);
  if(id.includes("saw")){
   b(x,1.16,z,w-.38,.05,.53,cream);const blade=cy(x,1.32,z,.26,.26,.065,steel,20);blade.rotation.x=Math.PI/2;
   for(let i=0;i<5;i++)b(x-.77+i*.17,1.19,z+.15,.14,.07,.78,sand);
   fx.push({id:"workshop-"+id,blade});
  }else if(id==="tools"){
   for(let i=0;i<4;i++){const a=x-.95+i*.64;b(a,1.18,z,.10,.08,.61,wood);b(a,1.23,z-.25,.34,.16,.17,steel);}
   b(x,1.69,z-.60,w-.25,.96,.12,wood);for(let i=0;i<5;i++){b(x-1.18+i*.59,1.68,z-.52,.065,.59,.065,oak);b(x-1.18+i*.59,1.96,z-.51,.26,.13,.11,steel);}
  }else if(id==="parts"){
   for(let i=0;i<4;i++){b(x-1.15+i*.76,1.24,z,.52,.18,.42,steel);cy(x-1.15+i*.76,1.38,z,.13,.13,.09,brass,8);}
  }else if(id==="yard-fence"){
   for(const a of [-.8,.8])b(x+a,1.55,z,.14,.88,.15,wood);for(const y of [1.38,1.74])b(x,y,z,1.82,.13,.12,sand);
  }else if(id==="furniture"){
   for(const a of [-.62,.62])b(x+a,1.37,z,.11,.48,.11,wood);b(x,1.62,z,1.43,.12,.62,sand);b(x,1.92,z-.26,1.43,.37,.09,oak);
  }else{b(x-.35,1.26,z,.58,.32,.60,sand);b(x+.35,1.26,z,.48,.32,.50,oak);}
 }
 // Decorative log stacks and completed sample fence stay away from the entrance.
 for(const side of [-1,1]){
  const x=side*6.15,z=h.front+.55;obstacles.push(rect(h.x+x,h.z+z,1.35,1.15));
  for(let row=0;row<3;row++)for(let i=0;i<3-row;i++){const m=cy(x+(i-(2-row)/2)*.32,.19+row*.29,z,.15,.15,1.05,oak,9);m.rotation.x=Math.PI/2;}
 }
 for(const a of [-4.7,4.7]){b(a,2.17,-h.d/2+.17,.25,.26,.18,wood);b(a,2.17,-h.d/2+.29,.15,.16,.13,0xffd794);}
 const sparks=[];for(let i=0;i<7;i++){const m=mesh(g,new T.IcosahedronGeometry(.045,0),0xffb951,3.8,1.1,-.65);m.visible=false;sparks.push(m);}
 function effects(action,t){for(const {id,blade} of fx){if(action?.id===id&&action.kind==="saw")blade.rotation.z=t*12;else blade.rotation.z=0;}for(const [i,m] of sparks.entries()){m.visible=action?.kind==="forge";if(m.visible){const f=(t*2+i/7)%1;m.position.set(3.8+Math.sin(i*2.4)*f*.55,1.1+f*.9,-.65+Math.cos(i*2.4)*f*.55);m.scale.setScalar(1-f*.7);}}}
 return {exterior,effects};
}
