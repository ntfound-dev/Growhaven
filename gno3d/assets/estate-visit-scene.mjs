import {WORLD_V015_REALM} from "../chain/onboarding-v015.mjs";
import {validAddress} from "../chain/gno-rpc.mjs";
import {CROPS} from "../crops.mjs";
import {worldInput,stick} from "../controls.mjs";

const fields={Farmer:"plots",Rancher:"animals",Chef:"jobs",Craftsman:"jobs"};
export function validVisitScene(view,account,owner){
 return !!(view&&validAddress(account)&&validAddress(owner)&&account!==owner&&view.realm===WORLD_V015_REALM&&view.visitor===account&&view.owner===owner&&view.access==="visitor"&&view.canProduce===false&&Object.hasOwn(fields,view.role)&&Number.isSafeInteger(view.height)&&view.height>0&&Array.isArray(view.visual?.[fields[view.role]]));
}
// Stable grid of public snapshot markers; no production or wallet actions.
export function visitCells(view){
 const entries=view.visual[fields[view.role]];
 return entries.map((entry,i)=>({entry,x:(i%5-2)*2.8,z:Math.floor(i/5)*2.8-5}));
}
export function visitMove(position,input,dt,edge){
 const {x,z}=worldInput(input.x,input.y,0),step=Math.min(.05,Math.max(0,dt))*4;
 return {x:Math.max(-edge,Math.min(edge,position.x+x*step)),z:Math.max(-edge,Math.min(edge,position.z+z*step))};
}
export async function mountVisitScene(dialog,view,{isCurrent,onInvalid}){
 const T=await import("three");
 if(!isCurrent())return null;
 const host=dialog.querySelector(".visit-canvas"),pad=dialog.querySelector(".visit-pad");
 const renderer=new T.WebGLRenderer({antialias:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.25));
 const scene=new T.Scene();scene.background=new T.Color(0xdce7ca);
 const camera=new T.PerspectiveCamera(46,1,.1,100);
 scene.add(new T.HemisphereLight(0xfff1d8,0x657b55,2.2));
 const light=new T.DirectionalLight(0xffefd4,2);light.position.set(8,16,12);scene.add(light);
 const cells=visitCells(view),edge=Math.max(12,Math.ceil(cells.length/5)*2.8+5);
 function mesh(geo,color,x,y,z,parent=scene){
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({color}));m.position.set(x,y,z);parent.add(m);return m;
 }
 const box=(w,h,d,c,x,y,z,parent)=>mesh(new T.BoxGeometry(w,h,d),c,x,y,z,parent);
 const ball=(r,c,x,y,z,parent)=>mesh(new T.SphereGeometry(r,10,8),c,x,y,z,parent);
 box(edge*2+1,.2,edge*2+1,0x8da96c,0,-.12,0);
 box(2.2,.03,edge*2,0xd4bc8d,0,.01,0);
 // A neutral schematic of the confirmed property snapshot, not the host's live avatar.
 const jobRole=view.role==="Chef"||view.role==="Craftsman";
 for(const {entry,x,z} of cells){
  if(view.role==="Farmer"){
   box(2.25,.18,2.25,entry.watered?0x765133:0x9d7046,x,.09,z);
   if(entry.item){const color=CROPS[String(entry.item).toLowerCase()]?.color??0x79a75d;
    for(const dx of [-.62,0,.62])for(const dz of [-.62,.62]){
     box(.08,.45,.08,0x54813e,x+dx,.38,z+dz);
     ball(.20,color,x+dx,.64,z+dz);
    }
   }
  }else if(view.role==="Rancher"){
   box(2.3,.12,2.3,0xaac17e,x,.06,z);
   const kind=String(entry.kind??"").toLowerCase(),hen=/hen|chicken/.test(kind),bee=/bee|hive|colony/.test(kind);
   if(bee){for(let i=0;i<3;i++)box(.84,.24,.65,0xd2a651,x,.2+i*.24,z);}
   else if(hen){ball(.31,0xf4e8c9,x,.34,z);ball(.17,0xeed8a0,x,.64,z-.17);ball(.08,0xb64a3e,x,.79,z-.17);}
   else{box(1.05,.58,.61,0xe9dcc3,x,.58,z);box(.4,.43,.44,0xb58b64,x+.66,.72,z);for(const dx of [-.35,.35])for(const dz of [-.21,.21])box(.13,.37,.13,0x795740,x+dx,.2,z+dz);}
  }else if(jobRole){
   box(2,.15,1.6,0xdec39c,x,.07,z);box(1.55,.15,.75,0x88613f,x,.88,z);
   for(const dx of [-.6,.6])box(.15,.8,.56,0x765237,x+dx,.42,z);
   if(view.role==="Chef"){mesh(new T.CylinderGeometry(.35,.25,.26,12),0x737b75,x,1.08,z);ball(.15,0xd8aa63,x,1.23,z);}
   else{box(.65,.24,.35,0x65727a,x,1.08,z);box(.14,.16,.65,0xa47645,x+.45,1.05,z);}
  }
 }
 const player=new T.Group();scene.add(player);
 box(.46,.63,.32,0x497f78,0,.77,0,player);ball(.27,0xe1b28a,0,1.34,0,player);
 const legs=[-.14,.14].map(x=>box(.19,.44,.23,0x6c513a,x,.24,0,player));
 player.position.set(0,0,Math.min(edge-1,Math.max(7,Math.ceil(cells.length/5)*2.8)));
 const keys=new Set();let analog={x:0,y:0},pointer=null,frame=0,last=performance.now(),disposed=false;
 const keyMap={ArrowUp:"up",w:"up",ArrowDown:"down",s:"down",ArrowLeft:"left",a:"left",ArrowRight:"right",d:"right"};
 const key=(e,down)=>{const k=keyMap[e.key];if(!k)return;e.preventDefault();e.stopPropagation();down?keys.add(k):keys.delete(k);};
 const down=e=>key(e,true),up=e=>key(e,false),clear=()=>{keys.clear();analog={x:0,y:0};pointer=null;};
 const pointerMove=e=>{if(e.pointerId!==pointer)return;const r=pad.getBoundingClientRect();analog=stick(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2,r.width/2);};
 const pointerDown=e=>{if(pointer!==null)return;e.preventDefault();pointer=e.pointerId;pad.setPointerCapture(pointer);pointerMove(e);};
 const pointerUp=e=>{if(e.pointerId===pointer)clear();};
 function resize(){const r=host.getBoundingClientRect();if(r.width<1||r.height<1)return;renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix();}
 function loop(now){
  if(disposed)return;
  if(!isCurrent()){onInvalid();return;}
  const dt=(now-last)/1000;last=now;
  const input={x:Number(keys.has("right"))-Number(keys.has("left"))+analog.x,y:Number(keys.has("down"))-Number(keys.has("up"))+analog.y};
  const next=visitMove(player.position,input,dt,edge-.5),moving=Math.hypot(input.x,input.y)>.01;
  player.position.x=next.x;player.position.z=next.z;
  if(moving)player.rotation.y=Math.atan2(input.x,input.y);
  legs.forEach((leg,i)=>leg.rotation.x=moving?Math.sin(now/95+i*Math.PI)*.55:0);
  camera.position.set(next.x,8,next.z+10);camera.lookAt(next.x,0,next.z);
  renderer.render(scene,camera);frame=requestAnimationFrame(loop);
 }
 host.append(renderer.domElement);renderer.domElement.setAttribute("aria-label","Read-only estate snapshot in 3D");
 dialog.addEventListener("keydown",down);dialog.addEventListener("keyup",up);
 window.addEventListener("blur",clear);document.addEventListener("visibilitychange",clear);
 pad.addEventListener("pointerdown",pointerDown);pad.addEventListener("pointermove",pointerMove);pad.addEventListener("pointerup",pointerUp);pad.addEventListener("pointercancel",pointerUp);pad.addEventListener("lostpointercapture",pointerUp);
 const observer=new ResizeObserver(resize);observer.observe(host);resize();frame=requestAnimationFrame(loop);
 return {destroy(){if(disposed)return;disposed=true;cancelAnimationFrame(frame);observer.disconnect();dialog.removeEventListener("keydown",down);dialog.removeEventListener("keyup",up);window.removeEventListener("blur",clear);document.removeEventListener("visibilitychange",clear);pad.removeEventListener("pointerdown",pointerDown);pad.removeEventListener("pointermove",pointerMove);pad.removeEventListener("pointerup",pointerUp);pad.removeEventListener("pointercancel",pointerUp);pad.removeEventListener("lostpointercapture",pointerUp);scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});renderer.dispose();renderer.domElement.remove();}};
}
