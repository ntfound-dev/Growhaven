import {createPresence} from "./village-presence.mjs";
import {mountVillageTrade} from "./village-trade.mjs";
import {mountTownFeed} from "./town-feed.mjs";
import {createWorldReader} from "./chain/world-reader.mjs";
import {STATIONS,nearestStation,villageDestination} from "./village-layout.mjs";
import {rect,moveWithCollision} from "./rooms.mjs";
const el=id=>document.getElementById(id),reader=createWorldReader();
let selected=null,data=null,busy=false,readError="",near=null;
const trading=mountVillageTrade({onSettled:()=>void refresh(),onChange:()=>{if(trading.state().pending)setPanel(true);updateDock();}});
const descriptions={market:"Shared market orders and NPC supplies.",quests:"Player-created supply requests with Coin escrow.",ranks:"Weekly on-chain scores by profession.",well:"Recover energy, satiety and hydration here.",assets:"Unique productive hens and their recorded owners.",farm:"Return to your wallet-bound World farm."};
for(const s of STATIONS){const b=document.createElement("button");b.textContent=s.name;b.dataset.station=s.id;b.setAttribute("aria-pressed","false");b.onclick=()=>choose(s);el("directory").append(b);}
function card(title,detail){const a=document.createElement("article"),h=document.createElement("strong"),p=document.createElement("p");h.textContent=title;p.textContent=detail;a.append(h,p);el("station-data").append(a);}
function updateDock(){
 const pending=trading.state().pending;
 el("near-station").textContent=pending?"Transaction pending":selected?.name??"Explore the square";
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
 const a=el("station-action");a.hidden=!s;if(s){a.href=villageDestination(s.id);a.textContent=s.id==="farm"?"Return to farm ↗":"Open "+s.name+" ↗";}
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
 const T=await import("three");const scene=new T.Scene();scene.background=new T.Color(0xb8dcdb);scene.fog=new T.Fog(0xb8dcdb,28,75);
 const renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,matchMedia("(pointer:coarse)").matches?1.35:1.8));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.domElement.tabIndex=-1;el("village-scene").append(renderer.domElement);
 const camera=new T.PerspectiveCamera(48,1,.1,90),hemi=new T.HemisphereLight(0xfff1d8,0x657b55,2);scene.add(hemi);
 const sun=new T.DirectionalLight(0xffefd4,2.2);sun.position.set(-10,18,8);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-17,right:17,top:17,bottom:-17});scene.add(sun);
 const mats=new Map();function mat(c){if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.9}));return mats.get(c);}
 function mesh(parent,g,c,x,y,z){const m=new T.Mesh(g,mat(c));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
 const box=(p,x,y,z,w,h,d,c)=>mesh(p,new T.BoxGeometry(w,h,d),c,x,y,z);
 box(scene,0,-.22,0,35,.4,35,0x85ab65);box(scene,0,.015,0,18,.06,18,0xd9c6a1);
 for(let i=-8;i<=8;i+=2)for(let j=-8;j<=8;j+=2)box(scene,i,.05,j,1.93,.025,1.93,(i+j)%4?0xd7c4a4:0xe2d1b5);
 const obstacles=[];
 function sign(name,x,z){
  const c=document.createElement("canvas");c.width=512;c.height=128;const ctx=c.getContext("2d");ctx.fillStyle="#f8f0db";ctx.fillRect(0,0,512,128);ctx.strokeStyle="#775b3d";ctx.lineWidth=12;ctx.strokeRect(6,6,500,116);ctx.fillStyle="#304e39";ctx.font="bold 38px system-ui";ctx.textAlign="center";ctx.fillText(name,256,78,480);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const sprite=new T.Sprite(new T.SpriteMaterial({map:tex}));sprite.position.set(x,3.55,z);sprite.scale.set(3.35,.84,1);scene.add(sprite);
 }
 for(const s of STATIONS){
  const g=new T.Group();g.position.set(s.x,0,s.z);scene.add(g);
  if(s.id==="farm"){box(g,-1.1,1,0,.35,2,.5,0x76583b);box(g,1.1,1,0,.35,2,.5,0x76583b);box(g,0,2.1,0,2.55,.35,.65,s.color);}
  else if(s.id==="well"){mesh(g,new T.CylinderGeometry(1.05,1.05,.65,14),0x9d9b83,0,.35,0);mesh(g,new T.CylinderGeometry(.8,.8,.04,14),0x6fa8b2,0,.69,0);obstacles.push(rect(s.x,s.z,2,2));}
  else{box(g,0,.65,0,3.2,1.3,1.6,0xe9d8af);box(g,0,1.3,0,3.4,.12,1.8,0x76583b);for(const x of [-1.42,1.42])box(g,x,1.9,0,.16,1.3,.18,0x775b3d);const roof=mesh(g,new T.CylinderGeometry(0,2.05,1,4),s.color,0,2.65,0);roof.rotation.y=Math.PI/4;for(const x of [-1.18,0,1.18]){box(g,x,1.15,.82,.95,.2,.06,s.color);}if(s.id==="market"){for(const x of [-.88,-.12,.66]){box(g,x,1.43,.18,.55,.18,.52,0x96704b);for(const q of [-.14,.14])mesh(g,new T.SphereGeometry(.12,8,6),x<0?0xe4b15d:0x779650,x+q,1.59,.18);}}else if(s.id==="quests"){box(g,0,1.82,.06,1.65,.8,.12,0x775b3d);for(const x of [-.5,.03,.53])box(g,x,1.84,.14,.35,.5,.035,0xf1dfab);}else if(s.id==="ranks"){box(g,0,1.63,.16,1.8,.45,.25,0xcba56b);for(const [x,y] of [[-.55,1.95],[0,2.14],[.55,1.87]])mesh(g,new T.CylinderGeometry(.12,.08,.26,8),0xe5bf65,x,y,.16);}else{for(const x of [-.7,.5])box(g,x,1.53,.15,.6,.4,.55,0xa47c4f);}obstacles.push(rect(s.x,s.z,3.25,1.7));}
  sign(s.name,s.x,s.z);
 }
 for(const [x,z] of [[-10,-9],[10,-9],[-10,9],[10,9],[-10,0],[10,0]]){box(scene,x,1,z,.35,2,.35,0x795d40);mesh(scene,new T.IcosahedronGeometry(1.5,1),0x54834d,x,2.5,z);obstacles.push(rect(x,z,.5,.5));}
 const avatar=new T.Group();scene.add(avatar);avatar.position.set(0,0,6);box(avatar,0,.8,0,.55,.65,.36,0x3e7165);mesh(avatar,new T.SphereGeometry(.24,12,10),0xd7a87b,0,1.31,0);mesh(avatar,new T.CylinderGeometry(.37,.37,.07,16),0xd4b276,0,1.48,0);const legs=[box(avatar,-.15,.28,0,.2,.55,.22,0x535344),box(avatar,.15,.28,0,.2,.55,.22,0x535344)];
 const visitors=new Map();
 function updateVisitors(list){
  const ids=new Set(list.map(v=>v.id));
  for(const [id,v] of visitors)if(!ids.has(id)){scene.remove(v.node);v.node.traverse(o=>{if(o.geometry)o.geometry.dispose();});visitors.delete(id);}
  for(const v of list){
   let remote=visitors.get(v.id);
   if(!remote){const node=new T.Group();box(node,0,.7,0,.52,.68,.36,0x798eae);mesh(node,new T.SphereGeometry(.23,10,8),0xd7a87b,0,1.23,0);mesh(node,new T.CylinderGeometry(.34,.34,.08,12),0x687b83,0,1.4,0);box(node,-.14,.24,0,.18,.48,.2,0x535344);box(node,.14,.24,0,.18,.48,.2,0x535344);node.position.set(v.x,0,v.z);scene.add(node);remote={node,x:v.x,z:v.z};visitors.set(v.id,remote);}
   remote.x=v.x;remote.z=v.z;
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
  const n=moveWithCollision(avatar.position.x,avatar.position.z,dx/len*dt*4,dz/len*dt*4,obstacles,.38);
  avatar.position.x=Math.max(-11,Math.min(11,n.x));avatar.position.z=Math.max(-11,Math.min(11,n.z));
  if(dx||dz){avatar.rotation.y=Math.atan2(dx,dz);stride+=dt*13;}
  legs.forEach((l,i)=>l.rotation.x=dx||dz?Math.sin(stride+i*Math.PI)*.45:0);
  void presence.tick(avatar.position.x,avatar.position.z,now);
  for(const v of visitors.values()){const k=Math.min(1,dt*3);v.node.position.x+=(v.x-v.node.position.x)*k;v.node.position.z+=(v.z-v.node.position.z)*k;}
  const next=nearestStation(avatar.position.x,avatar.position.z);
  if(next&&near!==next.id&&el("station-panel").hidden)choose(next);near=next?.id??null;
  const portrait=camera.aspect<.8;camera.position.set(avatar.position.x,avatar.position.y+(portrait?12:14),avatar.position.z+(portrait?14:17));camera.lookAt(avatar.position.x,0,avatar.position.z-1.2);renderer.render(scene,camera);
 }
 requestAnimationFrame(frame);
}
startScene().catch(e=>{console.error(e);el("scene-error").hidden=false;setPanel(true);});
