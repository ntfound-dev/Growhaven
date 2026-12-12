// Shared stylized canopy shapes for farm, village and profession estates.
export const TREE_KINDS=Object.freeze([
 {name:"oak",height:2.15,spread:1.08,bark:0x765033,colors:[0x38683f,0x52884b,0x789d52]},
 {name:"birch",height:2.85,spread:.68,bark:0xc5bda5,colors:[0x5e8d49,0x8eaf59,0xa6bf69]},
 {name:"pine",height:2.5,spread:.88,bark:0x795437,colors:[0x345c42,0x416f49,0x577f4e]},
 {name:"maple",height:2.1,spread:1.12,bark:0x785541,colors:[0x8b7838,0xbb9442,0xd5ad54]}
]);
export function treeKind(variant){return TREE_KINDS[((Math.trunc(variant)%TREE_KINDS.length)+TREE_KINDS.length)%TREE_KINDS.length];}
// Distinct silhouettes: spreading oak, slender birch, tapered pine and
// broad, layered maple. Rings are subtly irregular instead of perfect balls.
const profiles={
 oak:[[0,.12],[.22,.69],[.62,1],[1.04,.91],[1.48,.56],[1.72,.08],[1.76,0]],
 birch:[[0,0],[.32,.46],[.78,.72],[1.32,.68],[1.93,.44],[2.40,.15],[2.52,0]],
 pine:[[0,.82],[.17,1],[.29,.77],[.67,.53],[1.01,.30],[1.36,0]],
 maple:[[0,.10],[.21,.66],[.52,1],[.84,.96],[1.16,.55],[1.34,.04],[1.38,0]]
};
export function canopyProfile(kind){return profiles[kind.name];}
const cache=new WeakMap();
export function crownGeometry(T,kind,mobile){
 let shapes=cache.get(T);if(!shapes){shapes=new Map();cache.set(T,shapes);}
 const key=kind.name+":"+mobile;if(shapes.has(key))return shapes.get(key);
 const rings=canopyProfile(kind),segments=mobile?10:14,vertices=[],indices=[];
 for(let i=0;i<rings.length;i++){
  const [y,r]=rings[i];
  for(let j=0;j<segments;j++){
   const a=j*Math.PI*2/segments,irregular=1+.10*Math.sin(a*5+i*.85)+.05*Math.cos(a*3-i);
   vertices.push(Math.cos(a)*r*irregular,y+(r===0?0:.055*Math.sin(a*3+i)),Math.sin(a)*r*irregular);
  }
 }
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<segments;j++){
  const a=i*segments+j,b=i*segments+(j+1)%segments,c=a+segments,d=b+segments;
  indices.push(a,c,b,b,c,d);
 }
 const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.computeVertexNormals();shapes.set(key,geo);return geo;
}
export function buildCanopy(T,crown,mesh,kind,{mobile=false,variant=0}={}){
 const geo=crownGeometry(T,kind,mobile);
 const leaf=(x,y,z,sx,sy,sz,i,rotation=0)=>{const m=mesh(crown,geo,kind.colors[i],x,y,z);m.scale.set(sx,sy,sz);m.rotation.y=rotation+variant*.37;return m;};
 if(kind.name==="pine"){
  for(let i=0;i<3;i++){const r=1.15-i*.24;leaf(0,i*.63,0,r,1.05,r,i,i*.36);}
 }else if(kind.name==="birch"){
  leaf(0,.10,0,.84,.94,.80,1);
  leaf(-.26,.20,.10,.46,.69,.48,0,.8);
  leaf(.22,.78,-.10,.44,.66,.44,2,1.8);
 }else{
  const maple=kind.name==="maple";
  leaf(0,.52,0,kind.spread,maple?.86:1,kind.spread,1);
  for(let i=0;i<3;i++){
   const a=i*Math.PI*2/3+.45,spread=maple?.65:.60;
   leaf(Math.cos(a)*spread,.12+(i%2)*.22,Math.sin(a)*spread,.72,maple?.72:.82,.73,i===1?2:0,a);
  }
 }
}
// Bark and forked branches are shared by every playable area.
export function buildTreeTrunk(T,root,mesh,kind,variant=0){
 const h=kind.height,birch=kind.name==="birch",pine=kind.name==="pine",base=birch?.19:pine?.24:.30,tip=birch?.09:.13;
 mesh(root,new T.CylinderGeometry(tip,base,h,8),kind.bark,0,h/2,0);
 for(let i=0;i<3;i++){
  const a=i*2.094+variant;
  const foot=mesh(root,new T.CylinderGeometry(.045,base*.52,.48,5),kind.bark,Math.cos(a)*base*.65,.16,Math.sin(a)*base*.65);
  foot.rotation.z=Math.cos(a)*.83;foot.rotation.x=-Math.sin(a)*.83;
 }
 if(!pine)for(let i=0;i<3;i++){
  const a=i*2.094+variant*.3,spread=birch?.23:.36,len=birch?.73:.99;
  const b=mesh(root,new T.CylinderGeometry(.055,base*.55,len,6),kind.bark,Math.cos(a)*spread,h*.77,Math.sin(a)*spread);
  b.rotation.z=-Math.cos(a)*.67;b.rotation.x=Math.sin(a)*.67;
 }
 if(birch)for(let i=0;i<5;i++){
  const a=i*2.39996,r=base+(tip-base)*((i+.7)/6);
  const mark=mesh(root,new T.BoxGeometry(.10,.045,.018),0x6d675c,Math.sin(a)*(r-.002),h*(i+.7)/6,Math.cos(a)*(r-.002));mark.rotation.y=a;
 }
}
export function buildShrub(T,group,mesh,scale=1,variant=0){
 const colors=variant%2?[0x4c7948,0x689659,0x96b974]:[0x557740,0x7c994e,0xa3b760];
 for(const [x,y,z,r,i] of [[-.31,.28,0,.42,0],[.27,.35,.08,.49,1],[0,.51,-.12,.43,2]]){
  const m=mesh(group,new T.IcosahedronGeometry(r,1),colors[i],x*scale,y*scale,z*scale);m.scale.set(1.1*scale,.82*scale,scale);
 }
}

