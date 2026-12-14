import {CAFE_DINING,CAFE_TERRACE} from "../../village/village-layout.mjs?v=workshop44";
import {doorStep} from "../../world/rooms.mjs";
// Original low-poly cafe furniture and architectural details. All inventory
// and recipes are owned by the existing World controller, not by these props.
export function buildCafe({T,g,box,cyl,mesh,rect,obstacles,h,counter}){
 const {x,z,w,d,front,doorW}=h,exterior=[],doorMeshes=[],doorLeaves=[];
 const oak=0x9b6d45,dark=0x65442e,cream=0xf2e4cb,terracotta=0xb96c4e,blue=0x729397,brass=0xc6a05a,stone=0xb9b9ae;
 const b=(a,y,c,ww,hh,dd,col)=>box(g,a,y,c,ww,hh,dd,col);
 const cy=(a,y,c,rt,rb,hh,col,n=12)=>cyl(g,a,y,c,rt,rb,hh,col,n);
 const solid=(a,c,ww,dd)=>obstacles.push(rect(x+a,z+c,ww,dd));
 const ext=(...args)=>{const m=b(...args);exterior.push(m);return m;};
 const doorPart=(parent,...args)=>{const m=box(parent,...args);if(m){m.userData??={};m.userData.facadeFade=true;doorMeshes.push(m);}return m;};
 // Timber facade, base plinth, mullioned windows and window boxes.
 for(const side of [-1,1]){
  const a=side*4.0;
  ext(a,1.57,front+.14,2.36,1.52,.10,dark);
  ext(a,1.57,front+.21,2.13,1.29,.06,blue);
  ext(a,1.57,front+.26,.075,1.31,.08,cream);
  ext(a,1.57,front+.26,2.14,.075,.08,cream);
  ext(a,.78,front+.26,2.46,.14,.38,oak);
  for(let i=0;i<5;i++){
   const m=mesh(g,new T.IcosahedronGeometry(.13,0),i%2?0xf3c38b:0xf7e8ce,a-0.78+i*.39,.99,front+.30);exterior.push(m);
  }
  ext(side*(doorW/2+.08),1.35,front+.16,.19,2.7,.26,dark);
  ext(side*(w/2-.13),1.38,front+.13,.23,2.75,.28,dark);
  ext(side*(doorW/2+(w-doorW)/4),.19,front+.13,(w-doorW)/2,.32,.25,stone);
  solid(a,front+.22,2.48,.55);
 }
 ext(0,2.66,front+.15,doorW+.4,.22,.34,dark);
 ext(0,2.85,front+.36,3.75,.12,.83,oak);
 ext(0,2.94,front+.48,3.85,.09,.67,terracotta);
 for(const a of [-1.7,1.7])ext(a,2.17,front+.30,.18,.29,.2,brass);
 for(const side of [-1,1]){
  ext(side*(w/2+.04),2.69,0,.20,.19,d+.36,dark);
  ext(side*(w/2-.08),.16,0,.15,.29,d,stone);
 }
 // Double timber doors fill the existing entrance opening. They swing outward
 // on approach, so the doorway remains clear for normal player movement.
 const leafW=doorW/2-.07;
 for(const side of [-1,1]){
  const hinge=new T.Group();
  hinge.name=side<0?"cafe-door-left-hinge":"cafe-door-right-hinge";
  hinge.position.set(side*doorW/2,0,front+.20);
  g.add(hinge);
  const direction=side<0?1:-1,cx=direction*leafW/2;
  doorPart(hinge,cx,1.13,0,leafW-.025,2.24,.14,0x63412e).name="cafe-door-leaf";
  doorPart(hinge,cx,1.60,.083,leafW-.32,.57,.035,blue).name="cafe-door-glass";
  for(const edge of [-1,1]){
   doorPart(hinge,cx+edge*(leafW-.25)/2,1.60,.112,.055,.67,.045,brass);
   doorPart(hinge,cx+edge*(leafW-.25)/2,.58,.112,.055,.78,.045,brass);
  }
  for(const y of [1.94,1.27])doorPart(hinge,cx,y,.112,leafW-.25,.06,.045,brass);
  doorPart(hinge,cx,.58,.083,leafW-.32,.68,.035,0x80563a).name="cafe-door-lower-panel";
  doorPart(hinge,cx+direction*(leafW-.16),1.12,.145,.075,.23,.07,brass);
  doorPart(hinge,cx+direction*(leafW-.16),1.12,-.145,.075,.23,.07,brass);
  doorLeaves.push({hinge,side});
 }
 h.progress=0;
 const door={
  get open(){return h.progress>=.97;},
  update(px,pz,dt){
   const approaching=Math.abs(px-x)<=doorW/2+1.2&&Math.abs(pz-(z+front))<=3.1;
   h.progress=doorStep(h.progress,approaching,dt);
   for(const {hinge,side} of doorLeaves)hinge.rotation.y=side*h.progress*Math.PI/2;
   return h.progress;
  },
  leaves:doorLeaves
 };
 // Interior dado and tile backsplash on the rear wall, never floating outside.
 b(0,.33,-d/2+.15,w-.26,.45,.10,oak);
 for(const a of [-3.2,3.2]){
  b(a,1.74,-d/2+.17,5.05,1.0,.08,cream);
  for(let i=0;i<9;i++)b(a-2.23+i*.56,1.74,-d/2+.23,.025,1,.025,0xd3c6af);
  b(a,1.74,-d/2+.23,5.05,.025,.025,0xd3c6af);
 }
 const label=(name,a,y,c,ww=2.3)=>{
  const canvas=document.createElement("canvas");canvas.width=512;canvas.height=112;const ctx=canvas.getContext("2d");
  ctx.fillStyle="#62452f";ctx.fillRect(0,0,512,112);ctx.strokeStyle="#d7b67c";ctx.lineWidth=5;ctx.strokeRect(7,7,498,98);
  ctx.fillStyle="#fff3dd";ctx.font="bold 40px Georgia";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(name,256,58,470);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  const m=new T.Mesh(new T.PlaneGeometry(ww,ww*112/512),new T.MeshBasicMaterial({map:tex}));m.position.set(a,y,c);g.add(m);
 };
 label("KITCHEN",-3.15,2.37,-5.37);label("DRINKS",3.25,2.37,-5.37);
 // Cabinet fronts and visible handles, individual ranges, oven and prep sink.
 const cabinet=(a,c,ww,cd=.95)=>{
  counter(a,c,ww,cd);
  const n=Math.max(1,Math.round(ww/.75));
  for(let i=0;i<n;i++){const xx=a-ww/2+(i+.5)*ww/n;b(xx,.56,c+cd/2,.0+ww/n-.07,.70,.045,oak);b(xx,.78,c+cd/2+.045,.23,.055,.06,brass);}
 };
 cabinet(-2.7,-4.48,5.5);
 const pots=[];
 for(const a of [-4.5,-3,-1.5]){
  b(a,1.24,-4.48,1.08,.12,.76,0x454944);
  cy(a,1.31,-4.48,.29,.29,.06,dark);
  cy(a,1.53,-4.48,.23,.26,.36,stone);
  const lid=cy(a,1.73,-4.48,.25,.25,.045,0x69736e);
  const knob=cy(a,1.79,-4.48,.055,.055,.08,dark);
  const soup=cy(a,1.718,-4.48,.222,.222,.018,0xd87c39);
  const bubbles=[-1,1].map(s=>mesh(g,new T.IcosahedronGeometry(.035,0),0xffcf80,a+s*.095,1.74,-4.48));
  pots.push({lid,knob,soup,bubbles});
  for(const side of [-1,1])b(a+side*.29,1.51,-4.48,.15,.065,.09,dark);
 }
 b(-5.05,.66,-2.85,1.05,1.32,1.06,0x8d9691);
 const ovenDoor=new T.Group();const ovenFace=new T.Group();ovenFace.position.set(-4.48,0,-2.85);ovenFace.rotation.y=Math.PI/2;g.add(ovenFace);ovenDoor.position.set(0,.39,0);ovenFace.add(ovenDoor);box(ovenDoor,0,.29,0,.80,.58,.07,0x454845);box(ovenDoor,0,.62,.05,.62,.07,.06,brass);
 for(const a of [-.22,.22])cy(-5.05+a,1.25,-2.25,.075,.075,.07,dark);
 solid(-5.05,-2.85,1.1,1.1);
 cabinet(-4.95,-.60,1.0,2.05);
 b(-4.95,1.23,-1.07,.70,.07,.69,stone);b(-4.95,1.27,-1.07,.51,.025,.48,0x75827c);
 b(-4.95,1.43,-1.38,.075,.34,.075,0xa6aaa4);b(-4.95,1.60,-1.25,.075,.065,.26,0xa6aaa4);
 b(-4.95,1.24,-.14,.62,.07,.62,0xcda46d);b(-4.92,1.29,-.19,.32,.035,.07,stone);
 // Prep island and a wide walkway connecting every zone.
 cabinet(-2.6,-2.10,1.75,.88);
 const board=new T.Group();board.position.set(-2.08,1.2325,-2.10);g.add(board);
 box(board,0,0,0,.62,.045,.58,0xd4b27e);
 const cut=new T.Group();board.add(cut);cut.position.set(0,.023,.115);
 const slices=[];
 for(let i=0;i<5;i++){
  const slice=mesh(cut,new T.CylinderGeometry(.067,.067,.058,7),0xe89242,0,.067,(i-2)*.061);
  slice.rotation.x=Math.PI/2;slices.push(slice);
 }
 for(const [a,c,col] of [[-2.83,-2.21,0xc96b48],[-2.59,-1.98,0x7a994f],[-3.16,-2.06,0xe4ad5a]])mesh(g,new T.IcosahedronGeometry(.11,0),col,a,1.317,c);
 // Low timber planter divider, with a generous passage at its right end.
 const div=CAFE_DINING.divider;b(div.x,.37,div.z,div.w,.74,div.d,oak);b(div.x,.76,div.z,div.w+.05,.08,div.d+.05,dark);solid(div.x,div.z,div.w,div.d);
 for(const a of Array.from({length:5},(_,i)=>div.x-1.3+i*.65)){cy(a,.88,div.z,.12,.105,.19,terracotta);mesh(g,new T.IcosahedronGeometry(.16,0),0x729052,a,1.08,div.z);}
 // Beverage bar: cups, espresso machine, glass jars, serving display.
 cabinet(3.55,-4.48,3.9);
 for(const a of [2.1,2.65,3.2]){
  cy(a,1.33,-4.46,.16,.12,.22,cream);cy(a,1.45,-4.46,.125,.125,.015,0x8e6140);
 }
 b(4.48,1.42,-4.5,.96,.49,.62,0x515a56);b(4.48,1.43,-4.16,.79,.27,.06,stone);
 b(4.48,1.25,-4.08,.85,.09,.35,dark);
 for(const a of [4.26,4.68])cy(a,1.37,-4.04,.09,.09,.09,cream);
 for(const a of [2.15,2.65,3.15]){cy(a,2.06,-5.18,.14,.15,.31,a===2.65?0xcc8c51:0xbac3a4);cy(a,2.24,-5.18,.15,.15,.06,oak);}
 b(2.65,1.85,-5.19,1.9,.09,.42,oak);
 // Two furnished dining tables, rugs, backed chairs, plates and flowers.
 const chair=(a,c,side,id)=>{
  const seat=new T.Group();seat.position.set(a,0,c);seat.userData={cafeSeatId:id};g.add(seat);
  const part=(x,y,z,w,h,d,color)=>box(seat,x,y,z,w,h,d,color);
  part(0,.46,0,.55,.12,.54,oak);part(0,.54,0,.48,.08,.46,terracotta);
  for(const dx of [-.20,.20])for(const dz of [-.19,.19])part(dx,.22,dz,.075,.43,.075,dark);
  part(side*.27,.82,0,.08,.66,.51,oak);part(side*.30,.96,0,.09,.13,.53,dark);
 };
 for(const [index,dz] of CAFE_DINING.rows.entries()){
  const a=CAFE_DINING.x;
  b(a,.137,dz,2.75,.025,1.66,0xb98165);b(a,.154,dz,2.53,.014,1.43,0xe0bfa4);
  cy(a,.55,dz,.16,.23,1.1,dark);cy(a,1.07,dz,.74,.74,.13,oak,16);
  b(a,1.15,dz,.60,.025,1.12,cream);
  for(const side of [-1,1]){
   chair(a+side*1.01,dz,side,"dining"+index+"-"+side);
   cy(a+side*.43,1.16,dz,.18,.18,.035,cream);
   cy(a+side*.43,1.183,dz,.13,.13,.012,0xc9d7c2);
  }
  cy(a,1.29,dz,.10,.12,.23,blue);cy(a,1.44,dz,.02,.024,.20,0x708f52,6);
  mesh(g,new T.IcosahedronGeometry(.095,0),0xf1d2a2,a,1.58,dz);
  solid(a,dz,2.70,1.52);
 }
 // Outdoor seating stays visible from both indoor and outdoor views.
 const terrace=CAFE_TERRACE,tz=front+terrace.centerZ;
 b(0,.035,tz,terrace.width,.07,terrace.depth,0xbca586);
 for(let i=0;i<23;i++)b(-terrace.width/2+.25+i*.5,.079,tz,.475,.018,terrace.depth-.10,0xc9b08b);
 for(const [index,a] of terrace.tableX.entries()){
  const c=front+terrace.tableZ;
  cy(a,.55,c,.13,.21,1.1,dark);cy(a,1.07,c,.74,.74,.13,oak,16);
  for(const side of [-1,1]){chair(a+side*1.01,c,side,"terrace"+index+"-"+side);cy(a+side*.43,1.15,c,.16,.16,.04,cream);}
  cy(a,1.65,c,.045,.045,3.2,dark);
  const canopy=mesh(g,new T.ConeGeometry(1.22,.42,8),a<0?terracotta:0x768d87,a,2.79,c);
  canopy.rotation.y=Math.PI/8;
  for(let i=0;i<8;i++){const angle=i*Math.PI/4+Math.PI/8;cy(a+Math.cos(angle)*1.12,2.55,c+Math.sin(angle)*1.12,.05,.05,.12,cream,6);}
  solid(a,c,2.70,1.52);
 }
 // Low planters define the patio edge without obstructing the entrance.
 for(const a of [-5.25,5.25]){
  const c=front+4.95;b(a,.26,c,.83,.52,.64,oak);b(a,.53,c,.87,.08,.68,dark);
  for(const dx of [-.25,0,.25]){mesh(g,new T.IcosahedronGeometry(.18,0),0x729052,a+dx,.72,c);mesh(g,new T.IcosahedronGeometry(.085,0),0xf3d5ac,a+dx,.87,c);}
  solid(a,c,.87,.68);
 }
 // Warehouse has a dedicated framed threshold and real shelves; no separate
 // pretend inventory. Its right-side floor is a separate material.
 b(3.55,.138,.92,4.45,.035,6.85,0xb8a78e);
 for(let i=0;i<7;i++)b(3.55,.160,-2.25+i,4.35,.013,.025,0xa99478);
 for(const [a,c,ww,dd] of [[1.45,-1.32,.16,2.0],[1.45,3.37,.16,2.2]]){
  b(a,.69,c,ww,1.38,dd,cream);b(a,1.4,c,.24,.12,dd+.08,oak);solid(a,c,.24,dd+.08);
 }
 label("WAREHOUSE",3.4,2.05,-2.85,2.25);
 for(const dz of [-1.55,.23,2.01,3.79]){
  const sx=5.28;
  for(const zz of [-.71,.71])for(const xx of [-.29,.29])b(sx+xx,1.07,dz+zz,.09,2.12,.09,dark);
  for(const yy of [.30,.97,1.64]){
   b(sx,yy,dz,.77,.09,1.50,oak);
   for(const [i,col] of [[-1,0xb99162],[1,0xc8a77a]]){
    b(sx,yy+.22,dz+i*.34,.55,.35,.58,col);b(sx-.29,yy+.23,dz+i*.34,.025,.09,.17,cream);
   }
  }
  solid(sx,dz,.83,1.57);
 }
 b(4.52,.88,-2.54,1.18,1.76,.76,0x8c9d98);const fridgeDoor=new T.Group();const fridgeFace=new T.Group();fridgeFace.position.set(3.89,0,-1.98);fridgeFace.rotation.y=-Math.PI/2;g.add(fridgeFace);fridgeDoor.position.set(0,.88,0);fridgeFace.add(fridgeDoor);box(fridgeDoor,.50,0,0,1.0,1.76,.12,0xa5b8b5);box(fridgeDoor,.50,.28,.07,.94,.04,.05,dark);box(fridgeDoor,.82,.54,.10,.07,.28,.08,brass);box(fridgeDoor,.82,-.20,.10,.07,.28,.08,brass);solid(4.52,-2.48,1.22,.94);
 for(const dz of [3.92,4.62]){
  b(2.85,.29,dz,.70,.57,.67,oak);for(const a of [-.23,.23])b(2.85+a,.29,dz+.35,.075,.56,.045,cream);
  solid(2.85,dz,.75,.70);
 }
 // Warm wall lamps, low enough to preserve an unobstructed cutaway.
 for(const a of [-5.0,0,5.0]){b(a,2.16,-5.33,.23,.24,.16,dark);b(a,2.16,-5.20,.16,.15,.11,0xffd99c);b(a,2.30,-5.18,.32,.07,.22,brass);}
 const steam=[];
 for(const a of [-4.5,-3,-1.5,4.48])for(let i=0;i<3;i++){
  const m=mesh(g,new T.IcosahedronGeometry(.085,0),0xf8f0df,a,1.9,-4.48);m.material=m.material.clone();m.material.transparent=true;m.material.depthWrite=false;m.visible=false;steam.push({m,a,i});
 }
 const water=mesh(g,new T.CylinderGeometry(.027,.027,.32,6),0x82c6d3,-4.95,1.44,-1.13);water.visible=false;
 function effects(action,t,reduced=false){
  const kind=action?.kind,open=action?Math.min(1,t*3,Math.max(0,(2-t)*3)):0;
  let target=kind==="chop"?cut:null;
  const beat=kind==="chop"&&!reduced?Math.max(0,Math.sin(t*12))**8:0;
  for(let i=0;i<slices.length;i++){
   const slice=slices[i];
   slice.position.z=(i-2)*(.061+beat*.014);
   slice.rotation.z=(i-2)*beat*.04;
  }
  for(const [index,pot] of pots.entries()){
   const stirring=kind==="cook"&&index===(action.slot??0);
   pot.knob.visible=pot.lid.visible=!stirring;pot.soup.visible=stirring;
   for(const [j,bubble] of pot.bubbles.entries()){
    bubble.visible=stirring;
    if(stirring)bubble.scale.setScalar((t*2.2+j*.5)%1);
   }
   if(stirring)target=pot.soup;
  }
  ovenDoor.rotation.x=kind==="bake"?open*1.1:0;
  fridgeDoor.rotation.y=kind==="fridge"?-open*1.15:0;water.visible=kind==="wash";
  for(const {m,a,i} of steam){
   const isBar=a===4.48,slot=[-4.5,-3,-1.5].indexOf(a);
   m.visible=isBar?kind==="brew":kind==="cook"&&(action.slot===undefined||slot===action.slot);
   if(m.visible){const f=(t*.85+i/3)%1;m.position.y=(isBar?1.68:1.86)+f*.65;m.position.x=a+Math.sin(t*3+i)*.07;m.scale.setScalar(.6+f);m.material.opacity=(1-f)*.55;}
  }
  return target;
 }
 return {exterior,effects,door,doorMeshes};
}
