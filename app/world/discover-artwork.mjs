// Render three small, unified game-art scenes using the existing menu WebGL context.
// No screenshots of another UI, overlays of NFT cards, network or game-state requests.
import {createSceneMeshes} from "./scene-meshes.mjs";
import {buildFarmCottage} from "./farm-cottage.mjs";
import {createFarmFoodModels} from "./farm-food-models.mjs";
import {treeKind,buildTreeTrunk,buildCanopy} from "./vegetation.mjs";
const WIDTH=640,HEIGHT=300;
function disposeScene(scene){
 const geometry=new Set(),material=new Set(),texture=new Set();
 scene.traverse(o=>{if(o.geometry)geometry.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])material.add(m);});
 geometry.forEach(g=>g.dispose());material.forEach(m=>{for(const v of Object.values(m))if(v?.isTexture)texture.add(v);m.dispose();});texture.forEach(t=>t.dispose());
}
function studio(T,color,ground){
 const scene=new T.Scene(),helpers=createSceneMeshes(T),{box}=helpers;
 scene.background=new T.Color(color);scene.fog=new T.Fog(color,27,52);
 const key=new T.DirectionalLight(0xffdcad,2.8),fill=new T.DirectionalLight(0xb7d7f6,1.2);key.position.set(-5,8,6);fill.position.set(5,4,-4);
 scene.add(key,fill,new T.HemisphereLight(0xffeed4,0x75634e,1.8));
 box(scene,0,-.13,0,80,.2,80,ground);
 const group=(x,z)=>{const g=new T.Group();g.position.set(x,0,z);scene.add(g);return g;};
 return {scene,group,...helpers};
}
function farm(T){
 const env=studio(T,0x98b9c9,0x829e54),{scene,group,box,mesh,ball}=env;
 const food=createFarmFoodModels({T,box,mesh,ball});
 buildFarmCottage({T,scene,group,box,ball,mesh,...food,v012Mode:true},2.8,-3.8,"Home",false);
 const plot=group(4.7,2.6);
 box(plot,0,.09,0,4.7,.18,3.6,0x855034);
 for(const x of [-2.4,2.4])box(plot,x,.20,0,.18,.32,3.8,0xc6965f);
 for(const z of [-1.9,1.9])box(plot,0,.20,z,4.9,.32,.18,0xc6965f);
 for(let i=0;i<4;i++){
  const z=-1.25+i*.8;box(plot,0,.2,z,4.3,.2,.45,0x9f6b44);
  for(let j=0;j<6;j++){const x=-1.7+j*.68;const stem=mesh(plot,new T.CylinderGeometry(.025,.045,.5,5),0x768c3b,x,.46,z);stem.rotation.z=.10;
   for(const side of [-1,1]){const leaf=ball(plot,x+side*.12,.45,z,.15,0x64904a);leaf.scale.set(1.15,.48,.62);leaf.rotation.z=side*.4;}
   const head=mesh(plot,new T.ConeGeometry(.09,.27,5),0xe4b95c,x,.79,z);head.rotation.z=-.08;
  }
 }
 for(const x of [-.3,1.1,6.9])for(const z of [1.0,4.5])box(scene,x,.48,z,.15,.96,.16,0x80583b);
 for(const z of [1.0,4.5])for(const y of [.32,.72])box(scene,3.3,y,z,7.3,.12,.14,0xb28c58);
 for(const [i,[x,z]] of [[-3,-5],[8,-5],[8,5],[-4,6]].entries()){
  const g=group(x,z),crown=new T.Group(),kind=treeKind(i);g.scale.setScalar(1.6);buildTreeTrunk(T,g,mesh,kind,i);g.add(crown);crown.position.y=kind.height*.78;buildCanopy(T,crown,mesh,kind,{mobile:true,variant:i});
 }
 return scene;
}
function treasure(T){
 const {scene,group,box,mesh}=studio(T,0x6b5042,0x694b38);
 const chest=group(4.1,0);chest.rotation.y=-.16;
 box(chest,0,.15,0,3.6,.3,2.5,0x61432e);box(chest,0,1.0,0,3.5,1.65,2.35,0x9f623a);
 for(const y of [.5,1,1.5])box(chest,0,y,1.19,3.45,.055,.055,0x68442c);
 for(const x of [-1.3,1.3]){box(chest,x,1.0,1.23,.24,1.65,.10,0xe5b45c);box(chest,x,.25,0,.25,.12,2.45,0xe5b45c);}
 const lid=new T.Group();chest.add(lid);lid.position.set(0,1.83,-1.08);lid.rotation.x=-.86;
 box(lid,0,0,1.08,3.6,.3,2.35,0xb47a47);
 for(const x of [-1.3,1.3])box(lid,x,.19,1.08,.24,.08,2.35,0xe5b45c);
 box(chest,0,1.38,1.29,.48,.49,.13,0xedc477);box(chest,0,1.38,1.37,.08,.17,.04,0x5b3925);
 const gold=new T.MeshStandardMaterial({color:0xe9b650,metalness:.4,roughness:.3});
 const coinGeometry=new T.CylinderGeometry(.38,.38,.10,32);
 for(let i=0;i<24;i++){const coin=new T.Mesh(coinGeometry,gold);coin.position.set(2.65+(i%5)*.65,.23+Math.floor(i/5)*.115,(i%3)*.34-.55);coin.rotation.set(i%4===0?.35:0,0,i%5===0?.22:0);scene.add(coin);}
 for(let i=0;i<9;i++){const coin=new T.Mesh(coinGeometry,gold);coin.position.set(5.5+(i%3)*.45,.08+Math.floor(i/3)*.11,2.0+(i%2)*.48);scene.add(coin);}
 const emblem=new T.Group();scene.add(emblem);emblem.position.set(5.8,1.15,1.6);emblem.rotation.set(.08,-.28,0);
 const disk=new T.Mesh(new T.CylinderGeometry(.9,.9,.17,48),gold);disk.rotation.x=Math.PI/2;emblem.add(disk);
 const rim=mesh(emblem,new T.TorusGeometry(.76,.045,8,48),0xffd78c,0,0,.10);
 box(emblem,0,-.08,.14,.10,.78,.035,0x87552e);
 for(const side of [-1,1]){const leaf=mesh(emblem,new T.SphereGeometry(.21,16,12),0x87552e,side*.22,.13,.14);leaf.scale.set(1.35,.62,.15);leaf.rotation.z=side*.55;}
 return scene;
}
export function captureDiscoverArtwork({T,renderer,village,doc}){
 const size=renderer.getSize(new T.Vector2()),ratio=renderer.getPixelRatio();
 const camera=new T.PerspectiveCamera(38,WIDTH/HEIGHT,.1,160);
 function capture(kind,world,eye,look){
  const img=doc.querySelector('[data-discover-art="'+kind+'"]');if(!img)return;
  camera.position.set(...eye);camera.lookAt(...look);renderer.render(world,camera);
  const url=renderer.domElement.toDataURL("image/webp",.86);
  if(url.startsWith("data:image/")){img.src=url;img.dataset.rendered="true";}
 }
 try{
  renderer.setPixelRatio(1);renderer.setSize(WIDTH,HEIGHT,false);
  for(const [kind,make,eye,look] of [["presale",treasure,[4.2,5.6,11.5],[1.5,1.0,0]],["starter",farm,[6.4,9.2,15.5],[0.7,1.1,0]]]){
   let world;try{world=make(T);capture(kind,world,eye,look);}catch{/* Existing valley artwork is the safe fallback. */}finally{if(world)disposeScene(world);}
  }
  try{capture("news",village,[13,17,23],[-4,2,-7]);}catch{/* Keep the existing valley fallback. */}
 }finally{renderer.setPixelRatio(ratio);renderer.setSize(size.x,size.y,false);}
}
