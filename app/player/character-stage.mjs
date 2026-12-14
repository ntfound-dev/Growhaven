// Real game avatar rig in a lightweight, independent character stage.
import * as T from "three";
import {buildFarmAvatarRig} from "./farm-avatar-rig.mjs";
import {avatarStyle} from "./player-avatar.mjs";
import {createSceneMeshes} from "../world/scene-meshes.mjs";
import {createCharacterPortrait} from "./character-portrait.mjs";
export function mountAvatarStage(root,{gender="male",reduced=false,onAvailability=()=>{}}={}){
 let renderer;try{renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:"low-power"});}catch{return null;}
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.24;root.append(renderer.domElement);
 const canvas=renderer.domElement;canvas.classList.add("character-stage-canvas");const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.1,30),player=new T.Group(),{mat,box,mesh,ball}=createSceneMeshes(T);scene.add(player);
 const rig=buildFarmAvatarRig({T,player,avatar:avatarStyle(gender),box,mesh,ball,mat}),portraitRenderer=createCharacterPortrait(T,renderer);mesh(scene,new T.CylinderGeometry(.76,.86,.16,40),0x67564c,0,-.08,0);mesh(scene,new T.CylinderGeometry(.75,.75,.025,40),0xb99c70,0,.012,0);
 scene.add(new T.HemisphereLight(0xffe7d3,0x65758d,2));const key=new T.DirectionalLight(0xffe6c6,2.6),fill=new T.DirectionalLight(0xb4c9ef,1.3);key.position.set(-3,4,5);fill.position.set(4,2,-3);scene.add(key,fill);
 let angle=0,target=0,distance=4.8,targetDistance=4.8,frame=0,last=0,time=0,visible=true,still=reduced,disposed=false,lost=false,drag=null;canvas.dataset.avatarFacing="front";
 canvas.dataset.avatar=gender;root.dataset.scene="ready";
 function draw(dt=0){if(disposed||lost)return;time+=dt;const k=still?1:1-Math.exp(-dt*13);angle+=(target-angle)*k;distance+=(targetDistance-distance)*k;player.rotation.set(0,angle,0);rig.body.position.y=still?0:Math.sin(time*1.5)*.012;for(const [i,arm] of rig.arms.entries())arm.rotation.z=(i===0?1:-1)*(.10+(still?0:Math.sin(time*1.5)*.025));rig.expression(time,still);camera.position.set(0,1.24,distance);camera.lookAt(0,.96,0);renderer.render(scene,camera);}
 function resize(){if(disposed||lost)return;const w=Math.max(1,root.clientWidth),h=Math.max(1,root.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();if(visible&&!document.hidden)draw();}
 function stop(){if(frame)cancelAnimationFrame(frame);frame=0;last=0;}
 function loop(now){frame=0;if(disposed||lost||!visible||document.hidden||still)return;if(!last||now-last>=1000/30){const dt=last?Math.min(.1,(now-last)/1000):0;last=now;draw(dt);}frame=requestAnimationFrame(loop);}
 function update(){stop();if(disposed||lost||!visible||document.hidden)return;draw();if(!still)frame=requestAnimationFrame(loop);}
 function rotate(delta){target+=delta;canvas.dataset.avatarFacing=Math.abs(target)<.001?"front":"rotated";if(still&&visible)draw();}
 function zoom(delta){targetDistance=Math.max(3.1,Math.min(6,targetDistance-delta*.5));if(still&&visible)draw();}
 canvas.addEventListener("pointerdown",event=>{drag={id:event.pointerId,x:event.clientX};canvas.setPointerCapture(event.pointerId);});
 canvas.addEventListener("pointermove",event=>{if(drag?.id!==event.pointerId)return;rotate((event.clientX-drag.x)*.012);drag.x=event.clientX;});
 for(const type of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(type,()=>{drag=null;});
 function onLost(event){event.preventDefault();if(disposed)return;lost=true;drag=null;stop();root.dataset.scene="fallback";onAvailability(false);}
 function onRestored(){if(disposed)return;lost=false;root.dataset.scene="ready";resize();update();onAvailability(true);}
 canvas.addEventListener("webglcontextlost",onLost);canvas.addEventListener("webglcontextrestored",onRestored);
 const observer=new ResizeObserver(resize);observer.observe(root);document.addEventListener("visibilitychange",update);resize();update();
 return {renderPortrait(canvas,next){return portraitRenderer(canvas,next);},setGender(next){if(!["male","female"].includes(next)||canvas.dataset.avatar===next)return;rig.appearance(avatarStyle(next));canvas.dataset.avatar=next;if(visible)draw();},rotate,zoom,setVisible(next){if(visible!==next){visible=next;update();}},setReduced(next){still=next;update();},dispose(){if(disposed)return;disposed=true;stop();observer.disconnect();document.removeEventListener("visibilitychange",update);const g=new Set(),m=new Set();scene.traverse(o=>{if(o.geometry)g.add(o.geometry);if(o.material)m.add(o.material);});g.forEach(x=>x.dispose());m.forEach(x=>x.dispose());canvas.removeEventListener("webglcontextlost",onLost);canvas.removeEventListener("webglcontextrestored",onRestored);renderer.dispose();renderer.forceContextLoss();canvas.remove();root.dataset.scene="fallback";}};
}