// A compact fern/flower patch batch. No extra colliders or harvestable items.
export function groundCoverSites({seed=631,edge=25,count=32,clear,flowerRate=3}){
 let state=seed>>>0;const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
 const sites=[];
 for(let i=0;i<count*30&&sites.length<count;i++){
  const x=(random()*2-1)*(edge-.7),z=(random()*2-1)*(edge-.7),r=.5+random()*.20;
  if(!clear(x,z,r)||sites.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+r+.8))continue;
  sites.push({x,z,r,angle:random()*Math.PI*2,kind:sites.length%flowerRate===0?"flowers":"fern"});
 }
 return sites;
}
export function buildGroundCover(T,parent,sites,{flowerColors=[0xf1d18a,0xf0b4ad,0xf6efcf]}={}){
 const geo=new T.IcosahedronGeometry(1,0),mat=new T.MeshStandardMaterial({color:0xffffff,roughness:1});
 const leaves=new T.InstancedMesh(geo,mat,sites.length*7),flowers=new T.InstancedMesh(geo,mat,sites.filter(p=>p.kind==="flowers").length*3);
 const o=new T.Object3D(),color=new T.Color();let n=0,f=0;
 function put(batch,i,x,y,z,sx,sy,sz,angle,tilt,tint){o.position.set(x,y,z);o.rotation.set(0,angle,tilt);o.scale.set(sx,sy,sz);o.updateMatrix();batch.setMatrixAt(i,o.matrix);batch.setColorAt(i,color.set(tint));}
 for(const p of sites){
  for(let j=0;j<7;j++){const a=p.angle+j*2.39996,spread=p.r*.42;
   put(leaves,n++,p.x+Math.cos(a)*spread,.14+p.r*.12,p.z+Math.sin(a)*spread,p.r*.42,p.r*.10,p.r*.15,-a,.45,[0x4c7b42,0x6b994c,0x92ae60][j%3]);
  }
  if(p.kind==="flowers")for(let j=0;j<3;j++){const a=p.angle+j*2.094;put(flowers,f++,p.x+Math.cos(a)*p.r*.28,.22,p.z+Math.sin(a)*p.r*.28,.09,.065,.09,a,0,flowerColors[j%flowerColors.length]);}
 }
 leaves.receiveShadow=true;flowers.receiveShadow=true;leaves.computeBoundingSphere();flowers.computeBoundingSphere();parent.add(leaves,flowers);
 return {leaves,flowers};
}

