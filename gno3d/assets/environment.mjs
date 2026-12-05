// Shared, purely visual landscape helpers. No economy or collision changes.
export function seeded(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
export function meadowColors(T,geometry){
 const p=geometry.getAttribute("position"),colors=new Float32Array(p.count*3),color=new T.Color();
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getY(i),k=.5+.5*Math.sin(x*.24+Math.cos(z*.18)*2.2)*Math.cos(z*.22);
  const n=.5+.5*Math.sin(x*.83+z*.57);
  color.setRGB(.76+.21*k,.86+.13*k,.68+.24*k+.05*n);
  colors.set([color.r,color.g,color.b],i*3);
 }
 geometry.setAttribute("color",new T.BufferAttribute(colors,3));return geometry;
}
// The sky is centered on the active camera. World-space clouds and hills remain
// behind the playable scene; no flat sky-colored void at a map boundary.
export function makeAtmosphere(T,scene,{mobile=false,reduced=false}={}){
 const rng=seeded(8421),skyMat=new T.ShaderMaterial({
  uniforms:{horizon:{value:new T.Color(0xe7edcf)},zenith:{value:new T.Color(0x83b9d9)},low:{value:new T.Color(0xb9cba2)}},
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
  dummy.position.set(Math.cos(a)*r,-1.5,Math.sin(a)*r);dummy.rotation.set(0,a,0);dummy.scale.set(11+rng()*8,5+row*2+rng()*5,10+rng()*5);dummy.updateMatrix();hills.setMatrixAt(i,dummy.matrix);
  hills.setColorAt(i,color.set(row?(k%2?0x94b8a6:0x88afa4):(k%2?0x71986e:0x83a77a)));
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
export function tuftGeometry(T){
 const v=[],indices=[],colors=[];
 for(let i=0;i<6;i++){
  const a=i*2.39996,x=Math.cos(a)*.11,z=Math.sin(a)*.11,h=.38+(i%4)*.105,w=.045+(i%3)*.013,px=-Math.sin(a),pz=Math.cos(a),dx=Math.cos(a),dz=Math.sin(a),k=v.length/3;
  v.push(x-px*w,0,z-pz*w,x+px*w,0,z+pz*w,x+dx*.12-px*w*.62,h*.55,z+dz*.12-pz*w*.62,x+dx*.12+px*w*.62,h*.55,z+dz*.12+pz*w*.62,x+dx*.27,h,z+dz*.27);
  indices.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4);
  colors.push(.58,.70,.42,.58,.70,.42,.83,.92,.65,.83,.92,.65,1,1,.86);
 }
 const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(v,3));geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();return geo;
}
// Woodland backdrop uses only two draw calls and does not obstruct walkable areas.
export function distantWoodland(T,scene,edge){
 const rng=seeded(3819),trees=[];
 for(let side=0;side<4;side++)for(let row=0;row<2;row++)for(let i=0;i<15;i++){
  const outer=edge+3.5+row*6.2+rng()*1.2,along=-edge-1+i*(edge*2+2)/14+(rng()-.5)*1.7;
  trees.push({x:side===0?-outer:side===1?outer:along,z:side===2?-outer:side===3?outer:along,h:2.4+rng()*1.65,s:.85+rng()*.7,variant:(i+side+row)%3});
 }
 const trunks=new T.InstancedMesh(new T.CylinderGeometry(.14,.23,1,7),new T.MeshStandardMaterial({color:0x816346,roughness:1}),trees.length);
 const crowns=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({color:0xffffff,roughness:1}),trees.length*3);
 const o=new T.Object3D(),c=new T.Color();let k=0;
 for(let i=0;i<trees.length;i++){
  const t=trees[i];o.position.set(t.x,t.h*.5,t.z);o.rotation.set(0,0,0);o.scale.set(t.s,t.h,t.s);o.updateMatrix();trunks.setMatrixAt(i,o.matrix);
  for(let j=0;j<3;j++){
   const spread=t.variant===0?1.05:t.variant===1?.73:1.25;
   o.position.set(t.x+(j-1)*.53*t.s,t.h+(.25+j*.30)*t.s,t.z+(j%2-.5)*.45*t.s);
   o.rotation.set(0,rng()*6.28,0);o.scale.set(t.s*spread*(j===1?1.2:.8),t.s*(t.variant===1?1.55:1.03),t.s*.96);o.updateMatrix();crowns.setMatrixAt(k,o.matrix);crowns.setColorAt(k++,c.set([0x49794d,0x658e57,0x82a46a,0x57855a][(i+j)%4]));
  }
 }
 trunks.computeBoundingSphere();crowns.computeBoundingSphere();scene.add(trunks,crowns);
}
