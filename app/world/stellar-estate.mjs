import * as T from 'three';
import {createSceneMeshes,createGableRoof} from './scene-meshes.mjs';
import {buildFarmAvatarRig} from '../player/farm-avatar-rig.mjs';
import {avatarStyle} from '../player/player-avatar.mjs';
import {stick} from '../ui/controls.mjs';
import {groupsFor} from '../chain/stellar-actions.mjs';
// Small real-time Stellar estate. It shares Growhaven's avatar and mesh builders,
// but never initializes Gno's game loop, presence or wallet.
export function mountStellarEstate(root,{role,gender,onFacility}){
 const renderer=new T.WebGLRenderer({antialias:false,powerPreference:'low-power'});renderer.setPixelRatio(1);renderer.outputColorSpace=T.SRGBColorSpace;
 const scene=new T.Scene();scene.background=new T.Color(0x9ab5c8);scene.add(new T.HemisphereLight(0xffe7c0,0x68765d,2.5));const sun=new T.DirectionalLight(0xffe3bd,2);sun.position.set(8,15,5);scene.add(sun);
 const camera=new T.PerspectiveCamera(45,1,.1,100),{box,ball,mesh,mat}=createSceneMeshes(T),roof=createGableRoof(T,mesh);
 box(scene,0,-.2,0,48,.4,48,0x91a968);box(scene,0,.015,0,4,.04,40,0xc9ae82);
 const stations=groupsFor(role).map((g,i)=>({...g,x:i%2===0?-7:7,z:Math.floor(i/2)*5-10}));
 for(const s of stations){
  const building=new T.Group();building.position.set(s.x,0,s.z);scene.add(building);
  box(scene,s.x/2,.015,s.z,Math.abs(s.x),.05,2,0xc9ae82);
  box(building,0,.9,0,4,1.8,3.2,s.id==='field'?0xb59c66:0xe2c59c);roof(building,4.4,3.6,1.8,s.id==='home'?0x9b563b:0x8c6548);box(building,0,.62,1.62,.8,1.24,.1,0x72503a);
  const label=document.createElement('canvas');label.width=512;label.height=128;const ctx=label.getContext('2d');ctx.fillStyle='#29252c';ctx.fillRect(0,0,512,128);ctx.font='bold 44px sans-serif';ctx.textAlign='center';ctx.fillStyle='#f1e3cd';ctx.fillText(s.label,256,77,490);
  const sprite=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(label)}));sprite.position.set(s.x,3.1,s.z);sprite.scale.set(4,1,1);scene.add(sprite);
 }
 const avatar=new T.Group();scene.add(avatar);avatar.position.set(0,0,0);const rig=buildFarmAvatarRig({T,player:avatar,avatar:avatarStyle(gender),box,ball,mesh,mat});
 root.prepend(renderer.domElement);
 const joystick=root.querySelector('[data-stick]'),knob=joystick.querySelector('span'),interact=root.querySelector('[data-interact]'),hint=root.querySelector('[data-near]');
 let x=0,y=0,pointer=null,frame=0,last=performance.now(),near=null,closed=false;const keys=new Set();
 const setStick=event=>{const r=joystick.getBoundingClientRect(),v=stick(event.clientX-r.left-r.width/2,event.clientY-r.top-r.height/2,r.width/2);x=v.x;y=v.y;knob.style.transform='translate('+x*22+'px,'+y*22+'px)';};
 const reset=()=>{pointer=null;x=y=0;knob.style.transform='';};
 joystick.onpointerdown=e=>{if(pointer!==null)return;pointer=e.pointerId;joystick.setPointerCapture(pointer);setStick(e);};joystick.onpointermove=e=>{if(e.pointerId===pointer)setStick(e);};joystick.onpointerup=joystick.onpointercancel=joystick.onlostpointercapture=reset;
 const keyDown=e=>{if(/^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(e.target.tagName))return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d'].includes(e.key)){keys.add(e.key);e.preventDefault();}};
 const keyUp=e=>keys.delete(e.key);const blur=()=>{keys.clear();reset();};window.addEventListener('keydown',keyDown);window.addEventListener('keyup',keyUp);window.addEventListener('blur',blur);
 interact.onclick=()=>{if(near)onFacility(near.id);};
 function resize(){const w=root.clientWidth,h=420;if(!w)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
 const ro=new ResizeObserver(resize);ro.observe(root);resize();
 function tick(now){if(closed)return;frame=requestAnimationFrame(tick);const dt=Math.min(.05,(now-last)/1000);last=now;if(root.hidden)return;
  let dx=x+Number(keys.has('d')||keys.has('ArrowRight'))-Number(keys.has('a')||keys.has('ArrowLeft')),dz=y+Number(keys.has('s')||keys.has('ArrowDown'))-Number(keys.has('w')||keys.has('ArrowUp')),length=Math.hypot(dx,dz);if(length>1){dx/=length;dz/=length;}
  const nx=T.MathUtils.clamp(avatar.position.x+dx*5*dt,-18,18),nz=T.MathUtils.clamp(avatar.position.z+dz*5*dt,-20,20);
  if(!stations.some(s=>Math.abs(nx-s.x)<2.35&&Math.abs(nz-s.z)<1.95)){avatar.position.x=nx;avatar.position.z=nz;}
  if(length>.05)avatar.rotation.y=Math.atan2(dx,dz);
  const step=Math.sin(now/100)*Math.min(length,1)*.55;rig.legs[0].rotation.x=step;rig.legs[1].rotation.x=-step;rig.arms[0].rotation.x=-step;rig.arms[1].rotation.x=step;rig.expression(now/1000);
  near=stations.find(s=>Math.hypot(avatar.position.x-s.x,avatar.position.z-(s.z+2.3))<2.4)??null;hint.textContent=near?near.label:'Walk to a facility';interact.disabled=!near;
  camera.position.set(avatar.position.x+8,11,avatar.position.z+13);camera.lookAt(avatar.position.x,0,avatar.position.z);renderer.render(scene,camera);
 }
 frame=requestAnimationFrame(tick);
 return {dispose(){closed=true;cancelAnimationFrame(frame);ro.disconnect();window.removeEventListener('keydown',keyDown);window.removeEventListener('keyup',keyUp);window.removeEventListener('blur',blur);const geometries=new Set(),materials=new Set();scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)materials.add(o.material);});for(const g of geometries)g.dispose();for(const m of materials){m.map?.dispose();m.dispose();}renderer.dispose();renderer.domElement.remove();}};
}
