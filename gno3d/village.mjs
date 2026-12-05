import {createPresence} from "./village-presence.mjs";
import {mountVillageTrade} from "./village-trade.mjs";
import {mountTownFeed} from "./town-feed.mjs";
import {createWorldReader} from "./chain/world-reader.mjs";
import {STATIONS,nearestStation,villageDestination} from "./village-layout.mjs";
import {rect,blocked} from "./rooms.mjs";
import {stick,worldInput,angleDelta,approach,createRenderBudget} from "./controls.mjs";
const el=id=>document.getElementById(id),reader=createWorldReader();
let selected=null,data=null,busy=false,readError="",near=null,stationView="browse",guide=null,guideLabel="";
const WORLD_SCALE=2.4, EDGE=11*WORLD_SCALE;
// Preserve the existing presence wire-coordinate range and logical station layout.
const worldPos=n=>n*WORLD_SCALE, wirePos=n=>Math.max(-11,Math.min(11,n/WORLD_SCALE));
// Separate village bounds from the smaller farm movement limit.
function moveVillage(x,z,dx,dz,obstacles){
 const steps=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dz))/.12));
 for(let i=0;i<steps;i++){const xx=Math.max(-EDGE,Math.min(EDGE,x+dx/steps)),zz=Math.max(-EDGE,Math.min(EDGE,z+dz/steps));if(!blocked(xx,z,obstacles,.38))x=xx;if(!blocked(x,zz,obstacles,.38))z=zz;}
 return {x,z};
}
const trading=mountVillageTrade({onSettled:()=>void refresh(),onChange:()=>{if(trading.state().pending){stationView="actions";setPanel(true);}renderViews();updateDock();}});
const descriptions={market:"Shared market orders and NPC supplies.",quests:"Player-created supply requests with Coin escrow.",ranks:"Weekly on-chain scores by profession.",well:"Recover energy, satiety and hydration here.",assets:"Unique productive hens and their recorded owners.",farm:"Return to your wallet-bound World farm."};
const stationArt={market:"▤",quests:"▧",ranks:"♜",well:"◉",assets:"◇",farm:"⌂"};
const stationSub={market:"Buy & sell supplies",quests:"Player requests",ranks:"Weekly scores",well:"Food, water & rest",assets:"Productive hens",farm:"Your own homestead"};
for(const s of STATIONS){const b=document.createElement("button"),icon=document.createElement("span"),copy=document.createElement("span"),title=document.createElement("strong"),sub=document.createElement("small");b.type="button";icon.className="directory-emblem";icon.textContent=stationArt[s.id];icon.setAttribute("aria-hidden","true");title.textContent=s.name;sub.textContent=stationSub[s.id];copy.append(title,sub);b.append(icon,copy);b.dataset.station=s.id;b.setAttribute("aria-pressed","false");b.onclick=()=>choose(s);el("directory").append(b);}
function renderViews(){
 const pending=trading.state().pending,actionable=["market","quests","well","assets"].includes(selected?.id);
 const actions=!!pending||actionable&&stationView==="actions";
 el("directory").hidden=!!selected||!!pending;
 el("directory-back").hidden=!selected||!!pending;
 el("guide-start").hidden=!selected||!!pending;
 el("station-views").hidden=!actionable||!!pending||selected?.id==="well";
 el("station-data").hidden=actions;
 // The signed controller owns the hidden state of its root. Only change its presentation via an ancestor class.
 el("station-panel").classList.toggle("show-station-actions",actions);
 el("station-panel").classList.toggle("station-recovery",!!pending);
 el("station-emblem").textContent=selected?stationArt[selected.id]:"✦";
 el("quest-note").hidden=selected?.id!=="quests";
 for(const b of el("station-views").querySelectorAll("button"))b.setAttribute("aria-pressed",String(b.dataset.stationView===stationView));
}
el("directory-back").onclick=()=>choose(null);
for(const b of el("station-views").querySelectorAll("button"))b.onclick=()=>{stationView=b.dataset.stationView;renderViews();};
function card(title,detail){const a=document.createElement("article"),h=document.createElement("strong"),p=document.createElement("p");h.textContent=title;p.textContent=detail;a.append(h,p);el("station-data").append(a);}
function updateDock(){
 const pending=trading.state().pending;
 el("near-station").textContent=pending?"Transaction pending":guide?guideLabel||"Follow map · "+guide.name:selected?.name??"Town square";
 el("guide-cancel").hidden=!guide||!!pending;
 el("station-toggle").textContent=pending?"Check request":selected?"Open station":"Directory";
}
const mapX=x=>50+x/11*43;
function clearGuide(){guide=null;guideLabel="";el("map-guide").style.display="none";updateDock();}
function showMap(open){el("map-toggle").setAttribute("aria-expanded",String(open));el("village-map").classList.toggle("map-expanded",open);}
el("guide-start").onclick=()=>{if(!selected||trading.state().pending)return;guide=selected;guideLabel="Follow map · "+guide.name;const dest=el("map-guide-destination"),line=el("map-guide-line");dest.setAttribute("cx",mapX(guide.x));dest.setAttribute("cy",mapX(guide.z));line.setAttribute("x2",mapX(guide.x));line.setAttribute("y2",mapX(guide.z));el("map-guide").style.display="";showMap(true);setPanel(false);updateDock();};
el("guide-cancel").onclick=clearGuide;
function allowTravel(e){const s=trading.state();if(s.busy||s.pending){e.preventDefault();stationView="actions";renderViews();setPanel(true);updateDock();}}
el("return-farm").addEventListener("click",allowTravel);
el("station-action").addEventListener("click",allowTravel);
function setPanel(open){
 el("station-panel").hidden=!open;el("station-toggle").setAttribute("aria-expanded",String(open));
 if(open)el("station-close").focus();else {if(!trading.state().pending)choose(STATIONS.find(s=>s.id===near)??null);el("village-scene").querySelector("canvas")?.focus();}
}
el("station-toggle").onclick=()=>setPanel(el("station-panel").hidden);
el("station-close").onclick=()=>setPanel(false);
el("map-toggle").onclick=()=>showMap(el("map-toggle").getAttribute("aria-expanded")!=="true");
el("phone-shortcut").onclick=()=>el("open-feed").click();
addEventListener("keydown",e=>{
 if(e.key==="Escape"&&!el("town-feed").open&&!el("station-panel").hidden){e.preventDefault();setPanel(false);}
 if(e.key.toLowerCase()==="e"&&el("station-panel").hidden&&!el("town-feed").open&&!["BUTTON","A","INPUT","SELECT","TEXTAREA"].includes(document.activeElement?.tagName)){e.preventDefault();setPanel(true);}
});
function choose(s){selected=s;stationView=s?.id==="well"?"actions":"browse";trading.select(s);render();renderViews();updateDock();}
function render(){
 const s=selected;el("station-title").textContent=s?.name??"Explore the square";el("station-detail").textContent=s?descriptions[s.id]:"Walk near a station or use the directory.";
 for(const b of el("directory").children)b.setAttribute("aria-pressed",String(b.dataset.station===s?.id));
 const a=el("station-action");a.hidden=s?.id!=="farm";if(s?.id==="farm"){a.href=villageDestination(s.id);a.textContent="Return to your farm ↗";}
 el("station-data").replaceChildren();
 if(!s||!["market","quests","ranks","assets"].includes(s.id))return;
 if(!data){card(readError?"RPC read failed":"Waiting for chain data",readError||"No simulated balances or activity.");return;}
 if(s.id==="market"||s.id==="quests"){
  card(data.orderCount+" player orders",data.orders.length?"Latest "+data.orders.length+" recorded requests.":"No player orders yet. Open My actions to create a request.");
  for(const o of data.orders)card("#"+o.id+" · "+o.quantity+" "+o.item,o.status+" · "+o.reward+" Coin · "+new Date(o.deadline*1000).toLocaleString());
 }else if(s.id==="ranks"){
  for(const b of data.leaderboards){card(b.category+" · week "+b.week,b.rows.length?"Verified realm scores":"No ranked activity");for(const [i,r] of b.rows.entries())card("#"+(i+1)+" · "+r.points+" points",r.owner);}
 }else{
  card(data.assetCount+" recorded hens",data.assets.length?"Latest "+data.assets.length+" registered assets.":"No hens registered yet. Open My actions to view purchase and care options.");
  for(const x of data.assets)card("Hen #"+x.id,x.owner+" · "+(x.ready?"Production active":"Idle"));
 }
}
async function refresh(){
 if(busy)return;busy=true;el("sync").disabled=true;data=null;readError="";render();el("network").textContent="Reading Onyx World…";
 try{data=await reader.village();el("network").textContent=data.farms+" farms · "+data.orderCount+" orders · observed block "+data.height;}
 catch(e){readError=e.message;el("network").textContent="World read unavailable · "+readError;}
 finally{busy=false;el("sync").disabled=false;render();}
}
el("sync").onclick=()=>void refresh();mountTownFeed();renderViews();void refresh();
async function startScene(){
 const T=await import("three");const scene=new T.Scene();scene.background=new T.Color(0xb8dcdb);scene.fog=new T.Fog(0xb8dcdb,45,112);
 const renderer=new T.WebGLRenderer({antialias:true});const mobileRender=matchMedia("(pointer:coarse)").matches,renderBudget=createRenderBudget(renderer,{mobile:mobileRender,dpr:devicePixelRatio});renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.domElement.tabIndex=-1;el("village-scene").append(renderer.domElement);
 const camera=new T.PerspectiveCamera(49,1,.1,150),hemi=new T.HemisphereLight(0xfff1d8,0x657b55,2);scene.add(hemi);
 const sun=new T.DirectionalLight(0xffefd4,2.2);sun.position.set(-26,39,19);sun.castShadow=true;sun.shadow.mapSize.set(mobileRender?1024:1536,mobileRender?1024:1536);sun.shadow.bias=-.0004;Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,near:.5,far:100});scene.add(sun);
 const mats=new Map();function mat(c){if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.9}));return mats.get(c);}
 function mesh(parent,g,c,x,y,z){const m=new T.Mesh(g,mat(c));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
 const box=(p,x,y,z,w,h,d,c)=>mesh(p,new T.BoxGeometry(w,h,d),c,x,y,z);
 // Physical village: 52.8 x 52.8 walkable units; the old square was 22 x 22.
 let seed=49371;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const reduced=matchMedia("(prefers-reduced-motion:reduce)").matches;
 const obstacles=[],animate=[];
 const wood=0x79563b,cream=0xe4d0a7,trim=0xc4a06b;
 function tex(kind,repeats){
  const size=256,bytes=new Uint8Array(size*size*4);
  const base=kind==="grass"?[119,158,88]:kind==="stone"?[196,179,147]:[190,159,111];
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){const i=(y*size+x)*4,cellX=(x+((y>>5)%2)*16)%32,cellY=y%32;const edge=kind==="stone"&&(cellX<2||cellY<2);const variation=edge?-24:kind==="stone"?Math.sin((x>>5)*17+(y>>5)*41)*10+(rand()-.5)*9:Math.sin(x*.07)*Math.cos(y*.06)*7+(rand()-.5)*14;for(let k=0;k<3;k++)bytes[i+k]=Math.max(0,Math.min(255,base[k]+variation));bytes[i+3]=255;}
  const t=new T.DataTexture(bytes,size,size,T.RGBAFormat);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(repeats,repeats);t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());return t;
 }
 const grassMat=new T.MeshStandardMaterial({map:tex("grass",14),roughness:1});
 const stoneMat=new T.MeshStandardMaterial({map:tex("stone",4),roughness:1});
 const pathMat=new T.MeshStandardMaterial({map:tex("path",5),roughness:1});
 function plane(x,z,w,d,y,material){const m=new T.Mesh(new T.PlaneGeometry(w,d),material);m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.receiveShadow=true;scene.add(m);return m;}
 plane(0,0,100,100,-.06,grassMat);
 // Continuous radial streets with broad meeting space, not isolated rectangular patches.
 function disc(x,z,r,y,material){const m=new T.Mesh(new T.CircleGeometry(r,64),material);m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.receiveShadow=true;scene.add(m);return m;}
 let streetLayer=0;function street(ax,az,bx,bz,width){const dx=bx-ax,dz=bz-az,m=plane((ax+bx)/2,(az+bz)/2,width,Math.hypot(dx,dz)+1.6,.006+streetLayer++*.00022,pathMat);m.rotation.z=Math.atan2(dx,dz);}
 for(const s of STATIONS){const x=worldPos(s.x),z=worldPos(s.z);street(0,0,x,z,s.id==="farm"?6:4.5);if(s.id!=="farm")disc(x,z,5.9,.012,stoneMat);}
 disc(0,0,9.3,.018,stoneMat);
 const plazaRim=new T.Mesh(new T.RingGeometry(8.65,9.05,64),mat(0xa58a5d));plazaRim.rotation.x=-Math.PI/2;plazaRim.position.y=.024;plazaRim.material=mat(0xa58a5d).clone();plazaRim.material.side=T.DoubleSide;scene.add(plazaRim);
 // Link adjacent districts so walking around the hub is just as useful as crossing it.
 for(const [a,b] of [["market","quests"],["quests","ranks"],["ranks","assets"],["assets","farm"],["farm","well"],["well","market"]]){const A=STATIONS.find(s=>s.id===a),B=STATIONS.find(s=>s.id===b);street(worldPos(A.x),worldPos(A.z),worldPos(B.x),worldPos(B.z),3.2);}
 function group(x,z){const g=new T.Group();g.position.set(x,0,z);scene.add(g);return g;}
 function cyl(p,x,y,z,rt,rb,height,c,n=10){return mesh(p,new T.CylinderGeometry(rt,rb,height,n),c,x,y,z);}
 function roof(p,w,d,y,color){const geo=new T.BufferGeometry();const a=w/2,b=d/2,H=1.2;geo.setAttribute("position",new T.Float32BufferAttribute([-a,0,-b,a,0,-b,0,H,-b,-a,0,b,0,H,b,a,0,b,-a,0,-b,0,H,-b,0,H,b,-a,0,-b,0,H,b,-a,0,b,0,H,-b,a,0,-b,a,0,b,0,H,-b,a,0,b,0,H,b],3));geo.computeVertexNormals();const m=mesh(p,geo,color,0,y,0);m.material=mat(color).clone();m.material.side=T.DoubleSide;return m;}
 function tree(x,z,scale=1){const g=group(x,z);g.scale.setScalar(scale);cyl(g,0,.95,0,.14,.23,1.9,wood,7);for(const [a,b,c,r,t] of [[0,2.25,0,1.13,0x497447],[-.52,2.2,.18,.8,0x608c4d],[.49,2.45,-.2,.78,0x76a256],[0,2.9,.03,.72,0x83a75b]])mesh(g,new T.IcosahedronGeometry(r,1),t,a,b,c);if(Math.abs(x)<EDGE&&Math.abs(z)<EDGE)obstacles.push(rect(x,z,.65*scale,.65*scale));}
 function bush(x,z,k=1){const g=group(x,z);for(const [a,b,r] of [[-.28,.28,.4],[.23,.35,.48],[0,.48,.42]])mesh(g,new T.IcosahedronGeometry(r*k,1),0x648d4c,a*k,b*k,0);return g;}
 function bench(x,z,rot=0){const g=group(x,z);g.rotation.y=rot;for(const a of [-.69,.69]){box(g,a,.25,0,.13,.5,.5,wood);box(g,a,.66,-.24,.11,.78,.12,wood);}for(const a of [-.17,0,.17])box(g,0,.52,a,1.65,.10,.15,trim);box(g,0,.9,-.28,1.65,.14,.1,trim);box(g,0,.72,-.28,1.65,.12,.1,trim);obstacles.push(rect(x,z,rot? .65:1.75,rot?1.75:.65));}
 function lamp(x,z){const g=group(x,z);cyl(g,0,.1,0,.24,.29,.2,0x887b63);cyl(g,0,1.05,0,.055,.09,1.95,wood,8);box(g,0,2.12,0,.28,.34,.28,0xeac57b);box(g,0,2.32,0,.4,.12,.4,wood);box(g,0,1.94,0,.36,.08,.36,wood);obstacles.push(rect(x,z,.42,.42));}
 function flowers(x,z){const g=group(x,z);box(g,0,.13,0,1.65,.26,.68,wood);box(g,0,.27,0,1.52,.04,.55,0x69523e);for(let i=0;i<9;i++){const a=-.65+i*.16,b=(i%2-.5)*.25;cyl(g,a,.42,b,.016,.024,.29,0x547a3e,5);mesh(g,new T.IcosahedronGeometry(.09,0),[0xf3d18a,0xe6ab88,0xf3e6bf][i%3],a,.6,b);}obstacles.push(rect(x,z,1.7,.7));}
 function sign(name,x,z,y=3.4){
  const c=document.createElement("canvas");c.width=512;c.height=112;const a=c.getContext("2d");a.fillStyle="#314936";a.fillRect(0,0,512,112);a.strokeStyle="#d7b77a";a.lineWidth=5;a.strokeRect(5,5,502,102);a.fillStyle="#f5e9d2";a.font="bold 37px Georgia";a.textAlign="center";a.fillText(name,256,71,468);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const sprite=new T.Sprite(new T.SpriteMaterial({map:tex,depthWrite:false}));sprite.position.set(x,y,z);sprite.scale.set(3.3,.72,1);scene.add(sprite);return sprite;
 }
 // Landmark is north of the meeting floor, keeping the middle clear for visitors.
 const fountain=group(0,-2.8);
 cyl(fountain,0,.16,0,2.45,2.65,.32,0xa58c69,24);
 cyl(fountain,0,.4,0,2.15,2.3,.48,0xb8a98d,24);
 cyl(fountain,0,.65,0,1.92,1.92,.04,0x619b9f,32);
 const basinRim=mesh(fountain,new T.TorusGeometry(2.11,.15,8,36),0xe1cda6,0,.66,0);basinRim.rotation.x=Math.PI/2;
 cyl(fountain,0,.96,0,.26,.49,.8,0xe1cda6,16);
 cyl(fountain,0,1.43,0,.7,.3,.22,0xc7b28c,20);
 cyl(fountain,0,1.58,0,.5,.6,.08,0x75b7b1,20);
 const sprout=group(0,-2.8);cyl(sprout,0,1.94,0,.055,.09,.65,0x718f4e,8);
 for(const a of [-1,1]){const leaf=mesh(sprout,new T.SphereGeometry(.34,10,8),0x729950,a*.24,2.23,0);leaf.scale.set(1.15,.5,.38);leaf.rotation.z=a*.65;}
 obstacles.push(rect(0,-2.8,4.5,4.5));
 const ripples=[];for(let i=0;i<3;i++){const r=mesh(fountain,new T.RingGeometry(.88,.93,40),0xc0e0cc,0,.69+i*.003,0);r.rotation.x=-Math.PI/2;r.material=mat(0xc0e0cc).clone();r.material.side=T.DoubleSide;r.material.transparent=true;r.material.depthWrite=false;ripples.push(r);}
 animate.push(t=>ripples.forEach((r,i)=>{const a=(t*.38+i/3)%1;r.scale.setScalar(.42+a*1.48);r.material.opacity=(1-a)*.65;}));
 const meeting=mesh(scene,new T.RingGeometry(2.3,2.42,48),0xb59a66,0,.029,4.3);meeting.rotation.x=-Math.PI/2;meeting.material=mat(0xb59a66).clone();meeting.material.side=T.DoubleSide;
 for(const [x,z,r] of [[-6,-4,Math.PI/2],[6,-4,Math.PI/2],[-6,4,Math.PI/2],[6,4,Math.PI/2],[-3,-7,0],[3,-7,0]]){bench(x,z,r);flowers(x+(x<0?-.9:.9),z+(z>0?1:-1));}
 for(const [x,z] of [[-5,-8],[5,-8],[-5,8],[5,8],[-9,-3],[9,3]])lamp(x,z);
 // Flower beds and low greenery at the street intersections preserve open routes.
 for(const [x,z] of [[-8,8],[8,8],[-8,-8],[8,-8],[-11,2],[11,2],[-3,11],[3,11]]){flowers(x,z);bush(x+(x<0?-1.3:1.3),z,.8);}
 function crate(x,z,k=1){const g=group(x,z);box(g,0,.32*k,0,.72*k,.64*k,.72*k,0x9a754c);for(const a of [-.24,.24])box(g,a*k,.32*k,.375*k,.1*k,.64*k,.05*k,trim);obstacles.push(rect(x,z,.76*k,.76*k));}
 function barrel(x,z){const g=group(x,z);cyl(g,0,.44,0,.32,.34,.88,0x916745,10);for(const y of [.18,.7])cyl(g,0,y,0,.35,.35,.09,0x6b6e62,10);obstacles.push(rect(x,z,.7,.7));}
 function canopy(x,z,color){const g=group(x,z);for(const a of [-1,1])for(const b of [-.8,.8])box(g,a,1.25,b,.12,2.5,.12,wood);box(g,0,.5,0,1.75,1,.75,0xae885b);for(let i=0;i<6;i++)box(g,-.95+i*.38,2.45,0,.37,.12,2.0,i%2?cream:color);obstacles.push(rect(x,z,2.2,1.9));}
 function fenceLine(ax,az,bx,bz){const g=group(0,0),dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz),n=Math.ceil(len/1.4);for(let i=0;i<=n;i++)box(g,ax+dx*i/n,.5,az+dz*i/n,.14,1,.14,wood);for(const y of [.32,.72]){const b=box(g,(ax+bx)/2,y,(az+bz)/2,len,.13,.12,trim);b.rotation.y=-Math.atan2(dz,dx);}obstacles.push(rect((ax+bx)/2,(az+bz)/2,Math.abs(dx)+.18,Math.abs(dz)+.18));}
 // Distinct districts: market hall, notice board, civic hall, rest garden, livestock exchange and farm arch.
 const signs=[];
 for(const s of STATIONS){
  const x=worldPos(s.x),z=worldPos(s.z),g=group(x,z);
  if(s.id==="farm"){
   for(const a of [-1.65,1.65]){box(g,a,1.55,0,.45,3.1,.65,wood);box(g,a,.35,0,.7,.7,.8,0xb5a38a);box(g,a,3,0,.6,.2,.75,trim);obstacles.push(rect(x+a,z,.6,.8));}
   box(g,0,3.1,0,3.9,.35,.85,0x557647);roof(g,4.2,1.5,3.3,0x557647);signs.push({sprite:sign("Farm road",x,z,4.9),x,z});
  }else if(s.id==="well"){
   cyl(g,0,.28,0,1.48,1.62,.55,0xa99b82,20);cyl(g,0,.56,0,1.22,1.22,.04,0x6ca5a1,24);cyl(g,0,.81,0,.22,.36,.48,0xb3a68c);
   const pool=mesh(g,new T.RingGeometry(.4,.45,32),0xc8e0c5,0,.6,0);pool.rotation.x=-Math.PI/2;pool.material=mat(0xc8e0c5).clone();pool.material.side=T.DoubleSide;animate.push(t=>{pool.scale.setScalar(1+.7*(.5+.5*Math.sin(t*1.5)));});
   bench(x-2.8,z,Math.PI/2);bench(x+2.8,z,Math.PI/2);flowers(x,z-2.7);obstacles.push(rect(x,z,3.1,3.1));
   // Open-air inn terrace, with tables and seats, beside the refreshment station.
   const inn=group(x,z-4.2);for(const a of [-2,2])for(const b of [-1.25,1.25])box(inn,a,1.4,b,.18,2.8,.18,wood);roof(inn,4.6,3.1,2.75,0x688ba2);
   for(const a of [-1.1,1.1]){cyl(inn,a,.55,0,.12,.16,1.1,wood);cyl(inn,a,1.08,0,.53,.53,.12,trim);for(const b of [-.85,.85]){box(inn,a,.35,b,.42,.16,.42,trim);box(inn,a,.15,b,.17,.35,.17,wood);}}
   obstacles.push(rect(x,z-4.2,4.2,2.8));signs.push({sprite:sign("Rest garden",x,z,2.9),x,z});
  }else if(s.id==="quests"){
   box(g,0,.23,0,4.1,.42,2,0xb39f82);for(const a of [-1.65,1.65])box(g,a,1.4,0,.24,2.6,.3,wood);box(g,0,1.5,0,3.05,1.72,.2,wood);box(g,0,1.5,.13,2.82,1.48,.07,0xa27b4d);
   for(let i=0;i<6;i++){const a=(i%3-1)*.82,b=1.13+Math.floor(i/3)*.72;box(g,a,b,.19,.66,.58,.025,0xf1dfb3);for(let j=0;j<3;j++)box(g,a,b+.1-j*.12,.208,.43,.018,.008,0x8d7657);}
   roof(g,4,2.0,2.8,0xb58a4d);obstacles.push(rect(x,z,4.1,2));signs.push({sprite:sign("Quest board",x,z,4.5),x,z});
  }else{
   const isMarket=s.id==="market",isRank=s.id==="ranks",w=isMarket?5.6:isRank?5.1:5.2,d=3.6;
   box(g,0,.16,0,w+.35,.3,d+.35,0xb3a085);
   box(g,0,1.14,-d/2+.12,w,2.1,.24,cream);
   for(const a of [-w/2+.18,w/2-.18]){box(g,a,1.14,0,.27,2.1,d,cream);for(const b of [-d/2+.15,d/2-.15])box(g,a,1.46,b,.23,2.7,.23,wood);}
   box(g,0,.55,d/2-.25,w-.35,1.05,.62,0x9b754d);box(g,0,1.13,d/2-.25,w-.12,.15,.86,trim);box(g,0,2.75,0,w+.15,.2,d+.1,wood);roof(g,w+.8,d+.7,2.8,s.color);
   for(let i=0;i<9;i++){const a=-w/2+(i+.5)*w/9;box(g,a,2.39,d/2+.24,w/9-.02,.12,.8,i%2?cream:s.color);box(g,a,2.25,d/2+.61,w/9-.02,.24,.08,i%2?cream:s.color);}
   for(const a of [-w/2+.35,w/2-.35])box(g,a,1.8,d/2-.23,.12,1.25,.15,wood);
   if(isMarket){for(let i=0;i<5;i++){const a=-1.8+i*.88;box(g,a,1.28,d/2-.28,.72,.19,.6,0x8c6642);for(let j=0;j<5;j++)mesh(g,new T.IcosahedronGeometry(.105,0),[0xe5ba69,0x87a153,0xbc7352][i%3],a+(j%3-1)*.16,1.44,d/2-.37+Math.floor(j/3)*.2);}}
   else if(isRank){for(let i=0;i<3;i++){const a=(i-1)*1.2,y=i===1?1.9:1.65;box(g,a,1.38,d/2-.25,.7,.3,.65,0x9b7a50);cyl(g,a,y,d/2-.25,.18,.1,.42,0xd8b56d,10);cyl(g,a,y-.28,d/2-.25,.07,.07,.18,0x866746,8);}}
   else{for(const a of [-1.4,0,1.4]){box(g,a,1.4,d/2-.28,.72,.36,.65,0x9b794f);for(const b of [-.25,.25])box(g,a+b,1.48,d/2-.6,.08,.48,.08,trim);}}
   obstacles.push(rect(x,z,w+.4,d+.35));
   if(isMarket){canopy(x-4,z+1.6,0xa76d46);canopy(x+4,z+1.6,0x758c54);crate(x-3.6,z-1.2);crate(x+3.6,z-1.2);barrel(x-3.5,z+3.1);flowers(x+3.8,z+3.5);}
   else if(isRank){
    // Civic clock tower gives the district a recognizable silhouette.
    box(g,0,3.9,-.7,1.65,2.1,1.7,cream);roof(g,2.0,2.05,4.9,0x527e70);
    const clock=cyl(g,0,4.05,.21,.49,.49,.08,0xf4e4bc,20);clock.rotation.x=Math.PI/2;
    box(g,0,4.15,.27,.035,.24,.035,0x574d3e);box(g,.13,4.05,.27,.25,.035,.035,0x574d3e);
    flowers(x-3.7,z+2.1);flowers(x+3.7,z+2.1);
   }else{
    // A real walkable livestock yard facade; decor does not represent owned assets.
    const left=x-4.6,right=x+4.6,back=z-4.5,front=z+4.1;
    fenceLine(left,back,left,front);fenceLine(right,back,right,front);fenceLine(left,back,right,back);fenceLine(left,front,x-1.6,front);fenceLine(x+1.6,front,right,front);
    for(const a of [-3.5,3.5]){const hay=group(x+a,z-2.7);box(hay,0,.35,0,1,.7,.7,0xc9aa58);for(const b of [-.25,.25])box(hay,b,.36,0,.06,.72,.74,0x94784a);obstacles.push(rect(x+a,z-2.7,1,.7));}
    crate(x-3.4,z+2.7);barrel(x+3.4,z+2.7);
   }
   signs.push({sprite:sign(isMarket?"Market hall":isRank?"Civic hall":"Livestock exchange",x,z+d/2,isRank?6.5:4.5),x,z});
  }
 }
 // Peripheral garden groves, fences and small town silhouettes. No fictitious NPCs.
 for(const [x,z] of [[-22,-20],[-18,-23],[-10,-22],[10,-22],[18,-23],[22,-20],[-23,-10],[23,-10],[-23,4],[23,4],[-22,19],[-18,23],[18,23],[22,19],[-8,20],[8,20]])tree(x,z,.9+rand()*.45);
 for(const [x,z] of [[-10,7],[10,7],[-18,3],[18,3],[-10,-13],[10,-13],[-4,20],[4,20],[-21,7],[21,7],[-19,-15],[19,-15]])bush(x,z,1.2);
 for(const [x,z] of [[-19,-4],[19,-4],[-19,19],[19,19],[-6,18],[6,18],[-6,-19],[6,-19]]){tree(x,z,.9);flowers(x+1.5,z+.6);bench(x,z+1.8);}
 for(const [x,z] of [[-11,-4],[11,-4],[-10,12],[10,12],[-5,-13],[5,-13],[-3,17],[3,17],[-21,0],[21,0]])lamp(x,z);
 for(const x of [-20,20])for(const z of [-17,17])flowers(x,z);
 for(const side of [-1,1])for(let i=0;i<7;i++){const x=side*25,z=-21+i*7;box(scene,x,.57,z,.18,1.15,.2,wood);if(i<6){box(scene,x,.42,z+3.5,.12,.13,7,trim);box(scene,x,.86,z+3.5,.12,.13,7,trim);}}
 // Background buildings sit beyond the walkable bounds; scenery, not inaccessible shops.
 for(const [x,z,c] of [[-12,-31,0xa4694f],[0,-34,0x718454],[13,-31,0xb18d52],[-32,-9,0x8c7253],[32,-8,0x688a73]]){const g=group(x,z);box(g,0,1.6,0,5.5,3.2,4.5,cream);roof(g,6.2,5.1,3.2,c);box(g,0,1,2.27,1.1,2,.1,wood);for(const a of [-1.6,1.6])box(g,a,1.8,2.28,.75,.85,.08,0x83a6a2);}
 // Shared meshes for meadow accents keep draw calls bounded.
 const blades=new T.InstancedMesh(new T.ConeGeometry(.09,.27,3),mat(0xadc475),300);const dummy=new T.Object3D();
 for(let i=0;i<300;i++){let x=(rand()-.5)*56,z=(rand()-.5)*56;if(Math.abs(x)<19&&Math.abs(z)<19)x=(x<0?-1:1)*(21+rand()*5);dummy.position.set(x,.13,z);dummy.rotation.set(0,rand()*6.28,.1);dummy.scale.setScalar(.6+rand()*.65);dummy.updateMatrix();blades.setMatrixAt(i,dummy.matrix);}scene.add(blades);
 // Match the farm avatar's hat, shirt, straps, face, arms and two separate boots.
 // Same proportions, face, workwear and hat as the Private Farm avatar.
 function character(node,shirt){
  const body=new T.Group();node.add(body);
  box(body,0,.88,0,.55,.7,.36,shirt);box(body,0,.73,.195,.43,.41,.04,0x547b76);
  mesh(body,new T.IcosahedronGeometry(.3,1),0xe0a879,0,1.43,0);
  cyl(body,0,1.58,0,.48,.48,.08,0xdbb46a,16);cyl(body,0,1.72,0,.27,.34,.24,0xd4a352,16);cyl(body,0,1.635,0,.335,.35,.06,0x8c6643,16);
  for(const side of [-1,1]){const ear=mesh(body,new T.IcosahedronGeometry(.075,1),0xd99e72,side*.285,1.42,0);ear.scale.set(.58,1.02,.72);box(body,side*.14,1.02,.226,.058,.055,.025,0xd7b46c);box(body,side*.12,1.46,.267,.045,.065,.035,0x47392d);}
  mesh(body,new T.IcosahedronGeometry(.052,1),0xd49a70,0,1.40,.29);box(body,0,1.33,.266,.09,.023,.024,0x8d634f);
  box(body,0,1.18,.205,.27,.10,.075,0xb97251);const knot=mesh(body,new T.IcosahedronGeometry(.065,1),0xb97251,.10,1.13,.25);knot.scale.set(.8,1.05,.7);
  const legs=[],arms=[];
  for(const side of [-1,1]){const leg=new T.Group();leg.position.set(side*.15,.64,0);body.add(leg);box(leg,0,-.24,0,.22,.47,.24,0x344a51);box(leg,0,-.48,.07,.25,.14,.36,0x604936);legs.push(leg);
   const arm=new T.Group();arm.position.set(side*.39,1.1,0);body.add(arm);box(arm,0,-.16,0,.22,.28,.25,shirt);box(arm,0,-.36,0,.18,.25,.19,0xe2a778);arms.push(arm);}
  return {body,legs,arms,phase:0};
 }
 function gait(rig,node,dx,dz,dt,now){
  const speed=dt>0?Math.hypot(dx,dz)/dt:0,strength=Math.min(1,speed/5.5);
  if(speed>.025){node.rotation.y+=angleDelta(node.rotation.y,Math.atan2(dx,dz))*(1-Math.exp(-dt*14));rig.phase+=dt*13*strength;}
  for(let i=0;i<2;i++){const swing=Math.sin(rig.phase+i*Math.PI)*.65*strength;rig.legs[i].rotation.x=approach(rig.legs[i].rotation.x,swing,18,dt);rig.arms[i].rotation.x=approach(rig.arms[i].rotation.x,-swing*.7,18,dt);}
  rig.body.position.y=approach(rig.body.position.y,reduced?0:Math.abs(Math.sin(rig.phase))*strength*.049+(speed<.025?.012*Math.sin(now*.0022):0),12,dt);
 }
 const avatar=new T.Group();scene.add(avatar);avatar.position.set(0,0,6);avatar.rotation.y=Math.PI;const avatarRig=character(avatar,0x376c70);
 const visitors=new Map();
 function updateVisitors(list){
  const ids=new Set(list.map(v=>v.id));
  for(const [id,v] of visitors)if(!ids.has(id)){scene.remove(v.node);v.node.traverse(o=>{if(o.geometry)o.geometry.dispose();});visitors.delete(id);}
  for(const v of list){
   let remote=visitors.get(v.id);
   if(!remote){const node=new T.Group(),rig=character(node,0x798eae);node.position.set(worldPos(v.x),0,worldPos(v.z));scene.add(node);remote={node,rig,x:worldPos(v.x),z:worldPos(v.z)};visitors.set(v.id,remote);}
   remote.x=worldPos(v.x);remote.z=worldPos(v.z);
  }
 }
 const presence=createPresence({onVisitors:updateVisitors,onStatus:message=>{el("presence-status").textContent=message;el("presence-toggle").textContent=presence.active()?"Leave shared village":"Join anonymous presence";}});
 el("presence-toggle").disabled=false;el("presence-toggle").onclick=()=>presence.active()?presence.stop():presence.start();
 addEventListener("pagehide",()=>presence.stop());document.addEventListener("visibilitychange",()=>{if(document.hidden&&presence.active())presence.stop();});
 const pressed=new Set(),mapping={w:"up",arrowup:"up",s:"down",arrowdown:"down",a:"left",arrowleft:"left",d:"right",arrowright:"right"};
 addEventListener("keydown",e=>{const key=mapping[e.key.toLowerCase()];if(key&&el("station-panel").hidden&&!el("town-feed").open&&!["BUTTON","A","INPUT","SELECT","TEXTAREA"].includes(document.activeElement?.tagName)){e.preventDefault();pressed.add(key);}});
 addEventListener("keyup",e=>pressed.delete(mapping[e.key.toLowerCase()]));
 const pad=el("village-pad"),knob=el("village-knob");let pointer=null,analog={x:0,y:0};
 function resetStick(){const id=pointer;pointer=null;analog={x:0,y:0};pad.classList.remove("held");knob.style.transform="translate(0px,0px)";if(id!==null&&pad.hasPointerCapture(id))pad.releasePointerCapture(id);}
 function clearMovement(){pressed.clear();resetStick();}
 function moveStick(e){const b=pad.getBoundingClientRect(),radius=b.width*.33,dx=e.clientX-b.left-b.width/2,dy=e.clientY-b.top-b.height/2,scale=Math.min(1,radius/Math.max(.001,Math.hypot(dx,dy)));analog=stick(dx,dy,radius);knob.style.transform="translate("+dx*scale+"px,"+dy*scale+"px)";}
 pad.addEventListener("pointerdown",e=>{if(pointer!==null||!el("station-panel").hidden||el("town-feed").open||e.button!==0)return;e.preventDefault();pointer=e.pointerId;pad.setPointerCapture(pointer);pad.classList.add("held");moveStick(e);});
 pad.addEventListener("pointermove",e=>{if(e.pointerId===pointer)moveStick(e);});
 for(const ev of ["pointerup","pointercancel","lostpointercapture"])pad.addEventListener(ev,e=>{if(e.pointerId===pointer)resetStick();});
 addEventListener("blur",clearMovement);addEventListener("pagehide",clearMovement);document.addEventListener("visibilitychange",()=>{if(document.hidden)clearMovement();});
 function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}
 resize();addEventListener("resize",resize);let last=performance.now();const targetCamera=new T.Vector3(),targetLook=new T.Vector3();let markerX=null,markerY=null;document.addEventListener("visibilitychange",()=>renderBudget.reset());
 function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000);last=now;if(document.hidden){renderBudget.reset();return;}renderBudget.frame(now);
  const paused=el("town-feed").open||!el("station-panel").hidden;if(paused&&(pointer!==null||pressed.size))clearMovement();
  const input=paused?{x:0,z:0}:worldInput(Number(pressed.has("right"))-Number(pressed.has("left"))+analog.x,Number(pressed.has("down"))-Number(pressed.has("up"))+analog.y,0);
  const x=avatar.position.x,z=avatar.position.z,n=moveVillage(x,z,input.x*dt*5.5,input.z*dt*5.5,obstacles);
  avatar.position.x=n.x;avatar.position.z=n.z;
  gait(avatarRig,avatar,n.x-x,n.z-z,dt,now);
  void presence.tick(wirePos(avatar.position.x),wirePos(avatar.position.z),now);
  for(const v of visitors.values()){const k=Math.min(1,dt*3),dx=(v.x-v.node.position.x)*k,dz=(v.z-v.node.position.z)*k;v.node.position.x+=dx;v.node.position.z+=dz;gait(v.rig,v.node,dx,dz,dt,now);}
  const next=nearestStation(wirePos(avatar.position.x),wirePos(avatar.position.z),1.8);
  if(el("station-panel").hidden&&near!==(next?.id??null)){near=next?.id??null;choose(next);}
  for(const {sprite,x,z} of signs)sprite.visible=Math.hypot(x-avatar.position.x,z-avatar.position.z)<12;
  if(!reduced)for(const fn of animate)fn(now/1000);
  const marker=el("village-position");const mx=mapX(wirePos(avatar.position.x)),my=mapX(wirePos(avatar.position.z));if(mx!==markerX){marker.setAttribute("cx",String(mx));markerX=mx;}if(my!==markerY){marker.setAttribute("cy",String(my));markerY=my;}
  if(guide){if(next?.id===guide.id){clearGuide();showMap(false);}else{const l=el("map-guide-line");l.setAttribute("x1",mx);l.setAttribute("y1",my);const distance=Math.ceil(Math.hypot(worldPos(guide.x)-avatar.position.x,worldPos(guide.z)-avatar.position.z));const label=guide.name+" · "+distance+" steps away";if(guideLabel!==label){guideLabel=label;updateDock();}}}
  const portrait=camera.aspect<.8;targetCamera.set(avatar.position.x,portrait?12.5:15,avatar.position.z+(portrait?12:15));targetLook.set(avatar.position.x,0,avatar.position.z-2.4);
  if(!camera.userData.ready||reduced){camera.position.copy(targetCamera);camera.userData.look=targetLook.clone();camera.userData.ready=true;}else{const k=1-Math.exp(-dt*8);camera.position.lerp(targetCamera,k);camera.userData.look.lerp(targetLook,k);}
  camera.lookAt(camera.userData.look);renderer.render(scene,camera);
 }
 requestAnimationFrame(frame);
}
startScene().catch(e=>{console.error(e);el("scene-error").hidden=false;setPanel(true);});
