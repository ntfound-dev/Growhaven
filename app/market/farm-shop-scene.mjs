// Local farm and earlier-world shop presentation; no transaction handling.
export function createFarmShopScene({T,group,box,ball,mesh,eggModel,networkMode,fullMode}){
 const merchants=[];
 function shopSign(node,label,sub,color){
  const c=document.createElement("canvas");c.width=512;c.height=128;const ctx=c.getContext("2d");
  ctx.fillStyle=color;ctx.fillRect(0,0,512,128);ctx.strokeStyle="#e9d7ac";ctx.lineWidth=5;ctx.strokeRect(9,9,494,110);
  ctx.textAlign="center";ctx.fillStyle="#fff4d9";ctx.font="bold 39px Georgia";ctx.shadowColor="#22180f66";ctx.shadowOffsetY=2;ctx.fillText(label,256,55,460);ctx.shadowOffsetY=0;ctx.font="600 19px Georgia";ctx.fillText(sub,256,91);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const sign=new T.Mesh(new T.PlaneGeometry(3.65,.88),new T.MeshBasicMaterial({map:tex}));sign.rotation.y=Math.PI;sign.position.set(0,2.58,-1.58);node.add(sign);
 }
 function crate(node,x,y,z,kind){
  box(node,x,y+.14,z,.66,.28,.56,0x95683e);
  for(const s of [-1,1]){box(node,x+s*.31,y+.21,z,.055,.33,.57,0xc6a171);box(node,x,y+.21,z+s*.26,.66,.33,.055,0xc6a171)}
  if(kind==="wheat")for(let k=0;k<5;k++){const xx=x-.22+k*.11;const stem=box(node,xx,y+.42,z,.025,.30,.025,0xb29a47);stem.rotation.z=(k-2)*.12;mesh(node,new T.CapsuleGeometry(.045,.13,2,5),0xe2bc58,xx,y+.62,z)}
  else for(let k=0;k<5;k++){const b=ball(node,x-.20+k*.10,y+.35,z+(k%2)*.10,.085,kind==="seed"?0xcab182:0xb49d69);b.scale.set(.82,1.2,.85)}
 }
 function sack(node,x,y,z,shade){const b=ball(node,x,y+.24,z,.30,shade);b.scale.set(.83,1.05,.70);mesh(node,new T.CylinderGeometry(.095,.13,.12,7),shade,x,y+.51,z);box(node,x,y+.48,z,.24,.035,.23,0x8e6c41)}
 function createShop(s){
  const n=group(s.x,s.z),seed=s.id==="seed",accent=seed?0x547b58:0xb76b42,trim=seed?0x819a65:0xd9a15f;
  box(n,0,.055,0,s.w,.11,s.d,0xab875b);
  for(let i=0;i<10;i++)box(n,-2.0+i*.44,.115,0,.43,.035,2.94,i%2?0xc9ac79:0xbfa06b);
  box(n,0,1.23,1.36,4.2,2.28,.19,0xdac296);
  for(let i=0;i<7;i++)box(n,0,.25+i*.31,1.23,4.0,.025,.025,0xb79a67);
  for(const x of [-2.04,2.04]){for(const z of [-1.36,1.36]){box(n,x,1.54,z,.19,3.02,.19,0x77563b);box(n,x,.25,z,.30,.40,.30,0x9e8056)}
   box(n,x,.77,.60,.16,1.35,1.55,0xb89a65);
   const brace=box(n,x,2.47,-1.05,.13,.65,.13,0x77563b);brace.rotation.x=.62;
  }
  box(n,0,2.96,0,4.48,.18,3.14,0x74513b);
  for(let i=0;i<8;i++){const tile=box(n,-2.0+i*.57,3.18,-.50,.56,.14,2.36,i%2?accent:0xe5d5ad);tile.rotation.x=.14;box(n,-2.0+i*.57,3.04,-1.66,.56,.26,.11,i%2?accent:0xe5d5ad)}
  for(const k of [-1,1]){const roof=box(n,k*1.17,3.22,.75,2.46,.16,1.66,accent);roof.rotation.z=-k*.18}
  box(n,0,3.47,.75,.15,.14,1.72,0x79543a);
  box(n,0,.63,-.97,3.76,1.04,.75,0x916944);
  for(let i=0;i<8;i++)box(n,-1.65+i*.47,.64,-1.36,.43,.83,.035,i%2?0xb68a55:0xae8050);
  box(n,0,1.18,-.97,3.92,.15,.89,0xd6b686);
  box(n,0,.37,-1.4,3.87,.10,.08,0x765236);
  shopSign(n,seed?"SEED & SUPPLY":"HARVEST EXCHANGE",networkMode?(seed?"WHEAT SEEDS":"WHEAT PRODUCE"):(seed?"8 SEED VARIETIES":"FRESH CROPS & MILK"),seed?"#426e50":"#914f32");
  for(const y of [.66,1.27,1.89])box(n,-1.28,y,1.01,1.28,.10,.58,0x9e7748);
  for(let i=0;i<3;i++){if(seed){sack(n,-1.68+i*.42,.72,1.01,0xcdb58a);crate(n,-1.28,1.33,1.01,"seed")}
  else {crate(n,-1.28,.72+i*.61,1.01,"wheat")}}
  crate(n,-1.39,1.26,-.98,seed?"seed":"wheat");crate(n,-.58,1.26,-.98,seed?"seed":"wheat");
  for(let j=0;j<3;j++){const v=ball(n,.12+j*.22,1.38,-1.04,.09,[0xd95b43,0x82ac5d,0xe89b42][j]);v.scale.set(.8,1,.8)}
  if(seed){sack(n,1.38,1.26,-.95,0xc7ad7f);sack(n,.83,1.26,-.95,0xd3be96)}
  else{crate(n,1.24,1.26,-.95,"wheat");sack(n,1.4,.13,.80,0xc6ae83)}
  // Merchant behind the counter, with a subtle idle animation.
  const npc=new T.Group();n.add(npc);npc.position.set(.55,0,.12);npc.rotation.y=Math.PI;
  box(npc,0,.90,0,.61,.72,.40,trim);ball(npc,0,1.46,0,.30,0xe0ae83);
  for(const x of [-.15,.15])box(npc,x,.34,0,.22,.54,.24,0x594c3d);
  for(const x of [-.40,.40]){
   const arm=new T.Group();npc.add(arm);arm.position.set(x,1.12,0);
   box(arm,0,-.25,0,.19,.55,.21,0xd6a17a);
   if(x>0)npc.userData.wave=arm;
  }
  for(const x of [-.11,.11])ball(npc,x,1.49,.265,.028,0x413b2f);
  mesh(npc,new T.CylinderGeometry(.39,.39,.075,12),seed?0xbca46d:0x986b45,0,1.64,0);
  mesh(npc,new T.CylinderGeometry(.25,.31,.22,12),seed?0xd0b779:0xb58557,0,1.77,0);
  merchants.push(npc);
  const lantern=box(n,-1.93,2.04,-1.4,.20,.29,.20,0x6b5438);
  const glass=new T.Mesh(new T.BoxGeometry(.14,.19,.14),new T.MeshStandardMaterial({color:0xffcf78,emissive:0xffbb66,emissiveIntensity:.45}));glass.position.set(-1.93,2.04,-1.51);n.add(glass);
 }
 function createToolShed(s){
  const n=group(s.x,s.z);
  box(n,0,.06,0,4.4,.12,3,0xa78a63);
  for(let i=0;i<9;i++)box(n,-1.96+i*.49,.13,0,.48,.035,2.96,i%2?0xbda07a:0xc9aa7c);
  for(let i=0;i<9;i++)box(n,0,.29+i*.29,1.36,4.2,.28,.16,i%2?0xb48c60:0xc29b6c);
  for(const x of [-2.02,2.02]){for(const z of [-1.35,1.35])box(n,x,1.49,z,.22,2.98,.22,0x72533c);box(n,x,.78,.30,.17,1.25,2.05,0x98734e)}
  for(const sign of [-1,1]){
   const roof=box(n,sign*1.13,3.00,0,2.57,.19,3.40,0x596b68);roof.rotation.z=-sign*.29;
   for(let k=0;k<6;k++){const u=.18+k*.39,edge=box(n,sign*u,3.40-u*.29,0,.055,.06,3.42,0x83918b);edge.rotation.z=-sign*.29}
  }
  box(n,0,3.42,0,.17,.17,3.46,0x5c5041);
  box(n,0,2.47,-1.39,4.23,.22,.20,0x76543b);
  shopSign(n,fullMode?"CRAFTSMAN WORKSHOP":"THE TOOL SHED",fullMode?"TOOLS · FURNITURE":networkMode?"LOCAL FARM ONLY":"FARM GEAR  •  WORKSHOP","#555f50");
  box(n,0,.60,-.95,3.75,1.0,.72,0x966d46);box(n,0,1.15,-.95,3.94,.16,.86,0xcda875);
  for(let i=0;i<8;i++)box(n,-1.63+i*.46,.62,-1.33,.42,.86,.035,i%2?0xaa8156:0xb58d60);
  // Tool rack: actual hoe, axe, sickle silhouettes, a can and milk pail.
  box(n,-.83,1.78,1.18,2.18,.14,.13,0x75533a);
  for(let i=0;i<3;i++){
   const x=-1.64+i*.7;box(n,x,1.42,1.05,.075,1.22,.075,0x886443);
   if(i===0)box(n,x+.12,2.02,1.05,.39,.13,.10,0x9da7a2);
   if(i===1){const blade=box(n,x+.13,1.96,1.05,.32,.28,.10,0xaeb6b0);blade.rotation.z=-.18}
   if(i===2){const blade=mesh(n,new T.TorusGeometry(.22,.047,5,14,Math.PI*1.15),0xb7c1ba,x+.06,2.0,1.05);blade.rotation.z=.4}
  }
  const pail=mesh(n,new T.CylinderGeometry(.21,.16,.32,10),0x9caaa6,-1.30,1.38,-.95);const handle=mesh(n,new T.TorusGeometry(.19,.025,5,12,Math.PI),0x677775,-1.30,1.53,-.95);
  box(n,1.15,1.43,-.97,.49,.40,.36,0x709995);const spout=box(n,1.49,1.52,-.97,.43,.09,.09,0x709995);spout.rotation.z=.32;
  sack(n,1.55,.14,.92,0xcdb58a);crate(n,-1.52,.14,.82,"seed");
  const npc=new T.Group();n.add(npc);npc.position.set(.45,0,.1);npc.rotation.y=Math.PI;box(npc,0,.9,0,.61,.72,.4,0x697e70);box(npc,0,.86,.21,.43,.55,.045,0x9e7651);ball(npc,0,1.46,0,.30,0xe0ae83);for(const x of [-.15,.15])box(npc,x,.34,0,.22,.54,.24,0x594c3d);for(const x of [-.4,.4])box(npc,x,.87,0,.19,.55,.21,0xd6a17a);for(const x of [-.11,.11])ball(npc,x,1.49,.265,.028,0x413b2f);mesh(npc,new T.CylinderGeometry(.30,.34,.14,12),0x765b43,0,1.68,0);merchants.push(npc);
 }
 function createVillageShop(s){
  const cafe=s.id==="cafe",node=group(s.x,s.z),accent=cafe?0x9b5543:0xc39452;
  box(node,0,.06,0,4.4,.12,3,0xb49a71);
  box(node,0,1.35,1.35,4.2,2.48,.2,cafe?0xedd8ae:0xc7a16b);
  for(const x of [-2.05,2.05]){for(const z of [-1.35,1.35])box(node,x,1.48,z,.20,2.96,.20,0x79573b);box(node,x,.7,.7,.16,1.2,1.4,0xb68f5f)}
  for(const side of [-1,1]){const roof=box(node,side*1.14,3.05,0,2.55,.19,3.35,accent);roof.rotation.z=-side*.30}
  box(node,0,3.45,0,.17,.16,3.4,0x74513b);
  for(let i=0;i<8;i++){const a=box(node,-1.96+i*.56,2.62,-1.53,.56,.10,.91,i%2?accent:0xead9b5);a.rotation.x=.20}
  shopSign(node,cafe?(fullMode?"CHEF KITCHEN":"THE FARM KITCHEN"):(fullMode?"RANCHER STATION":"EGG & POULTRY"),fullMode?(cafe?"MEALS · RECIPES":"ANIMAL PRODUCTION"):networkMode?"LOCAL FARM ONLY":cafe?"FRESH BREAD & STEW":"FRESH EGGS & FEED",cafe?"#8d4939":"#816239");
  box(node,0,.6,-.95,3.75,1,.72,0x986e45);box(node,0,1.15,-.95,3.94,.16,.86,0xd2b27e);
  for(let i=0;i<8;i++)box(node,-1.65+i*.47,.63,-1.33,.43,.83,.035,i%2?0xb58c5b:0xa77b4d);
  if(cafe){
   for(let i=0;i<4;i++){const loaf=ball(node,-1.45+i*.34,1.29,-.97,.20,0xd8a05a);loaf.scale.set(1.1,.58,.78);for(let k=0;k<2;k++)box(node,-1.50+i*.34+k*.10,1.40,-.97,.026,.018,.12,0xf1cc89)}
   const pot=mesh(node,new T.CylinderGeometry(.29,.24,.28,12),0x66716a,.95,1.39,-.97);mesh(node,new T.CylinderGeometry(.30,.30,.05,12),0x9da79b,.95,1.56,-.97);ball(node,.95,1.63,-.97,.065,0x64543e);
   box(node,1.35,1.8,1.18,1.12,.12,.42,0x9c734a);for(let i=0;i<3;i++){const bowl=mesh(node,new T.CylinderGeometry(.15,.08,.12,10),0xe2c59a,1.03+i*.32,1.91,1.16)}
  }else{
   for(let j=0;j<2;j++){box(node,-1.25+j*.80,1.26,-.97,.70,.12,.48,0x987343);for(let i=0;i<6;i++)eggModel(node,-1.47+j*.80+(i%3)*.20,1.42,-1.07+Math.floor(i/3)*.19)}
   sack(node,1.25,1.25,-.95,0xd7ba85);sack(node,1.52,.13,.85,0xc7a776);
  }
  const npc=new T.Group();node.add(npc);npc.position.set(.45,0,.12);npc.rotation.y=Math.PI;box(npc,0,.9,0,.61,.72,.4,cafe?0x9d5e4f:0x7f925f);box(npc,0,.86,.22,.42,.55,.045,0xe7d5b6);ball(npc,0,1.46,0,.30,0xdfae86);for(const x of [-.15,.15])box(npc,x,.34,0,.22,.54,.24,0x594c3d);for(const x of [-.4,.4])box(npc,x,.87,0,.19,.55,.21,0xd6a17a);for(const x of [-.11,.11])ball(npc,x,1.49,.265,.028,0x413b2f);mesh(npc,new T.CylinderGeometry(.34,.35,.13,12),cafe?0xf3e8d0:0xc4a16c,0,1.73,0);merchants.push(npc);
 }
 return {merchants,createShop,createToolShed,createVillageShop};
}
