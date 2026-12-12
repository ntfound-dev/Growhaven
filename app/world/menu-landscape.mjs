// Decorative menu scene. No gameplay loop, wallet, contract, input or presence.
import * as T from "three";
import {createSceneMeshes,createGableRoof} from "./scene-meshes.mjs";
import {treeKind,buildTreeTrunk,buildCanopy} from "./vegetation.mjs";
import {makeAtmosphere} from "./sky-panorama.mjs";
export function mountMenuLandscape(root,{reduced=false}={}){
 let renderer;try{renderer=new T.WebGLRenderer({antialias:true,powerPreference:"low-power"});}catch{root.dataset.scene="fallback";return null;}
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.25));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
 root.append(renderer.domElement);
 const scene=new T.Scene();scene.background=new T.Color(0x65758d);scene.fog=new T.FogExp2(0x9b9ba0,.012);
 const camera=new T.PerspectiveCamera(47,1,.1,150),sun=new T.DirectionalLight(0xffd7a3,2.3),hemisphere=new T.HemisphereLight(0xffe3bf,0x7b8073,1.4);
 scene.add(sun,hemisphere);const {box,mesh,mat}=createSceneMeshes(T),roof=createGableRoof(T,mesh);
 const ground=new T.Mesh(new T.PlaneGeometry(90,90),mat(0x81934e));ground.rotation.x=-Math.PI/2;scene.add(ground);
 // Wide paths and fenced plots are decorative; do not reuse production land state.
 const path=box(scene,0,.025,4,3.2,.04,46,0xc7ab83);path.rotation.y=-.23;
 box(scene,4,.028,-8,25,.045,2.4,0xc7ab83);
 function cottage(x,z,angle,scale,color){
  const g=new T.Group();scene.add(g);g.position.set(x,0,z);g.rotation.y=angle;g.scale.setScalar(scale);
  box(g,0,.25,0,5.4,.5,4.5,0x9c805e);box(g,0,1.65,0,5,2.4,4.2,0xe5cf9b);
  roof(g,5.8,5.0,2.85,color);box(g,1.3,3.5,-.7,.48,1.4,.5,0x91684c);
  for(const edge of [-2.45,2.45])box(g,edge,1.65,2.13,.15,2.4,.12,0x77543c);
  box(g,0,1.13,2.17,1.1,1.75,.15,0x825637);box(g,0,.25,2.65,1.5,.28,.85,0xb5a18a);
  const glow=new T.MeshStandardMaterial({color:0xf6d29a,emissive:0xc58135,emissiveIntensity:.35,roughness:.7});
  for(const xx of [-1.65,1.65]){box(g,xx,1.75,2.17,1.02,1.02,.16,0x73513c);const window=box(g,xx,1.75,2.28,.78,.78,.06,0xf6d29a);window.material=glow;box(g,xx,1.75,2.33,.055,.82,.055,0x73513c);box(g,xx,1.75,2.33,.82,.055,.055,0x73513c);}
 }
 cottage(7,-2,.16,1.32,0xad6244);cottage(15,-12,-.2,.94,0x95624c);cottage(-7,-13,.3,1.05,0xad6244);cottage(21,-20,-.3,.86,0x9f7353);
 const crowns=[];
 for(const [i,[x,z,s]] of [[-12,3,1.8],[15,4,1.6],[11,-7,1.2],[20,-4,1.7],[-17,-9,1.4],[-12,-20,1.7],[3,-18,1.5],[23,-17,1.3],[-20,-25,1.6],[29,-25,2]].entries()){
  const g=new T.Group(),crown=new T.Group(),kind=treeKind(i);g.position.set(x,0,z);g.scale.setScalar(s);scene.add(g);buildTreeTrunk(T,g,mesh,kind,i);crown.position.y=kind.height*.78;g.add(crown);buildCanopy(T,crown,mesh,kind,{mobile:true,variant:i});crowns.push(crown);
 }
 // A small crop patch in the foreground, a single batch for each material.
 const soil=box(scene,9,.05,9,9,.1,6,0xa37d57);soil.rotation.y=-.08;
 const crops=new T.InstancedMesh(new T.ConeGeometry(.13,.62,5),mat(0xe6b764),96),obj=new T.Object3D();
 for(let i=0;i<96;i++){obj.position.set(5.2+(i%12)*.68,.4,6.6+Math.floor(i/12)*.68);obj.rotation.y=i*2.39996;obj.updateMatrix();crops.setMatrixAt(i,obj.matrix);}scene.add(crops);
 for(const z of [5.6,12.4]){for(let x=4;x<=14;x+=2)box(scene,x,.55,z,.16,1.1,.16,0x77543c);for(const y of [.36,.76])box(scene,9,y,z,10,.10,.10,0xb38b5c);}
 const atmosphere=makeAtmosphere(T,scene,{mobile:true,reduced:false,sun,hemisphere,role:"village"});
 let visible=true,still=reduced,disposed=false,frame=0,last=0,elapsed=0;
 function draw(dt=0){if(disposed)return;elapsed+=dt;const phase=still?0:elapsed*.075,portrait=root.clientHeight>root.clientWidth;
  camera.position.set((portrait?20:14)+Math.sin(phase)*2.2,portrait?10.8:9.2,(portrait?31:23)+Math.cos(phase)*1.8);camera.lookAt(portrait?6:3,2.3,-4);
  for(const [i,crown] of crowns.entries())crown.rotation.z=still?0:Math.sin(elapsed*.8+i)*.014;
  atmosphere.update(camera,still?0:elapsed,{dt,player:null});renderer.render(scene,camera);root.dataset.scene="ready";
 }
 function resize(){if(disposed)return;const w=Math.max(1,root.clientWidth),h=Math.max(1,root.clientHeight);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);if(visible&&!document.hidden)draw();}
 function stop(){if(frame)cancelAnimationFrame(frame);frame=0;last=0;}
 function loop(now){frame=0;if(disposed||!visible||document.hidden||still)return;if(!last||now-last>=1000/30){const dt=last?Math.min(.1,(now-last)/1000):0;last=now;draw(dt);}frame=requestAnimationFrame(loop);}
 function update(){stop();if(disposed||!visible||document.hidden)return;draw();if(!still)frame=requestAnimationFrame(loop);}
 const observer=new ResizeObserver(resize);observer.observe(root);document.addEventListener("visibilitychange",update);
 renderer.domElement.addEventListener("webglcontextlost",event=>{event.preventDefault();stop();root.dataset.scene="fallback";});renderer.domElement.addEventListener("webglcontextrestored",update);
 resize();update();
 return {setVisible(value){visible=value;update();},setReduced(value){still=value;update();},dispose(){if(disposed)return;disposed=true;stop();observer.disconnect();document.removeEventListener("visibilitychange",update);const geometries=new Set(),materials=new Set();scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());renderer.dispose();renderer.domElement.remove();}};
}