// Public garden foliage: folded, pointed leaves in three overlapping tiers.
// A single static instance batch serves both garden beds and perimeter hedges.
export const GARDEN_LEAVES_PER_SHRUB=27;
const gardenPalettes=[[0x345e36,0x467b40,0x5e9549,0x81a95d],[0x3e633b,0x587c43,0x75974b,0xa1b666],[0x315d43,0x407d55,0x62a06b,0x8cba79]];
export function buildGardenShrubs(T,parent,sites){
 const geometry=new T.BufferGeometry();
 // The central fold catches sunlight; neither the leaf nor its outline is spherical.
 geometry.setAttribute("position",new T.Float32BufferAttribute([0,0,0,-.5,.40,0,-.34,.72,0,0,1,0,.34,.72,0,.5,.40,0,0,.48,.19],3));
 geometry.setIndex([0,1,6,1,2,6,2,3,6,3,4,6,4,5,6,5,0,6]);
 geometry.computeVertexNormals();
 const material=new T.MeshStandardMaterial({color:0xffffff,roughness:.94,side:T.DoubleSide});
 const batch=new T.InstancedMesh(geometry,material,sites.length*GARDEN_LEAVES_PER_SHRUB);
 const o=new T.Object3D(),up=new T.Vector3(0,1,0),direction=new T.Vector3(),color=new T.Color();
 let n=0;
 for(const site of sites){
  const {x,z,scale=1,variant=0}=site,kind=((Math.trunc(variant)%3)+3)%3,palette=gardenPalettes[kind];
  const angle=variant*2.399963,stretch=[1,.84,1.12][kind];
  // Outer spreading leaves, middle foliage, then a smaller upright crown.
  for(let tier=0;tier<3;tier++){
   const count=[10,10,7][tier];
   for(let j=0;j<count;j++){
    const a=angle+j*Math.PI*2/count+tier*.68,variation=.88+.12*Math.sin(j*5.31+variant*1.73+tier);
    const root=[.14,.13,.045][tier],height=[.12,.29,.48][tier]*stretch;
    const outward=[.92,.72,.39][tier],rise=[.39,.70,.94][tier]*stretch;
    direction.set(Math.cos(a)*outward,rise,Math.sin(a)*outward).normalize();
    o.position.set(x+Math.cos(a)*root*scale,height*scale,z+Math.sin(a)*root*scale);
    o.quaternion.setFromUnitVectors(up,direction);o.rotateY(a+Math.PI/2+(j%2?.23:-.23));
    o.scale.set([.31,.32,.25][tier]*scale*variation,[.58,.57,.43][tier]*scale*variation,.24*scale);
    o.updateMatrix();batch.setMatrixAt(n,o.matrix);
    batch.setColorAt(n++,color.set(palette[Math.min(3,tier+(j%3===0?1:0))]));
   }
  }
 }
 batch.count=n;batch.castShadow=true;batch.receiveShadow=true;batch.computeBoundingSphere();parent.add(batch);
 return batch;
}
