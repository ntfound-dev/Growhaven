import {POND,REFILL,pondPoint,fishPose} from "./pond.mjs";

export function buildPondScene({T,group,box,ball,mesh,mat,rand}){
 const pond=group(POND.x,POND.z);
 function pondDisk(scale,y,colors,opacity=1){
  const v=[0,y,0],c=[],ix=[],center=new T.Color(colors[0]),edge=new T.Color(colors[1]);
  c.push(center.r,center.g,center.b);
  const count=64;
  for(let j=0;j<count;j++){const q=pondPoint(j*Math.PI*2/count,scale);v.push(q.x,y,q.z);c.push(edge.r,edge.g,edge.b)}
  for(let j=0;j<count;j++)ix.push(0,(j+1)%count+1,j+1);
  const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(v,3));geo.setAttribute("color",new T.Float32BufferAttribute(c,3));geo.setIndex(ix);geo.computeVertexNormals();
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.85,transparent:opacity<1,opacity,depthWrite:opacity===1,side:T.DoubleSide}));m.receiveShadow=true;pond.add(m);return m
 }
 pondDisk(1.18,.035,[0x9a9b59,0x9aaa63]);
 pondDisk(1.105,.048,[0x9c8155,0xc0a276]);
 pondDisk(1.00,.058,[0x215e68,0x80b9a1]);
 const water=pondDisk(1,.145,[0x367f93,0x86c9bb],.42);water.material.roughness=.23;water.renderOrder=2;
 const ripples=[];
 for(let j=0;j<7;j++){
  const r=new T.Mesh(new T.RingGeometry(.22,.248,40,1),new T.MeshBasicMaterial({color:0xd4f8eb,transparent:true,opacity:.25,depthWrite:false,side:T.DoubleSide}));r.rotation.x=-Math.PI/2;r.position.set(Math.cos(j*2.4)*2.2,.157,Math.sin(j*2.4)*1.3);r.renderOrder=3;pond.add(r);ripples.push(r)
 }
 const reeds=[],lilies=[],fish=[];
 for(let i=0;i<29;i++){
  const t=i*2.39996,q=pondPoint(t,1.10+rand()*.055);
  if(Math.abs(q.z)<.95&&q.x>0)continue; // keep the east-bank filling station clear
  const stone=ball(pond,q.x,.105,q.z,.12+rand()*.25,i%3===0?0x908e7c:0xb5ae95);stone.scale.set(1+rand()*.45,.5+rand()*.3,.85);stone.rotation.y=rand()*6.28
 }
 for(const t of [.65,1.25,2.1,2.95,3.9,4.7,5.35]){
  const q=pondPoint(t,1.035),clump=new T.Group();pond.add(clump);clump.position.set(q.x,.07,q.z);
  for(let j=0;j<6;j++){const x=(rand()-.5)*.42,z=(rand()-.5)*.40,h=.49+rand()*.55;const blade=mesh(clump,new T.ConeGeometry(.048,h,4),j%2?0x5e8942:0x87a95b,x,h/2,z);blade.rotation.z=(rand()-.5)*.4;
   if(j%3===0){const stalk=mesh(clump,new T.CylinderGeometry(.017,.024,h,5),0x6c8e48,x,h/2,z);mesh(clump,new T.CapsuleGeometry(.052,.16,2,6),0x8c653e,x,h+.07,z)}
  }reeds.push(clump)
 }
 for(const [x,z,r,rot] of [[-2.1,.7,.39,.8],[-2.55,.25,.30,2],[-1.65,1.24,.34,3],[1.75,-1.08,.35,1.6],[2.25,-.78,.28,0]]){
  const node=new T.Group();pond.add(node);node.position.set(x,.163,z);
  const pad=new T.Mesh(new T.CircleGeometry(r,24,0,Math.PI*1.84),mat(0x558c4d));pad.rotation.x=-Math.PI/2;pad.rotation.z=rot;node.add(pad);
  if(r>.32){for(let k=0;k<6;k++){const a=k*Math.PI/3;const petal=ball(node,Math.cos(a)*.085,.055,Math.sin(a)*.085,.075,0xf1c4c8);petal.scale.set(1,.44,1)}ball(node,0,.082,0,.045,0xe5bf63)}lilies.push(node)
 }
 for(let i=0;i<5;i++){
  const node=new T.Group();pond.add(node);
  const body=ball(node,0,0,0,.18,i%2?0xc87e3d:0xe6c16a);body.scale.set(.64,.22,1.55);body.castShadow=false;
  const tail=new T.Group();node.add(tail);tail.position.z=-.23;
  const fin=mesh(tail,new T.ConeGeometry(.12,.25,3),i%2?0x9c5d36:0xcb9650,0,0,-.08);fin.rotation.x=-Math.PI/2;fin.scale.set(1,1,.22);fin.castShadow=false;
  const eye=ball(node,.075,.018,.20,.025,0x34423f);eye.castShadow=false;const eye2=ball(node,-.075,.018,.20,.025,0x34423f);eye2.castShadow=false;
  fish.push({node,tail,i})
 }
 // Small timber standing platform at the reachable fill spot; it stays entirely on the bank.
 const landing=group(REFILL.x,REFILL.z);
 for(let i=0;i<5;i++)box(landing,0,.055,-.52+i*.26,1.00,.11,.24, i%2?0xb28b59:0xc29b67);
 function updatePond(t){
  for(let i=0;i<ripples.length;i++){const r=ripples[i],f=(t*.26+i/7)%1;r.scale.setScalar(.65+f*3.4);r.material.opacity=.26*Math.sin(f*Math.PI)}
  for(let i=0;i<fish.length;i++){const f=fish[i],q=fishPose(i,t);f.node.position.set(q.x,q.y,q.z);f.node.rotation.y=q.yaw;f.tail.rotation.y=Math.sin(t*9+i)*.45}
  for(let i=0;i<reeds.length;i++)reeds[i].rotation.z=Math.sin(t*1.2+i)*.055;
  for(let i=0;i<lilies.length;i++)lilies[i].position.y=.163+Math.sin(t*1.5+i)*.004
 }
 return {pond,landing,updatePond};
}
