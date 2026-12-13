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
// The deployed realm supports exactly four craft outputs; future items are informational.
const station=(title,live,planned)=>Object.freeze({title,live:Object.freeze(live),planned:Object.freeze(planned)});
export const WORKSHOP_RECIPES=Object.freeze({
 tools:station("Tool workbench",["tool"],["Hoe","Sickle","Watering can","Milking tool","Pesticide sprayer"]),
 saw:station("Woodworking",["fence"],["Wood planks","Gate","Chicken coop","Cattle pen"]),
 forge:station("Forge & anvil",[],["Iron bar","Nails","Metal fittings"]),
 parts:station("Assembly bench",["parts"],["Irrigation kit","Harvest cart","Feeder","Oven","Juicer","Coffee machine"]),
 furniture:station("Furniture bench",["furniture"],["Table","Chair","Storage rack","Cupboard","Café counter"]),
 "yard-saw":station("Outdoor woodworking",[],["Large timber frames","Building beams"]),
 "yard-fence":station("Outdoor assembly",[],["Large animal pens","Fence installation"]),
 materials:station("Material rack",[],[]),storage:station("Finished goods",[],[]),pickup:station("Pickup counter",[],[])
});
export function workshopStationId(id){return typeof id==="string"&&Object.hasOwn(WORKSHOP_RECIPES,id.replace(/^workshop-/,""))?id.replace(/^workshop-/,""):null;}
export function workshopCanCraft(id,item){const key=workshopStationId(id);return !!key&&WORKSHOP_RECIPES[key].live.includes(item);}
export function workshopMotion(command){if(command.action==="FinishCraft")return {id:"pickup",kind:"collect"};if(command.action!=="StartCraft")return null;return ({tool:{id:"tools",kind:"hammer"},parts:{id:"parts",kind:"assemble"},fence:{id:"saw",kind:"saw"},furniture:{id:"furniture",kind:"assemble"}}[command.args[1]]??null);}
export function buildWorkshop({T,g,box,cyl,mesh,rect,obstacles,h,top}){
 const oak=0x9d754e,wood=0x694c35,steel=0x59676a,iron=0x39464a,stone=0xb1a89a,sand=0xd0b08a,cream=0xe8d9b9,blue=0x7894a0,brass=0xc9a063;
 const impact=new T.Object3D(),benchHit=new T.Object3D();g.add(impact,benchHit);
 const exterior=[],fx=[];const slate=0x53666b,brick=0x9d6048,linen=0xb9a58a,leather=0x775440;
 const b=(x,y,z,w,hh,d,c)=>box(g,x,y,z,w,hh,d,c),cy=(x,y,z,rt,rb,hh,c,n=12)=>cyl(g,x,y,z,rt,rb,hh,c,n);
 const ext=(...args)=>{const m=b(...args);exterior.push(m);return m;};
 const label=(name,x,z,width=2.3)=>{const cv=document.createElement("canvas");cv.width=512;cv.height=112;const ctx=cv.getContext("2d");ctx.fillStyle="#4e4034";ctx.fillRect(0,0,512,112);ctx.strokeStyle="#d4ab73";ctx.lineWidth=5;ctx.strokeRect(7,7,498,98);ctx.fillStyle="#fff3dd";ctx.font="bold 38px Georgia";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(name,256,58,470);const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(width,width*112/512),new T.MeshBasicMaterial({map:tex}));m.position.set(x,2.36,z);g.add(m);return m;};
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
 // Timber dado, stone base and visible structural beams make a real workshop.
 b(0,.32,-h.d/2+.14,h.w-.22,.38,.10,wood);
 for(const a of [-4.9,0,4.9])b(a,1.43,-h.d/2+.15,.18,2.65,.18,wood);
 b(0,2.60,-h.d/2+.15,h.w-.22,.17,.19,wood);
 for(const side of [-1,1]){b(side*(h.w/2-.14),.30,0,.12,.38,h.d-.22,wood);for(const z of [-2.8,.3,3.25])b(side*(h.w/2-.14),1.42,z,.14,2.56,.17,wood);}
 label("TOOLMAKING",-2.9,-h.d/2+.22,2.65);label("ASSEMBLY",2.9,-h.d/2+.22,2.65);
 // Work zones use flush mats/stone flooring, not new walking obstacles.
 const zones=[[-2.9,-3.4,4.15,2.1,0xa78f70], [2.9,-3.4,4.15,2.1,0xb3a18b],[-3.65,-.50,2.65,2.10,0xa78f70],[3.8,-.65,2.15,2.32,0x8c8e89],[-3.05,2.1,3.35,2.0,0xb7a486],[4.55,2.1,1.05,3.6,0x9f9687]];
 for(const [x,z,w,d,col] of zones){b(x,.14,z,w,.025,d,col);b(x,.156,z,w-.10,.008,d-.10,col===0x8c8e89?0x9fa19c:col);if(col===0x8c8e89)for(let i=0;i<4;i++)b(x,.165,z-d/2+(i+.5)*d/4,w-.08,.008,.025,0x6b6e69);}
 // A pinned blueprint with readable drawing lines, mounted flush to the back wall.
 b(0,1.81,-h.d/2+.25,1.30,1.02,.09,wood);b(0,1.81,-h.d/2+.306,1.16,.87,.025,0x6c8794);
 for(const x of [-.40,.40]){b(x,1.81,-h.d/2+.327,.028,.56,.012,cream);for(const y of [1.58,2.04])b(0,y,-h.d/2+.327,.82,.025,.012,cream);}
 for(const x of [-.26,0,.26])b(x,1.81,-h.d/2+.327,.014,.44,.012,0xb7c9ca);
 // Different tool silhouettes, rather than repeating the same hammer.
 const tool=(x,y,z,kind,vertical=false)=>{
  const p=new T.Group();p.position.set(x,y,z);g.add(p);if(vertical)p.rotation.x=-Math.PI/2;
  const q=(a,b,c,w,h,d,col)=>box(p,a,b,c,w,h,d,col);
  q(0,0,.09,.075,.075,.46,oak);
  if(kind==="hammer"){q(0,.02,-.17,.31,.14,.14,steel);}
  else if(kind==="hoe"){q(0,.02,-.16,.28,.07,.20,steel);}
  else if(kind==="spanner"){q(0,0,-.17,.19,.07,.16,steel);q(-.075,0,-.27,.06,.07,.13,steel);q(.075,0,-.27,.06,.07,.13,steel);}
  else if(kind==="saw"){q(0,.015,-.20,.25,.045,.43,steel);for(let i=0;i<5;i++)q(.14,0,-.36+i*.07,.055,.035,.035,steel);}
  else{q(0,.015,-.19,.065,.07,.25,steel);}
 };
 const timberStack=(x,y,z,count=3)=>{for(let i=0;i<count;i++)b(x+(i%2)*.05,y+i*.075,z,.62,.065,.35,i%2?sand:oak);};
 const gear=(x,y,z,r=.16)=>{cy(x,y,z,r,r,.09,steel,12);cy(x,y+.05,z,r*.35,r*.35,.025,brass,8);for(let i=0;i<8;i++){const a=i*Math.PI/4,m=b(x+Math.cos(a)*r,y,z+Math.sin(a)*r,.09,.09,.09,steel);m.rotation.y=-a;}};
 const crate=(x,y,z,w=.57)=>{b(x,y,z,w,.35,.48,sand);for(const a of [-1,1])b(x+a*(w/2-.04),y,z+.245,.065,.35,.035,wood);b(x,y+.035,z+.25,.17,.085,.018,cream);};

 for(const p of WORKSHOP_FIXTURES){
  const {x,z,w,d,id}=p;obstacles.push(rect(h.x+x,h.z+z,w,d));
  if(id==="materials"||id==="storage"){
   for(const dz of [-.60,.60])for(const dx of [-.30,.30])b(x+dx,1.02,z+dz,.09,2.04,.09,wood);
   for(const [i,y] of [.25,.90,1.55].entries()){b(x,y,z,.76,.10,1.35,oak);if(i===0){crate(x,y+.23,z-.32,.57);crate(x,y+.23,z+.32,.57);}else if(i===1&&id==="materials"){timberStack(x,y+.10,z-.32,4);for(let j=0;j<3;j++)b(x,y+.11+j*.08,z+.33,.54,.065,.36,steel);}else if(i===2&&id==="storage"){for(const dz of [-.32,.32]){b(x,y+.24,z+dz,.52,.35,.45,oak);b(x,y+.43,z+dz,.57,.07,.48,cream);b(x-.29,y+.24,z+dz,.025,.09,.16,brass);}}else{crate(x,y+.23,z-.32);gear(x,y+.12,z+.32,.14);}}
   b(x,2.12,z,.78,.12,1.40,wood);
   continue;
  }
  if(id==="forge"){
   b(x,.42,z,1.45,.84,1.23,brick);for(const y of [.27,.53,.75])b(x,y,z+.625,1.40,.022,.018,0xb49b82);
   b(x,.87,z,1.30,.15,1.06,iron);b(x,.45,z+.63,.65,.45,.045,iron);b(x,.45,z+.665,.36,.25,.035,0x573c2d);b(x,.56,z+.69,.20,.06,.06,brass);
   for(const a of [-.59,.59])b(x+a,1.23,z-.40,.12,.65,.13,iron);b(x,1.58,z-.40,1.29,.11,.22,steel);
   b(x,.98,z,1.06,.075,.84,0x8b4e37);
   for(let i=0;i<5;i++)b(x+(i%3-1)*.23,1.04,z+Math.floor(i/3)*.18-.12,.20,.13,.17,i%2?0xe49943:0x64443b);
   b(x-.25,1.15,z+.25,.50,.19,.38,steel);b(x-.25,1.31,z+.25,.77,.13,.30,iron);
   impact.position.set(x-.49,1.375,z+.14);
   const horn=mesh(g,new T.ConeGeometry(.15,.38,6),steel,x+.26,1.32,z+.25);horn.rotation.z=-Math.PI/2;
   continue;
  }
  for(const dx of [-w/2+.18,w/2-.18])for(const dz of [-d/2+.14,d/2-.14])b(x+dx,.52,z+dz,.16,1.04,.16,wood);
  b(x,1.07,z,w,.14,d,oak);b(x,.29,z,w-.22,.10,d-.14,oak);
  b(x,.96,z+d/2-.04,w-.12,.16,.12,wood);for(const a of [-w/2+.18,w/2-.18])b(x+a,.80,z+d/2-.045,.15,.19,.07,steel);
  if(id==="tools"||id==="parts"){for(let j=0;j<3;j++){const a=x-w/2+.53+j*(w-.75)/3;b(a,.79,z+d/2-.06,.74,.19,.12,oak);b(a,.80,z+d/2+.013,.22,.047,.045,brass);}}
  if(id==="saw"||id==="yard-saw")timberStack(x,.39,z,3);
  if(id.includes("saw")){
   b(x,1.16,z,w-.38,.05,.73,slate);const blade=cy(x,1.32,z,.26,.26,.065,steel,20);blade.rotation.z=Math.PI/2;
   for(let i=0;i<10;i++){const a=i*Math.PI/5;box(blade,Math.cos(a)*.257,0,Math.sin(a)*.257,.065,.062,.065,iron);}
   b(x+.51,1.28,z,.10,.19,.80,steel);for(let i=0;i<4;i++)b(x-.77+i*.17,1.19,z+.15,.14,.07,.70,sand);
   b(x-w/2+.12,1.17,z+d/2-.12,.13,.11,.15,brick);
   fx.push({id:"workshop-"+id,blade});
  }else if(id==="tools"){
   benchHit.position.set(x-.16,1.23,z+.37);
   b(benchHit.position.x,1.185,benchHit.position.z,.56,.09,.19,sand);
   for(const [i,kind] of ["hammer","hoe","spanner","chisel"].entries())tool(x-1.05+i*.61,1.19,z,kind);
   b(x,1.69,z-.60,w-.25,.96,.12,wood);b(x,1.25,z-.52,w-.22,.07,.17,oak);
   for(let i=0;i<6;i++)b(x-1.35+i*.54,1.81,z-.525,.024,.69,.025,0x9b7654);
   for(const [i,kind] of ["hammer","saw","spanner","hoe","chisel"].entries())tool(x-1.16+i*.58,1.72,z-.45,kind,true);
   b(x+1.40,1.26,z+.20,.34,.26,.32,slate);b(x+1.40,1.40,z+.20,.45,.10,.13,steel);b(x+1.40,1.27,z+.43,.27,.045,.045,iron);
  }else if(id==="parts"){
   for(let i=0;i<3;i++){b(x-1.18+i*.68,1.20,z,.53,.12,.44,slate);gear(x-1.18+i*.68,1.31,z,.16);}
   b(x+1.13,1.24,z,.60,.21,.47,wood);for(let j=0;j<3;j++)b(x+1.13,1.37,z-.16+j*.16,.42,.045,.075,steel);
   timberStack(x,.39,z,4);
  }else if(id==="yard-fence"){
   for(const a of [-.8,.8])b(x+a,1.55,z,.14,.88,.15,wood);for(const y of [1.38,1.74])b(x,y,z,1.82,.13,.12,sand);
  }else if(id==="furniture"){
   const a=x-.34;for(const dx of [-.31,.31])for(const dz of [-.23,.23])b(a+dx,1.39,z+dz,.10,.47,.10,wood);b(a,1.65,z,.80,.13,.67,sand);for(const dx of [-.31,.31])b(a+dx,1.96,z-.26,.10,.62,.10,oak);b(a,2.17,z-.26,.78,.13,.11,oak);b(a,1.99,z-.26,.75,.085,.09,oak);
   timberStack(x+.87,1.20,z,3);tool(x+.88,1.45,z,"hammer");
  }else{crate(x-.35,1.33,z,.58);b(x+.35,1.28,z,.48,.24,.48,leather);b(x+.35,1.42,z,.27,.025,.30,cream);}
  if(id==="yard-fence"){timberStack(x,.40,z,4);}
 }
 // Decorative log stacks and completed sample fence stay away from the entrance.
 for(const side of [-1,1]){
  const x=side*6.15,z=h.front+.55;obstacles.push(rect(h.x+x,h.z+z,1.35,1.15));
  for(let row=0;row<3;row++)for(let i=0;i<3-row;i++){const m=cy(x+(i-(2-row)/2)*.32,.19+row*.29,z,.15,.15,1.05,oak,9);m.rotation.x=Math.PI/2;}
 }
 for(const a of [-4.7,4.7]){b(a,2.17,-h.d/2+.17,.25,.26,.18,wood);b(a,2.17,-h.d/2+.29,.15,.16,.13,0xffd794);}
 // Workshop signboards above the two side-wall work areas are flush to the wall.
 for(const [side,z,name] of [[-1,-.5,"WOODWORK"],[-1,2.1,"FURNITURE"],[1,-.65,"FORGE"],[1,2.1,"STORAGE"]]){
  const m=label(name,side*(h.w/2-.19),z,1.65);m.rotation.y=-side*Math.PI/2;
 }
 const shavings=new T.MeshStandardMaterial({color:sand,roughness:.96});
 const sparks=[],chip=new T.IcosahedronGeometry(.035,0);
 for(let i=0;i<7;i++){
  const m=mesh(g,chip,0xffb951,0,0,0);
  m.visible=false;sparks.push(m);
 }
 const hot=sparks[0].material;
 function effects(action,t,reduced=false){
  let saw=null;
  for(const {id,blade} of fx){
   const active=action?.id===id&&action.kind==="saw"&&!reduced;
   blade.rotation.y=active?t*12:0;
   if(active)saw=blade;
  }
  const forging=action?.kind==="forge";
  // The hammer reaches its lowest point at the crest of the arm sine.
  const phase=t*12-Math.PI/2;
  const age=(phase%(2*Math.PI))/12;
  for(let i=0;i<sparks.length;i++){
   const m=sparks[i],f=age/(.22+i*.018);
   m.material=saw?shavings:hot;
   if(saw){
    const u=(t*3+i/7)%1;
    m.visible=true;m.position.copy(saw.position);
    m.position.x-=.37*u;
    m.position.z+=Math.sin(i*2.4)*u*.38;
    m.position.y+=.72*u*(1-u)-.10*u;
    m.scale.set(.52,.36,1.4-u);m.rotation.x=u*6+i;
    continue;
   }
   m.visible=forging&&!reduced&&phase>=0&&f<1;
   if(!m.visible)continue;
   m.position.copy(impact.position);
   m.position.x+=Math.sin(i*2.4)*f*.36;
   m.position.z+=Math.cos(i*2.4)*f*.36;
   m.position.y+=f*(1-f)*1.15;
   m.scale.setScalar(1-f);
  }
  return forging?impact:action?.kind==="hammer"?benchHit:null;
 }
 return {exterior,effects};
}
