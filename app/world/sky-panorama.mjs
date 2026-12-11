import {buildShoreBank} from "./landscape-detail.mjs";
import {landscapeProfile,angularDistance,shoreRadius,waterOuterRadius} from "./landscape-profile.mjs";
import {localHour,skyClock,weatherAt} from "./sky-clock.mjs";
const TAU=Math.PI*2;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=x=>{const t=clamp(x);return t*t*(3-2*t);};
const coastMask=(a,p)=>p.water?smooth((angularDistance(a,p.water.angle)-(p.water.half-.29))/.29):1;
// Connected ridge bands: broad hills, rugged peaks, and far blue mountains.
// The eastern sector is a coastal opening, not a ring of separate spheres.
export function ridgeHeight(angle,layer,p=landscapeProfile()){
 const a=angle+layer*.51+p.offset;
 const major=.50+.20*Math.sin(a*3+1.2)+.14*Math.cos(a*5-.8);
 const detail=(.075*Math.sin(a*11+.9)+.055*Math.cos(a*19+2.1))*p.roughness;
 return Math.max(.25,(major+detail)*p.heights[layer])*coastMask(angle,p);
}
function ridgeGeometry(T,layer,p){
 const segments=112,radii=layer===0?[39,48,57,65]:layer===1?[54,65,77,89]:[73,87,98,111],heights=[0,.62,1,0],positions=[],colors=[],indices=[],color=new T.Color();
 const palette=p.palette[layer],dark=new T.Color(palette[1]);
 for(let row=0;row<4;row++)for(let i=0;i<=segments;i++){
  const a=i/segments*TAU,r=radii[row]+(row===0||row===3?0:1.4*Math.sin(a*9+layer));
  const peak=ridgeHeight(a,layer,p)*heights[row];
  positions.push(Math.cos(a)*r,-.10+peak,Math.sin(a)*r);
  color.set(palette[0]).lerp(dark,clamp(.4+.25*Math.sin(a*8+row)+.12*Math.cos(a*17-row)));colors.push(color.r,color.g,color.b);
 }
 for(let row=0;row<3;row++)for(let i=0;i<segments;i++){
  const a=(row*(segments+1))+i,b=a+1,c=a+segments+1,d=c+1;indices.push(a,b,c,b,d,c);
 }
 const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(positions,3));g.setAttribute("color",new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
function coastGeometry(T,p){
 const points=[],idx=[],n=64;for(let i=0;i<=n;i++){
  const water=p.water,a=water.angle-water.half+i/n*water.half*2,inner=shoreRadius(water,a),outer=waterOuterRadius(water,i/n);
  for(const r of [inner,outer])points.push(Math.cos(a)*r,.035,Math.sin(a)*r);
  if(i<n){const k=i*2;idx.push(k,k+1,k+2,k+1,k+3,k+2);}
 }
 const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(points,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
const skyVertex="varying vec3 vDirection; void main(){vDirection=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}";
const skyFragment=`
 varying vec3 vDirection;
 uniform vec3 horizon,zenith,ground,solar,lunar,cloudColor;
 uniform float clock,storm,night;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
 float fbm(vec2 p){return noise(p)*.58+noise(p*2.02+vec2(5.1,3.7))*.28+noise(p*4.03-vec2(2.3,1.8))*.14;}
 void main(){
  vec3 d=normalize(vDirection);
  float y=d.y,up=smoothstep(0.,.72,y);
  vec3 c=mix(horizon,zenith,up);c=mix(c,ground,smoothstep(0.,.36,-y));
  float sd=max(0.,dot(d,solar)),md=max(0.,dot(d,lunar));
  float sunVisible=smoothstep(-.065,.07,solar.y)*(1.-storm);
  float moonVisible=smoothstep(-.055,.08,lunar.y)*night*(1.-smoothstep(.48,.85,storm));
  float sunDisk=smoothstep(.9985,.9992,sd)*sunVisible;
  float moonDisk=smoothstep(.9969,.9978,md)*moonVisible;
  c+=vec3(1.,.60,.27)*pow(sd,24.)*.27*sunVisible;
  c=mix(c,vec3(1.,.83,.48)*1.6,sunDisk);
  c+=vec3(.45,.60,.88)*pow(md,55.)*.22*moonVisible;
  // Soft lunar maria add shape without a texture or extra geometry.
  vec3 moonRight=normalize(cross(vec3(0.,1.,0.),lunar));
  vec3 moonUp=cross(lunar,moonRight);
  vec2 moonUV=vec2(dot(d,moonRight),dot(d,moonUp))/.075;
  float maria=.13*exp(-18.*dot(moonUV-vec2(-.31,.22),moonUV-vec2(-.31,.22)))+.10*exp(-12.*dot(moonUV-vec2(.27,-.29),moonUV-vec2(.27,-.29)));
  c=mix(c,vec3(.92,.95,1.)*(1.65-maria),moonDisk);
  // Directional cloud field drifts continuously without visible mesh seams.
  vec2 p=d.xz/max(.13,y+.19)*2.5+vec2(clock*.014,clock*.004);
  float f=fbm(p);
  float cloud=smoothstep(mix(.49,.16,storm),mix(.69,.47,storm),f)*smoothstep(-.015,.12,y);
  float shade=mix(.74,1.06,smoothstep(.30,.8,f));
  c=mix(c,cloudColor*shade,clamp(cloud*(.83+storm*.17),0.,1.));
  // Sparse tiny stars fade at dawn and behind cloud cover.
  vec2 starCell=vec2(atan(d.z,d.x),asin(clamp(y,-1.,1.)))*140.;
  float star=step(.997,hash(floor(starCell)))*(1.-smoothstep(.06,.19,length(fract(starCell)-.5)));
  c+=vec3(.70,.79,1.)*star*night*(1.-storm)*(1.-cloud)*smoothstep(.02,.25,y);
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`;
function rainEffect(T,scene,mobile){
 const n=mobile?64:120,positions=new Float32Array(n*6),drops=Array.from({length:n},()=>({x:(Math.random()-.5)*26,y:Math.random()*12,z:(Math.random()-.5)*26}));
 const geo=new T.BufferGeometry();geo.setAttribute("position",new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));
 const rain=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xc9dce8,transparent:true,opacity:.4,depthWrite:false}));rain.frustumCulled=false;rain.visible=false;scene.add(rain);
 return (strength,player,dt,indoors,reduced)=>{
  rain.visible=strength>.025&&!indoors&&!reduced&&!!player;if(!rain.visible)return;
  rain.position.set(player.x,0,player.z);rain.material.opacity=.20+strength*.35;
  for(let i=0;i<n;i++){const d=drops[i];d.y-=dt*(9+strength*8);if(d.y<.1){d.y=12;d.x=(Math.random()-.5)*26;d.z=(Math.random()-.5)*26;}positions.set([d.x,d.y,d.z,d.x+.15,d.y+.58,d.z+.06],i*6);}
  geo.attributes.position.needsUpdate=true;
 };
}
export function makeAtmosphere(T,scene,{mobile=false,reduced=false,sun=null,hemisphere=null,role="village"}={}){
 let profile=landscapeProfile(role);
 const u={horizon:{value:new T.Color()},zenith:{value:new T.Color()},ground:{value:new T.Color()},cloudColor:{value:new T.Color()},solar:{value:new T.Vector3()},lunar:{value:new T.Vector3()},clock:{value:0},storm:{value:0},night:{value:0}};
 const sky=new T.Mesh(new T.SphereGeometry(95,32,16),new T.ShaderMaterial({uniforms:u,vertexShader:skyVertex,fragmentShader:skyFragment,side:T.BackSide,depthWrite:false,fog:false}));
 sky.frustumCulled=false;sky.renderOrder=-1000;scene.add(sky);
 const ranges=[0,1,2].map(layer=>{const m=new T.Mesh(ridgeGeometry(T,layer,profile),new T.MeshBasicMaterial({color:0xffffff,vertexColors:true,side:T.DoubleSide,fog:true}));scene.add(m);return m;});
 const waterU={clock:{value:0},tint:{value:new T.Color(0x78aeb9)},glint:{value:.7}};
 const sea=new T.Mesh(profile.water?coastGeometry(T,profile):new T.BufferGeometry(),new T.ShaderMaterial({
 uniforms:waterU,side:T.DoubleSide,
 vertexShader:"varying vec3 world; void main(){world=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
 fragmentShader:`varying vec3 world; uniform float clock,glint; uniform vec3 tint;
 void main(){float a=sin(world.x*.75+world.z*.39+clock*.55),b=sin(world.z*1.18-world.x*.33-clock*.42);float ripple=smoothstep(.89,1.,a*.56+b*.44);vec3 c=tint*(.91+.035*a+.025*b)+vec3(.18,.24,.24)*ripple*glint;gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}));
 sea.visible=!!profile.water;scene.add(sea);
 const bank=new T.Mesh(profile.water?buildShoreBank(T,profile.water):new T.BufferGeometry(),new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide}));bank.visible=!!profile.water;scene.add(bank);
 const drawRain=rainEffect(T,scene,mobile),scratch=new T.Color(),overcast=new T.Color(0x7c8795),fogNight=new T.Color(0x45576a),nightLand=new T.Color(0x3c5476),moonFill=new T.Color(0xa8c2e9),moonGround=new T.Color(0x697d87),dayGround=new T.Color(0x657b55),dayLand=new T.Color(0xffffff),waterDay=new T.Color(profile.water?.color??0x6fa6b7),waterNight=new T.Color(0x233d60),cloudDay=new T.Color(0xf4f1e8),cloudNight=new T.Color(0x3e506c);
 let lastSecond=-1,state=null,rain=0;
 const blendColor=(value,key,clock)=>value.setHex(clock.a[key]).lerp(scratch.setHex(clock.b[key]),clock.blend);
 return {setRole(role){const next=landscapeProfile(role);if(next===profile)return;profile=next;for(const [layer,m] of ranges.entries()){m.geometry.dispose();m.geometry=ridgeGeometry(T,layer,profile);}sea.geometry.dispose();sea.geometry=profile.water?coastGeometry(T,profile):new T.BufferGeometry();sea.visible=!!profile.water;bank.geometry.dispose();bank.geometry=profile.water?buildShoreBank(T,profile.water):new T.BufferGeometry();bank.visible=!!profile.water;waterDay.setHex(profile.water?.color??0x6fa6b7);lastSecond=-1;},update(camera,t,{now=Date.now(),dt=.016,player=null,indoors=false}={}){
  sky.position.copy(camera.position);
  // A bounded monotonic drift within each session; reduced-motion users get a static sky.
  const drift=reduced?0:t%86400;u.clock.value=drift;waterU.clock.value=drift;
  const second=Math.floor(now/1000);
  if(second!==lastSecond){
   lastSecond=second;state=skyClock(localHour(new Date(now)));
   const weather=weatherAt(now);rain=weather.strength;
   u.night.value=state.night;u.storm.value=rain;
   u.solar.value.fromArray(state.sunDirection);u.lunar.value.fromArray(state.moonDirection);
   blendColor(u.horizon.value,"horizon",state).lerp(overcast,rain*.85);
   blendColor(u.zenith.value,"zenith",state).lerp(overcast,rain*.88);
   blendColor(u.ground.value,"ground",state).lerp(overcast,rain*.55);
   u.cloudColor.value.copy(cloudDay).lerp(cloudNight,state.night).lerp(overcast,rain*.86);
   scene.background?.copy(u.horizon.value);scene.fog?.color.copy(u.horizon.value).lerp(fogNight,state.night*.15);
   for(const m of ranges)m.material.color.copy(dayLand).lerp(nightLand,state.night*.78).lerp(overcast,rain*.32);
   waterU.tint.value.copy(waterDay).lerp(waterNight,state.night).lerp(overcast,rain*.40);waterU.glint.value=(1-rain)*(.25+.75*state.daylight);
   if(sun){
    sun.intensity=state.sun*(1-rain*.76)+.70*state.night*(1-rain*.55);
    blendColor(sun.color,"tint",state);
    const dir=state.sunDirection[1]>.04?state.sunDirection:state.moonDirection;
    sun.position.set(dir[0]*30,Math.max(12,dir[1]*44),dir[2]*30);
   }
   if(hemisphere){hemisphere.intensity=state.ambient*(1-rain*.18);hemisphere.color.copy(u.horizon.value).lerp(dayLand,state.daylight*.52).lerp(moonFill,state.night*.92);hemisphere.groundColor.copy(dayGround).lerp(moonGround,state.night);}
   state={...state,weather:weather.kind};
  }
  drawRain(rain,player,dt,indoors,reduced);
  return state;
 }};
}
