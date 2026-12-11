import {landscapeProfile,angularDistance,shoreRadius} from "./landscape-profile.mjs";
// Pure deterministic placement, restricted to the non-walkable perimeter.
// No extra collision, harvest IDs, paths or RPC state.
export function landscapeDetailSites(role,edge){
 const p=landscapeProfile(role),sites=[];let seed=(p.seed+31091)>>>0;
 const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let side=0;side<4;side++)for(let i=0;i<20;i++){
  const along=-edge+2+(edge*2-4)*(i+.5)/20,outer=edge+1.8+rng()*2.4,vertical=side<2,sign=side%2?1:-1,x=vertical?sign*outer:along,z=vertical?along:sign*outer;
  const a=Math.atan2(z,x);
  if(p.water&&angularDistance(a,p.water.angle)<p.water.half&&Math.hypot(x,z)>shoreRadius(p.water,a)-1.5)continue;
  if(i===9||i===10)continue; // keep the four main gate sightlines open
  const kind=p.detail==="quarry"?(i%3?"rock":"brush"):p.detail==="fields"?(i%4?"crop":"rock"):p.detail==="meadow"?(i%4?"brush":"rock"):(i%4?"flower":"rock");
  if(p.id==="village"&&side===2)continue; // existing village backdrop buildings
  sites.push({x,z,kind,angle:rng()*Math.PI*2,scale:.65+rng()*.65});
 }
 return sites;
}
export function buildLandscapeDetails(T,root,role,edge){
 const p=landscapeProfile(role),sites=landscapeDetailSites(role,edge),batches={},o=new T.Object3D(),c=new T.Color();
 const material=()=>new T.MeshStandardMaterial({color:0xffffff,roughness:1});
 const rocks=sites.filter(s=>s.kind==="rock"),plants=sites.filter(s=>s.kind!=="rock");
 function batch(geometry,count){const m=new T.InstancedMesh(geometry,material(),count);m.receiveShadow=true;root.add(m);return m;}
 function place(m,i,x,y,z,sx,sy,sz,angle,color,tilt=0){o.position.set(x,y,z);o.rotation.set(0,angle,tilt);o.scale.set(sx,sy,sz);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,c.setHex(color));}
 if(rocks.length){
  const geo=new T.IcosahedronGeometry(1,0),a=batch(geo,rocks.length*3);
  let n=0;for(const s of rocks)for(let j=0;j<3;j++){const angle=s.angle+j*2.094,r=s.scale*(j===0?.72:.39),t=p.detail==="quarry"?1.5:.72;
   place(a,n++,s.x+Math.cos(angle)*.42,s.scale*r*t*.37,s.z+Math.sin(angle)*.42,r,r*t*.65,r*.74,angle,[0x898e7f,0xaba897,0x737b74][j],.15*j);
  }a.computeBoundingSphere();
 }
 if(plants.length){
  const leaves=batch(new T.ConeGeometry(1,1,4),plants.length*7);
  const flowers=plants.filter(s=>s.kind==="flower"),crops=plants.filter(s=>s.kind==="crop");
  let n=0;for(const s of plants)for(let j=0;j<7;j++){const angle=s.angle+j*2.39996,spread=.19+.055*j,h=s.scale*(s.kind==="brush"?.58:.40);
   place(leaves,n++,s.x+Math.cos(angle)*spread,h*.48,s.z+Math.sin(angle)*spread,.065,h,.11,-angle,s.kind==="crop"?[0x8d9f4e,0xa3b65d,0x688c41][j%3]:[0x527c40,0x719947,0x9cad62][j%3],.35);
  }leaves.computeBoundingSphere();
  if(flowers.length){const petals=batch(new T.IcosahedronGeometry(1,0),flowers.length*5);let i=0;for(const s of flowers)for(let j=0;j<5;j++){const a=s.angle+j*1.256;place(petals,i++,s.x+Math.cos(a)*.21,.42*s.scale,s.z+Math.sin(a)*.21,.09,.052,.09,a,[0xf4c3a0,0xf5e3a3,0xdd9dba,0xe9e3cc,0xb4b6dc][j]);}petals.computeBoundingSphere();}
  if(crops.length){const heads=batch(new T.CylinderGeometry(.035,.07,1,5),crops.length*4);let i=0;for(const s of crops)for(let j=0;j<4;j++){const a=s.angle+j*1.57;place(heads,i++,s.x+Math.cos(a)*.24,.50*s.scale,s.z+Math.sin(a)*.24,1,.22*s.scale,1,a,0xd5ba6c,.14);}heads.computeBoundingSphere();}
 }
 return sites.length;
}
// A connected ribbon of exposed sand / soil on the landward side of the water.
export function buildShoreBank(T,water){
 const vertices=[],indices=[],colors=[],n=64,c=new T.Color(),light=new T.Color(water.kind==="lake"?0x9caa75:0xdac394),dark=new T.Color(water.kind==="lake"?0x7e9066:0xb9a17b);
 for(let i=0;i<=n;i++){const angle=water.angle-water.half+2*water.half*i/n,r=shoreRadius(water,angle);
  for(let j=0;j<3;j++){const width=water.kind==="lake"?1.8:2.7,radius=r-width*(1-j/2);vertices.push(Math.cos(angle)*radius,.047+j*.002,Math.sin(angle)*radius);c.copy(light).lerp(dark,(1-j/2)*.7);colors.push(c.r,c.g,c.b);}
  if(i<n)for(let j=0;j<2;j++){const a=i*3+j,b=a+1,d=a+3,e=d+1;indices.push(a,d,b,b,d,e);}
 }
 const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(vertices,3));g.setAttribute("color",new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
