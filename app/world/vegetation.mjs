// Shared stylized canopy shapes for farm, village and profession estates.
export const TREE_KINDS=Object.freeze([
 {name:"oak",height:2.1,spread:1.08,colors:[0x3e7844,0x63954d,0x8eb566]},
 {name:"birch",height:2.75,spread:.72,colors:[0x528350,0x85ad5b,0xb0c675]},
 {name:"pine",height:2.5,spread:.84,colors:[0x315f4a,0x497d51,0x729b63]},
 {name:"golden",height:1.95,spread:1.12,colors:[0x7c9146,0xa3b34f,0xc4c46a]}
]);
export function treeKind(variant){return TREE_KINDS[((Math.trunc(variant)%TREE_KINDS.length)+TREE_KINDS.length)%TREE_KINDS.length];}
const lobes=[[0,.95,0,1.06,0],[-.73,.61,.15,.82,1],[.72,.72,-.14,.88,1],[0,1.55,0,.75,2],[.13,.58,.73,.65,2],[-.25,.72,-.66,.72,0],[.48,1.16,.42,.64,2]];
export function buildCanopy(T,crown,mesh,kind,{mobile=false,variant=0}={}){
 if(kind.name==="pine"){
  for(let i=0;i<3;i++){const r=1.12-i*.22,m=mesh(crown,new T.ConeGeometry(r,1.65,9),kind.colors[i],0,.6+i*.70,0);m.rotation.y=i*.32+variant*.1;}
  return;
 }
 for(const [x,y,z,r,i] of lobes){
  const leaf=mesh(crown,new T.IcosahedronGeometry(r,mobile?1:2),kind.colors[i],x*kind.spread,y*(kind.name==="birch"?1.24:1),z*kind.spread);
  leaf.scale.set(kind.spread,kind.name==="birch"?1.04:.82,.94);leaf.rotation.y=variant*.51+i;
 }
}
export function buildShrub(T,group,mesh,scale=1,variant=0){
 const colors=variant%2?[0x4c7948,0x689659,0x96b974]:[0x557740,0x7c994e,0xa3b760];
 for(const [x,y,z,r,i] of [[-.31,.28,0,.42,0],[.27,.35,.08,.49,1],[0,.51,-.12,.43,2]]){
  const m=mesh(group,new T.IcosahedronGeometry(r*scale,1),colors[i],x*scale,y*scale,z*scale);m.scale.set(1.1,.82,1);
 }
}

// A compact fern/flower patch batch. No extra colliders or harvestable items.
export function groundCoverSites({seed=631,edge=25,count=32,clear}){
 let state=seed>>>0;const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
 const sites=[];
 for(let i=0;i<count*30&&sites.length<count;i++){
  const x=(random()*2-1)*(edge-.7),z=(random()*2-1)*(edge-.7),r=.5+random()*.20;
  if(!clear(x,z,r)||sites.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+r+.8))continue;
  sites.push({x,z,r,angle:random()*Math.PI*2,kind:sites.length%3===0?"flowers":"fern"});
 }
 return sites;
}
export function buildGroundCover(T,parent,sites){
 const geo=new T.IcosahedronGeometry(1,0),mat=new T.MeshStandardMaterial({color:0xffffff,roughness:1});
 const leaves=new T.InstancedMesh(geo,mat,sites.length*7),flowers=new T.InstancedMesh(geo,mat,sites.filter(p=>p.kind==="flowers").length*3);
 const o=new T.Object3D(),color=new T.Color();let n=0,f=0;
 function put(batch,i,x,y,z,sx,sy,sz,angle,tilt,tint){o.position.set(x,y,z);o.rotation.set(0,angle,tilt);o.scale.set(sx,sy,sz);o.updateMatrix();batch.setMatrixAt(i,o.matrix);batch.setColorAt(i,color.set(tint));}
 for(const p of sites){
  for(let j=0;j<7;j++){const a=p.angle+j*2.39996,spread=p.r*.42;
   put(leaves,n++,p.x+Math.cos(a)*spread,.14+p.r*.12,p.z+Math.sin(a)*spread,p.r*.42,p.r*.10,p.r*.15,-a,.45,[0x4c7b42,0x6b994c,0x92ae60][j%3]);
  }
  if(p.kind==="flowers")for(let j=0;j<3;j++){const a=p.angle+j*2.094;put(flowers,f++,p.x+Math.cos(a)*p.r*.28,.22,p.z+Math.sin(a)*p.r*.28,.09,.065,.09,a,0,[0xf1d18a,0xf0b4ad,0xf6efcf][j]);}
 }
 leaves.receiveShadow=true;flowers.receiveShadow=true;leaves.computeBoundingSphere();flowers.computeBoundingSphere();parent.add(leaves,flowers);
 return {leaves,flowers};
}
