import {RANCH_ANNEXES,ranchAnnexPlan,annexColliders,annexInteraction} from "./ranch-annex-layout.mjs";
// Instanced low-poly fittings: the number of draw calls does not grow per NFT.
export function buildRanchAnnex(T,root){
 const unit=new T.BoxGeometry(1,1,1),round=new T.IcosahedronGeometry(1,1),dummy=new T.Object3D(),materials=new Map();
 const mat=color=>{if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.88}));return materials.get(color);};
 const views=new Map();
 for(const s of RANCH_ANNEXES){
  const group=new T.Group();root.add(group);group.visible=false;const batches=new Map();
  const put=(batch,geo,color,x,y,z,w,h,d)=>{const key=(geo===unit?"box":"round")+color;if(!batch.has(key))batch.set(key,{geo,color,items:[]});dummy.position.set(x,y,z);dummy.rotation.set(0,0,0);dummy.scale.set(w,h,d);dummy.updateMatrix();batch.get(key).items.push(dummy.matrix.clone());};
  const b=(x,y,z,w,h,d,c)=>put(batches,unit,c,x,y,z,w,h,d),wood=0x88623d,rail=0xc5a16b;
  b(s.x,.035,s.z,s.w,.07,s.d,s.kind==="honey"?0xa7b379:0xc2aa7c);
  for(const side of [-1,1]){
   for(const y of [.27,.59]){b(s.x+side*s.w/2,y,s.z,.11,.11,s.d,rail);b(s.x,y,s.z+side*s.d/2,s.w,.11,.11,rail);}
   for(let i=0;i<=Math.ceil(s.d/1.7);i++)b(s.x+side*s.w/2,.43,s.z-s.d/2+s.d*i/Math.ceil(s.d/1.7),.15,.86,.15,wood);
   for(let i=1;i<Math.ceil(s.w/1.7);i++)b(s.x-s.w/2+s.w*i/Math.ceil(s.w/1.7),.43,s.z+side*s.d/2,.15,.86,.15,wood);
  }
  const signX=s.kind==="cow"?s.x-s.w/2:s.x+(s.kind==="hen"?1:-1)*s.w/2,signZ=s.z;
  const canvas=document.createElement("canvas");canvas.width=384;canvas.height=100;const ctx=canvas.getContext("2d");ctx.fillStyle="#795733";ctx.fillRect(0,0,384,100);ctx.strokeStyle="#ead7ae";ctx.lineWidth=5;ctx.strokeRect(5,5,374,90);ctx.fillStyle="#fff0d6";ctx.font="bold 32px Georgia";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(s.label,192,50);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;const sign=new T.Sprite(new T.SpriteMaterial({map}));sign.position.set(signX,1.18,signZ);sign.scale.set(2.3,.6,1);group.add(sign);
  for(const {geo,color,items} of batches.values()){const m=new T.InstancedMesh(geo,mat(color),items.length);items.forEach((a,i)=>m.setMatrixAt(i,a));m.castShadow=true;m.receiveShadow=true;m.computeBoundingSphere();group.add(m);}
  const dynamic=new Map();
  function paint(slots){
   const rows=new Map(),box=(color,x,y,z,w,h,d)=>put(rows,unit,color,x,y,z,w,h,d),ball=(color,x,y,z,w,h,d)=>put(rows,round,color,x,y,z,w,h,d);
   for(const {x,z,id} of slots){
    box(0xb28a60,x,.10,z,s.kind==="cow"?1.42:.87,.07,s.kind==="cow"?1.05:.78);
    if(!id)continue;
    if(s.kind==="cow"){
     ball(0xf5ecda,x,.46,z,.34,.35,.47);ball(0x493e33,x+.28,.46,z-.04,.10,.22,.25);ball(0xf5ecda,x,.60,z+.42,.22,.22,.23);ball(0xdca49a,x,.49,z+.58,.18,.10,.12);
     for(const dx of [-.21,.21])for(const dz of [-.24,.24])box(0x493e33,x+dx,.21,z+dz,.10,.30,.11);
    }else if(s.kind==="hen"){
     ball(0xf3e6d4,x,.28,z,.23,.24,.31);ball(0xd0bfa4,x,.30,z-.25,.12,.15,.19);ball(0xf3e6d4,x,.46,z+.17,.13,.15,.13);ball(0xd49a42,x,.42,z+.29,.07,.045,.09);ball(0xb84e3f,x,.58,z+.17,.055,.07,.055);
     for(const dx of [-.09,.09])box(0xd5a34b,x+dx,.12,z,.045,.17,.045);
    }else{
     box(0x8f633b,x,.20,z,.68,.22,.61);
     for(let j=0;j<3;j++)box(j%2?0xeed5a0:0xd4a54c,x,.38+j*.14,z,.73,.13,.64);
     box(0x916745,x,.78,z,.85,.11,.73);box(0x473629,x,.34,z+.33,.25,.05,.035);
    }
   }
   for(const m of dynamic.values()){m.count=0;m.visible=false;}
   for(const [key,{geo,color,items}] of rows){let m=dynamic.get(key);if(!m){m=new T.InstancedMesh(geo,mat(color),96);m.castShadow=true;m.receiveShadow=true;group.add(m);dynamic.set(key,m);}m.count=items.length;m.visible=true;items.forEach((a,i)=>m.setMatrixAt(i,a));m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();}
  }
  views.set(s.kind,{group,paint});
 }
 let plan=[],estate=null,portfolio=null,apiary=null;
 function sync(){plan=ranchAnnexPlan(estate,portfolio,apiary);for(const [kind,v] of views){const s=plan.find(p=>p.kind===kind);v.group.visible=!!s;if(s)v.paint(s.slots);}}
 return {setEstate(e,p){estate=e;portfolio=p;apiary=null;sync();},setApiary(data){apiary=data;sync();},mapPlaces:()=>plan.map(({kind,label,x,z,w,d,px,pz})=>({kind,label,x,z,w,d,px,pz})),colliders:()=>annexColliders(plan),interaction:(x,z)=>annexInteraction(plan,x,z)};
}
