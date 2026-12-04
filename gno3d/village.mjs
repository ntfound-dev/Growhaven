import {createPresence} from "./village-presence.mjs";
import {mountVillageTrade} from "./village-trade.mjs";
import {mountTownFeed} from "./town-feed.mjs";
import {createWorldReader} from "./chain/world-reader.mjs";
import {STATIONS,nearestStation,villageDestination} from "./village-layout.mjs";
import {rect,moveWithCollision} from "./rooms.mjs";
const el=id=>document.getElementById(id),reader=createWorldReader();
let selected=null,data=null,busy=false,readError="",near=null;
const WORLD_SCALE=2.4, EDGE=11*WORLD_SCALE;
// Preserve the existing presence wire-coordinate range and logical station layout.
const worldPos=n=>n*WORLD_SCALE, wirePos=n=>Math.max(-11,Math.min(11,n/WORLD_SCALE));
const trading=mountVillageTrade({onSettled:()=>void refresh(),onChange:()=>{if(trading.state().pending)setPanel(true);updateDock();}});
const descriptions={market:"Shared market orders and NPC supplies.",quests:"Player-created supply requests with Coin escrow.",ranks:"Weekly on-chain scores by profession.",well:"Recover energy, satiety and hydration here.",assets:"Unique productive hens and their recorded owners.",farm:"Return to your wallet-bound World farm."};
for(const s of STATIONS){const b=document.createElement("button");b.textContent=s.name;b.dataset.station=s.id;b.setAttribute("aria-pressed","false");b.onclick=()=>choose(s);el("directory").append(b);}
function card(title,detail){const a=document.createElement("article"),h=document.createElement("strong"),p=document.createElement("p");h.textContent=title;p.textContent=detail;a.append(h,p);el("station-data").append(a);}
function updateDock(){
 const pending=trading.state().pending;
 el("near-station").textContent=pending?"Transaction pending":selected?.name??"Town square";
 el("station-toggle").textContent=pending?"Check request":selected?"Open station":"Directory";
}
function setPanel(open){
 el("station-panel").hidden=!open;el("station-toggle").setAttribute("aria-expanded",String(open));
 if(open)el("station-close").focus();else el("village-scene").querySelector("canvas")?.focus();
}
el("station-toggle").onclick=()=>setPanel(el("station-panel").hidden);
el("station-close").onclick=()=>setPanel(false);
el("phone-shortcut").onclick=()=>el("open-feed").click();
addEventListener("keydown",e=>{
 if(e.key==="Escape"&&!el("town-feed").open&&!el("station-panel").hidden){e.preventDefault();setPanel(false);}
 if(e.key.toLowerCase()==="e"&&el("station-panel").hidden&&!el("town-feed").open&&!["BUTTON","A","INPUT","SELECT","TEXTAREA"].includes(document.activeElement?.tagName)){e.preventDefault();setPanel(true);}
});
function choose(s){selected=s;trading.select(s);render();updateDock();}
function render(){
 const s=selected;el("station-title").textContent=s?.name??"Explore the square";el("station-detail").textContent=s?descriptions[s.id]:"Walk near a station or use the directory.";
 for(const b of el("directory").children)b.setAttribute("aria-pressed",String(b.dataset.station===s?.id));
 const a=el("station-action");a.hidden=s?.id!=="farm";if(s?.id==="farm"){a.href=villageDestination(s.id);a.textContent="Return to your farm ↗";}
 el("station-data").replaceChildren();
 if(!s||!["market","quests","ranks","assets"].includes(s.id))return;
 if(!data){card(readError?"RPC read failed":"Waiting for chain data",readError||"No simulated balances or activity.");return;}
 if(s.id==="market"||s.id==="quests"){
  card(data.orderCount+" total orders","Latest "+data.orders.length+" recorded orders; connect your wallet below for signed actions and pagination.");
  for(const o of data.orders)card("#"+o.id+" · "+o.quantity+" "+o.item,o.status+" · "+o.reward+" Coin · "+new Date(o.deadline*1000).toLocaleString());
 }else if(s.id==="ranks"){
  for(const b of data.leaderboards){card(b.category+" · week "+b.week,b.rows.length?"Verified realm scores":"No ranked activity");for(const [i,r] of b.rows.entries())card("#"+(i+1)+" · "+r.points+" points",r.owner);}
 }else{
  card(data.assetCount+" recorded hens","Latest "+data.assets.length+" assets; connect your wallet below for ownership actions.");
  for(const x of data.assets)card("Hen #"+x.id,x.owner+" · "+(x.ready?"Production active":"Idle"));
 }
}
async function refresh(){
 if(busy)return;busy=true;el("sync").disabled=true;data=null;readError="";render();el("network").textContent="Reading Onyx World…";
 try{data=await reader.village();el("network").textContent=data.farms+" farms · "+data.orderCount+" orders · observed block "+data.height;}
 catch(e){readError=e.message;el("network").textContent="World read unavailable · "+readError;}
 finally{busy=false;el("sync").disabled=false;render();}
}
el("sync").onclick=()=>void refresh();mountTownFeed();void refresh();
async function startScene(){
 const T=await import("three");const scene=new T.Scene();scene.background=new T.Color(0xb8dcdb);scene.fog=new T.Fog(0xb8dcdb,45,112);
 const renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,matchMedia("(pointer:coarse)").matches?1.35:1.8));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.domElement.tabIndex=-1;el("village-scene").append(renderer.domElement);
 const camera=new T.PerspectiveCamera(49,1,.1,150),hemi=new T.HemisphereLight(0xfff1d8,0x657b55,2);scene.add(hemi);
 const sun=new T.DirectionalLight(0xffefd4,2.2);sun.position.set(-26,39,19);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);sun.shadow.bias=-.0004;Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,near:.5,far:100});scene.add(sun);
 const mats=new Map();function mat(c){if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.9}));return mats.get(c);}
 function mesh(parent,g,c,x,y,z){const m=new T.Mesh(g,mat(c));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
 const box=(p,x,y,z,w,h,d,c)=>mesh(p,new T.BoxGeometry(w,h,d),c,x,y,z);
 // Physical village: 52.8 x 52.8 walkable units; the old square was 22 x 22.
 let seed=49371;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const reduced=matchMedia("(prefers-reduced-motion:reduce)").matches;
 const obstacles=[],animate=[];
 const wood=0x79563b,cream=0xe4d0a7,trim=0xc4a06b;
 function tex(kind,repeats){
  const c=document.createElement("canvas");c.width=c.height=512;const a=c.getContext("2d");
  a.fillStyle=kind==="grass"?"#91ae65":kind==="stone"?"#ac9473":"#c5a878";a.fillRect(0,0,512,512);
  if(kind==="stone")for(let row=0;row<8;row++)for(let col=-1;col<8;col++){const x=col*64+(row%2)*32,y=row*64;a.fillStyle=["#d0b992","#c0aa85","#d7c3a2","#c9b290"][Math.floor(rand()*4)];a.fillRect(x+2,y+2,60,60);a.strokeStyle="#f2ddae80";a.strokeRect(x+3,y+3,58,58);}
  for(let i=0;i<12000;i++){const x=rand()*512,y=rand()*512,r=.5+rand()*3;a.fillStyle=kind==="grass"?(i%2?"#4d78343a":"#d4d48c55"):(i%2?"#8c6b4530":"#f4dfb24a");a.fillRect(x,y,r,r*.7);}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(repeats,repeats);t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());return t;
 }
 const grassMat=new T.MeshStandardMaterial({map:tex("grass",14),roughness:1});
 const stoneMat=new T.MeshStandardMaterial({map:tex("stone",4),roughness:1});
 const pathMat=new T.MeshStandardMaterial({map:tex("path",5),roughness:1});
 function plane(x,z,w,d,y,material){const m=new T.Mesh(new T.PlaneGeometry(w,d),material);m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.receiveShadow=true;scene.add(m);return m;}
 plane(0,0,100,100,-.06,grassMat);
 plane(0,0,15,15,.012,stoneMat);
 plane(0,-13,6,13,.014,pathMat);plane(0,15,6,16,.014,pathMat);plane(-14,0,14,5,.014,pathMat);plane(14,0,14,5,.014,pathMat);
 for(const [x,z,w,d] of [[-14,-9,12,9],[14,-9,12,9],[-14,12,10,9],[14,12,11,9],[0,-17,10,6]])plane(x,z,w,d,.016,stoneMat);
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
 // The social plaza has a clear central meeting floor, peripheral seating and greenery.
 const compass=mesh(scene,new T.RingGeometry(2.2,2.28,48),0xb59a66,0,.025,0);compass.rotation.x=-Math.PI/2;compass.material=mat(0xb59a66).clone();compass.material.side=T.DoubleSide;
 for(const [x,z,r] of [[-6,-6,0],[6,-6,0],[-6,6,0],[6,6,0]]){bench(x,z,r);flowers(x,z+(z>0?1:-1));}
 for(const [x,z] of [[-4.7,-7.8],[4.7,-7.8],[-4.7,7.8],[4.7,7.8],[-9,-3],[9,3]])lamp(x,z);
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
   bench(x-2.8,z,Math.PI/2);bench(x+2.8,z,Math.PI/2);flowers(x,z-2.7);obstacles.push(rect(x,z,3.1,3.1));signs.push({sprite:sign("Rest garden",x,z,2.9),x,z});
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
   obstacles.push(rect(x,z,w+.4,d+.35));signs.push({sprite:sign(isMarket?"Market hall":isRank?"Civic hall":"Livestock exchange",x,z+d/2,4.5),x,z});
  }
 }
 // Peripheral garden groves, fences and small town silhouettes. No fictitious NPCs.
 for(const [x,z] of [[-22,-20],[-18,-23],[-10,-22],[10,-22],[18,-23],[22,-20],[-23,-10],[23,-10],[-23,4],[23,4],[-22,19],[-18,23],[18,23],[22,19],[-8,20],[8,20]])tree(x,z,.9+rand()*.45);
 for(const [x,z] of [[-10,7],[10,7],[-18,3],[18,3],[-10,-13],[10,-13],[-4,20],[4,20]])bush(x,z,1.2);
 for(const x of [-20,20])for(const z of [-17,17])flowers(x,z);
 for(const side of [-1,1])for(let i=0;i<7;i++){const x=side*25,z=-21+i*7;box(scene,x,.57,z,.18,1.15,.2,wood);if(i<6){box(scene,x,.42,z+3.5,.12,.13,7,trim);box(scene,x,.86,z+3.5,.12,.13,7,trim);}}
 // Background buildings sit beyond the walkable bounds; scenery, not inaccessible shops.
 for(const [x,z,c] of [[-12,-31,0xa4694f],[0,-34,0x718454],[13,-31,0xb18d52],[-32,-9,0x8c7253],[32,-8,0x688a73]]){const g=group(x,z);box(g,0,1.6,0,5.5,3.2,4.5,cream);roof(g,6.2,5.1,3.2,c);box(g,0,1,2.27,1.1,2,.1,wood);for(const a of [-1.6,1.6])box(g,a,1.8,2.28,.75,.85,.08,0x83a6a2);}
 // Shared meshes for meadow accents keep draw calls bounded.
 const blades=new T.InstancedMesh(new T.ConeGeometry(.09,.27,3),mat(0xadc475),300);const dummy=new T.Object3D();
 for(let i=0;i<300;i++){let x=(rand()-.5)*56,z=(rand()-.5)*56;if(Math.abs(x)<19&&Math.abs(z)<19)x=(x<0?-1:1)*(21+rand()*5);dummy.position.set(x,.13,z);dummy.rotation.set(0,rand()*6.28,.1);dummy.scale.setScalar(.6+rand()*.65);dummy.updateMatrix();blades.setMatrixAt(i,dummy.matrix);}scene.add(blades);
 // Match the farm avatar's hat, shirt, straps, face, arms and two separate boots.
 function character(node,shirt){box(node,0,.89,0,.58,.67,.38,shirt);mesh(node,new T.SphereGeometry(.29,12,10),0xe0ac7e,0,1.42,0);cyl(node,0,1.6,0,.46,.46,.08,0xe0bc76,14);cyl(node,0,1.74,0,.25,.34,.24,0xc99b50,14);
  for(const a of [-.16,.16]){box(node,a,.9,.205,.065,.65,.035,0xc69e63);box(node,a,1.44,.26,.035,.055,.03,0x574a38);}
  const legs=[],arms=[];for(const a of [-1,1]){const l=new T.Group();l.position.set(a*.16,.55,0);node.add(l);box(l,0,-.19,0,.23,.39,.25,0x4d5548);box(l,0,-.43,.045,.26,.17,.35,0x604a37);legs.push(l);const arm=new T.Group();arm.position.set(a*.36,1.1,0);node.add(arm);box(arm,0,-.13,0,.19,.31,.22,shirt);box(arm,0,-.34,0,.16,.19,.18,0xe0ac7e);arms.push(arm);}return {legs,arms};
 }
 const avatar=new T.Group();scene.add(avatar);avatar.position.set(0,0,6);const {legs,arms}=character(avatar,0x376c70);
 const visitors=new Map();
 function updateVisitors(list){
  const ids=new Set(list.map(v=>v.id));
  for(const [id,v] of visitors)if(!ids.has(id)){scene.remove(v.node);v.node.traverse(o=>{if(o.geometry)o.geometry.dispose();});visitors.delete(id);}
  for(const v of list){
   let remote=visitors.get(v.id);
   if(!remote){const node=new T.Group();character(node,0x798eae);node.position.set(worldPos(v.x),0,worldPos(v.z));scene.add(node);remote={node,x:worldPos(v.x),z:worldPos(v.z)};visitors.set(v.id,remote);}
   remote.x=worldPos(v.x);remote.z=worldPos(v.z);
  }
 }
 const presence=createPresence({onVisitors:updateVisitors,onStatus:message=>{el("presence-status").textContent=message;el("presence-toggle").textContent=presence.active()?"Leave shared village":"Join anonymous presence";}});
 el("presence-toggle").disabled=false;el("presence-toggle").onclick=()=>presence.active()?presence.stop():presence.start();
 addEventListener("pagehide",()=>presence.stop());document.addEventListener("visibilitychange",()=>{if(document.hidden&&presence.active())presence.stop();});
 const pressed=new Set(),mapping={w:"up",arrowup:"up",s:"down",arrowdown:"down",a:"left",arrowleft:"left",d:"right",arrowright:"right"};
 addEventListener("keydown",e=>{const key=mapping[e.key.toLowerCase()];if(key&&el("station-panel").hidden&&!el("town-feed").open&&!["BUTTON","A","INPUT","SELECT","TEXTAREA"].includes(document.activeElement?.tagName)){e.preventDefault();pressed.add(key);}});
 addEventListener("keyup",e=>pressed.delete(mapping[e.key.toLowerCase()]));addEventListener("blur",()=>pressed.clear());
 for(const b of document.querySelectorAll("[data-move]")){const k=b.dataset.move;b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);pressed.add(k);};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>pressed.delete(k);}
 function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}
 resize();addEventListener("resize",resize);let last=performance.now(),stride=0;
 function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000);last=now;
  const paused=el("town-feed").open||!el("station-panel").hidden;if(paused)pressed.clear();const dx=paused?0:Number(pressed.has("right"))-Number(pressed.has("left")),dz=paused?0:Number(pressed.has("down"))-Number(pressed.has("up")),len=Math.max(1,Math.hypot(dx,dz));
  const n=moveWithCollision(avatar.position.x,avatar.position.z,dx/len*dt*5.5,dz/len*dt*5.5,obstacles,.38);
  avatar.position.x=Math.max(-EDGE,Math.min(EDGE,n.x));avatar.position.z=Math.max(-EDGE,Math.min(EDGE,n.z));
  if(dx||dz){avatar.rotation.y=Math.atan2(dx,dz);stride+=dt*13;}
  legs.forEach((l,i)=>l.rotation.x=dx||dz?Math.sin(stride+i*Math.PI)*.45:0);
  arms.forEach((a,i)=>a.rotation.x=dx||dz?-Math.sin(stride+i*Math.PI)*.36:0);
  void presence.tick(wirePos(avatar.position.x),wirePos(avatar.position.z),now);
  for(const v of visitors.values()){const k=Math.min(1,dt*3);v.node.position.x+=(v.x-v.node.position.x)*k;v.node.position.z+=(v.z-v.node.position.z)*k;}
  const next=nearestStation(wirePos(avatar.position.x),wirePos(avatar.position.z),1.8);
  if(el("station-panel").hidden&&near!==(next?.id??null)){near=next?.id??null;choose(next);}
  for(const {sprite,x,z} of signs)sprite.visible=Math.hypot(x-avatar.position.x,z-avatar.position.z)<12;
  if(!reduced)for(const fn of animate)fn(now/1000);
  const marker=el("village-position");marker.setAttribute("cx",String(50+avatar.position.x/EDGE*43));marker.setAttribute("cy",String(50+avatar.position.z/EDGE*43));
  const portrait=camera.aspect<.8;camera.position.set(avatar.position.x,avatar.position.y+(portrait?16:19),avatar.position.z+(portrait?16:20));camera.lookAt(avatar.position.x,0,avatar.position.z-2.1);renderer.render(scene,camera);
 }
 requestAnimationFrame(frame);
}
startScene().catch(e=>{console.error(e);el("scene-error").hidden=false;setPanel(true);});
