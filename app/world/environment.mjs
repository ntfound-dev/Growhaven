// Shared, purely visual landscape helpers. No economy or collision changes.
export function seeded(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
export function meadowColors(T,geometry){
 const p=geometry.getAttribute("position"),colors=new Float32Array(p.count*3),color=new T.Color();
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getY(i),k=.5+.5*Math.sin(x*.24+Math.cos(z*.18)*2.2)*Math.cos(z*.22);
  const n=.5+.5*Math.sin(x*.83+z*.57);
  color.setRGB(.72+.25*k+.03*n,.82+.17*k,.67+.22*k+.07*n);
  colors.set([color.r,color.g,color.b],i*3);
 }
 geometry.setAttribute("color",new T.BufferAttribute(colors,3));return geometry;
}
// The sky is centered on the active camera. World-space clouds and hills remain
// behind the playable scene; no flat sky-colored void at a map boundary.
export function makeAtmosphere(T,scene,{mobile=false,reduced=false}={}){
 const rng=seeded(8421),skyMat=new T.ShaderMaterial({
  uniforms:{horizon:{value:new T.Color(0xe4eddb)},zenith:{value:new T.Color(0x78b5d7)},low:{value:new T.Color(0xb9cba2)}},
  vertexShader:"varying vec3 direction; void main(){direction=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
  fragmentShader:"varying vec3 direction; uniform vec3 horizon; uniform vec3 zenith; uniform vec3 low; void main(){float y=normalize(direction).y; vec3 c=mix(horizon,zenith,smoothstep(0.0,0.75,y));c=mix(c,low,smoothstep(0.0,0.35,-y));gl_FragColor=vec4(c,1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}",
  side:T.BackSide,depthWrite:false,fog:false
 });
 const sky=new T.Mesh(new T.SphereGeometry(95,32,16),skyMat);sky.frustumCulled=false;sky.renderOrder=-1000;scene.add(sky);
 const cloudGeo=new T.IcosahedronGeometry(1,mobile?1:2),cloudMat=new T.MeshBasicMaterial({color:0xfff7e8,fog:true});
 const cloudCount=12,clouds=new T.InstancedMesh(cloudGeo,cloudMat,cloudCount*5),dummy=new T.Object3D(),color=new T.Color();let ci=0;
 for(let i=0;i<cloudCount;i++){
  const a=i*Math.PI*2/cloudCount,r=55+rng()*20,x=Math.cos(a)*r,z=Math.sin(a)*r,y=12+rng()*9;
  for(let j=0;j<5;j++){const o=j-2;dummy.position.set(x+o*2.8,y+Math.sin(j*1.1)*.9,z+(rng()-.5)*1.6);dummy.rotation.set(0,a*.3,0);dummy.scale.set(3.3+rng()*1.8,.9+rng()*.7,1.8+rng()*1.4);dummy.updateMatrix();clouds.setMatrixAt(ci,dummy.matrix);clouds.setColorAt(ci++,color.set(j%2?0xf3f0df:0xffffff));}
 }
 clouds.computeBoundingSphere();scene.add(clouds);
 const hills=new T.InstancedMesh(new T.IcosahedronGeometry(1,2),new T.MeshStandardMaterial({color:0xffffff,roughness:1}),32);
 for(let i=0;i<32;i++){
  const row=i<16?0:1,k=i%16,a=k*Math.PI/8+row*.17,r=49+row*21+rng()*5;
  dummy.position.set(Math.cos(a)*r,-1.5,Math.sin(a)*r);dummy.rotation.set(0,a,0);dummy.scale.set(11+rng()*8,5+row*3+rng()*6,10+rng()*5);dummy.updateMatrix();hills.setMatrixAt(i,dummy.matrix);
  hills.setColorAt(i,color.set(row?(k%2?0x92b5b0:0x82a8a7):(k%2?0x709370:0x85a779)));
 }
 hills.computeBoundingSphere();scene.add(hills);
 return {update(camera,t){sky.position.copy(camera.position);if(!reduced)clouds.position.x=Math.sin(t*.014)*5;}};
}
// A single GPU uniform animates every tuft. Decorative grass never casts
// mismatched static shadows or participates in gameplay.
export function windGrass(material,{reduced=false}={}){
 const time={value:0};if(!reduced){
  material.onBeforeCompile=shader=>{
   shader.uniforms.meadowTime=time;
   shader.vertexShader="uniform float meadowTime;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat phase = meadowTime * 1.65 + instanceMatrix[3].x * 0.72 + instanceMatrix[3].z * 0.49;\ntransformed.x += sin(phase) * position.y * position.y * 0.27;\ntransformed.z += cos(phase * 0.8) * position.y * position.y * 0.16;\n#endif");
  };
  material.customProgramCacheKey=()=>"growhaven-meadow-wind-v1";
 }
 return t=>{time.value=t;};
}
// Tiled, fine directional grass marks under the instanced blades. Seeded and
// mipmapped so the turf retains detail at close range without noisy distant pixels.
export function turfTexture(T,renderer){
 const size=256,bytes=new Uint8Array(size*size*4),rng=seeded(5317),tau=Math.PI*2;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const a=x/size*tau,b=y/size*tau,i=(y*size+x)*4;
  const broad=Math.sin(a*3+Math.cos(b*2))*Math.cos(b*4)*3.8;
  const fine=Math.sin(a*37+b*13+Math.sin(b*11)*1.8)*2.9+Math.cos(a*53-b*19)*2.2;
  const n=broad+fine+(rng()-.5)*8;
  bytes[i]=113+n;bytes[i+1]=151+n;bytes[i+2]=78+n*.85;bytes[i+3]=255;
 }
 // Stamp short, overlapping grass strokes with wrapping edges.
 for(let i=0;i<9000;i++){
  const x=Math.floor(rng()*size),y=Math.floor(rng()*size),length=2+Math.floor(rng()*5),dx=rng()-.5,light=rng()>.48?8:-9;
  for(let j=0;j<length;j++){
   const xx=(x+Math.round(dx*j)+size)%size,yy=(y+j)%size,k=(yy*size+xx)*4;
   for(let c=0;c<3;c++)bytes[k+c]=Math.max(0,Math.min(255,bytes[k+c]+light*(1-j/length)));
  }
 }
 const t=new T.DataTexture(bytes,size,size,T.RGBAFormat);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(70,70);t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());return t;
}
// Four narrow tapered leaves, eight triangles per tuft rather than eighteen.
// The lower profile and staggered blades read as grass, not succulent rosettes.
export function tuftGeometry(T){
 const v=[],indices=[],colors=[];
 for(let i=0;i<4;i++){
  const a=i*2.39996,x=Math.cos(a)*(.07+i*.026),z=Math.sin(a)*(.07+i*.026),h=.40+i*.085,w=.021+(i%2)*.008,px=-Math.sin(a),pz=Math.cos(a),dx=Math.cos(a),dz=Math.sin(a),k=v.length/3;
  v.push(x-px*w,0,z-pz*w,x+px*w,0,z+pz*w,x+dx*.065,h*.58,z+dz*.065,x+dx*.17,h,z+dz*.17);
  indices.push(k,k+1,k+2,k+1,k+3,k+2);
  colors.push(.64,.75,.54,.72,.81,.6,.88,.95,.79,1,1,.9);
 }
 const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(v,3));geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();return geo;
}
// Woodland backdrop uses only three batched draw calls and does not obstruct walkable areas.
export function distantWoodland(T,scene,edge){
 const rng=seeded(3819),trees=[];
 for(let side=0;side<4;side++)for(let row=0;row<2;row++)for(let i=0;i<15;i++){
  const outer=edge+3.5+row*6.2+rng()*1.2,along=-edge-1+i*(edge*2+2)/14+(rng()-.5)*1.7;
  trees.push({x:side===0?-outer:side===1?outer:along,z:side===2?-outer:side===3?outer:along,h:2.4+rng()*1.65,s:.85+rng()*.7,variant:(i+side+row)%4});
 }
 const trunks=new T.InstancedMesh(new T.CylinderGeometry(.14,.23,1,7),new T.MeshStandardMaterial({color:0x816346,roughness:1}),trees.length);
 const crowns=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({color:0xffffff,roughness:1}),trees.length*3);
 const pines=new T.InstancedMesh(new T.ConeGeometry(1,1,8),new T.MeshStandardMaterial({color:0xffffff,roughness:1}),trees.length*3);
 const o=new T.Object3D(),c=new T.Color();let k=0,pn=0;
 for(let i=0;i<trees.length;i++){
  const t=trees[i];o.position.set(t.x,t.h*.5,t.z);o.rotation.set(0,0,0);o.scale.set(t.s,t.h,t.s);o.updateMatrix();trunks.setMatrixAt(i,o.matrix);
  if(t.variant===2){for(let j=0;j<3;j++){const r=(1.22-j*.25)*t.s;o.position.set(t.x,t.h*.65+(j*.74+.65)*t.s,t.z);o.rotation.set(0,j*.27,0);o.scale.set(r,1.8*t.s,r);o.updateMatrix();pines.setMatrixAt(pn,o.matrix);pines.setColorAt(pn++,c.set([0x3a6547,0x4c7750,0x64865a][j]));}continue;}
  for(let j=0;j<3;j++){
   const spread=t.variant===0?1.05:t.variant===1?.67:1.25;
   o.position.set(t.x+(j-1)*.53*t.s,t.h+(.25+j*.30)*t.s,t.z+(j%2-.5)*.45*t.s);
   o.rotation.set(0,rng()*6.28,0);o.scale.set(t.s*spread*(j===1?1.2:.8),t.s*(t.variant===1?1.55:1.03),t.s*.96);o.updateMatrix();crowns.setMatrixAt(k,o.matrix);crowns.setColorAt(k++,c.set((t.variant===3?[0x8b8548,0xa5a354,0xb3a65a]:[0x49794d,0x658e57,0x82a46a])[(i+j)%3]));
  }
 }
 crowns.count=k;pines.count=pn;trunks.computeBoundingSphere();crowns.computeBoundingSphere();pines.computeBoundingSphere();scene.add(trunks,crowns,pines);
}

// Distance to the actual rendered pavement footprint, including the square
// corners and the extra .8 world units at each end of a street plane.
export function pavementDistance(p,x,z){
 if("r" in p)return Math.max(0,Math.hypot(x-p.x,z-p.z)-p.r);
 const dx=p.bx-p.ax,dz=p.bz-p.az,length=Math.hypot(dx,dz);
 if(!length)return Math.max(0,Math.hypot(x-p.ax,z-p.az)-p.w/2);
 const u=((x-p.ax)*dx+(z-p.az)*dz)/length;
 const lateral=Math.abs(((x-p.ax)*dz-(z-p.az)*dx)/length);
 return Math.hypot(Math.max(0,-u-.8,u-length-.8),Math.max(0,lateral-p.w/2));
}
export function overlapsPavement(paved,x,z,radius){
 return paved.some(p=>pavementDistance(p,x,z)<=radius);
}
