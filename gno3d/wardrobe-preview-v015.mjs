import * as T from "three";
import {attachCosmeticRig} from "./assets/cosmetic-rig-v015.mjs";
import {avatarStyle} from "./assets/player-avatar.mjs";
// Candidate wardrobe preview uses the same body dimensions as the game.
// No game state, movement, wallet or auto-sign changes.
export function createWardrobePreview(container,gender="male"){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.1,30);
 camera.position.set(3.1,2.1,4.7);camera.lookAt(0,.98,0);
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
 renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio||1,2));
 container.replaceChildren(renderer.domElement);
 const body=new T.Group();scene.add(body);
 const mesh=(g,geo,color,x,y,z)=>{const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.85}));m.position.set(x,y,z);g.add(m);return m;};
 const box=(g,x,y,z,w,h,d,c)=>mesh(g,new T.BoxGeometry(w,h,d),c,x,y,z);
 const ball=(g,x,y,z,r,c)=>mesh(g,new T.IcosahedronGeometry(r,1),c,x,y,z);
 const cyl=(g,x,y,z,a,b,h,c)=>mesh(g,new T.CylinderGeometry(a,b,h,16),c,x,y,z);
 const a=avatarStyle(gender),parts={top:[],head:[],bottom:[],feet:[]};
 parts.top.push(box(body,0,.88,0,.55,.7,.36,a.shirt),box(body,0,.73,.195,.43,.41,.04,a.apron));
 ball(body,0,1.43,0,.3,0xe0a879);
 parts.head.push(cyl(body,0,1.58,0,.48,.48,.08,0xdbb46a),cyl(body,0,1.72,0,.27,.34,.24,0xd4a352));
 cyl(body,0,1.635,0,.335,.35,.06,0x8c6643);
 for(const side of [-1,1]){
  const ear=ball(body,side*.285,1.42,0,.075,0xd99e72);ear.scale.set(.58,1.02,.72);
  box(body,side*.12,1.46,.267,.045,.065,.035,0x47392d);
  parts.bottom.push(box(body,side*.15,.41,0,.22,.46,.24,0x344a51));
  parts.feet.push(box(body,side*.15,.12,.07,.25,.14,.36,0x604936));
  parts.top.push(box(body,side*.39,.94,0,.22,.28,.25,a.shirt));
  box(body,side*.39,.74,0,.18,.25,.19,0xe2a778);
 }
 ball(body,0,1.40,.29,.052,0xd49a70);box(body,0,1.33,.266,.09,.023,.024,0x8d634f);
 scene.add(new T.HemisphereLight(0xfff6df,0x6a5944,2));
 const light=new T.DirectionalLight(0xffedd2,2.5);light.position.set(3,5,4);scene.add(light);
 const outfit=attachCosmeticRig(T,{body,parts,box,mesh});
 const draw=()=>{const w=Math.max(1,container.clientWidth),h=Math.max(180,container.clientHeight);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);renderer.render(scene,camera);};
 const observer=new ResizeObserver(draw);observer.observe(container);
 let start=null;
 renderer.domElement.style.touchAction="pan-y";
 renderer.domElement.addEventListener("pointerdown",e=>{start=e.clientX;renderer.domElement.setPointerCapture(e.pointerId);});
 renderer.domElement.addEventListener("pointermove",e=>{if(start===null)return;body.rotation.y+=(e.clientX-start)*.012;start=e.clientX;draw();});
 for(const event of ["pointerup","pointercancel","lostpointercapture"])renderer.domElement.addEventListener(event,()=>start=null);
 draw();
 return {apply(portfolio){outfit.apply(portfolio);draw();},destroy(){observer.disconnect();outfit.destroy();scene.traverse(o=>{if(o.isMesh){o.geometry?.dispose();o.material?.dispose();}});renderer.dispose();renderer.domElement.remove();}};
}
