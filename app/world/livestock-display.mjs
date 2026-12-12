import {rect} from "./rooms.mjs";
// Display animals are decorative meshes: no ownership, production or wallet actions.
export const LIVESTOCK_DISPLAY_PENS=Object.freeze([
 Object.freeze({kind:"poultry",x:-4.55,z:.2,w:3.1,d:3.4}),
 Object.freeze({kind:"cattle",x:4.55,z:.2,w:3.1,d:3.4}),
 Object.freeze({kind:"apiary",x:0,z:-3.65,w:4.1,d:2.55})
]);
export function livestockFootprint(station,scale,x,z,w,d){
 const yaw=station.yaw??0,c=Math.cos(yaw),s=Math.sin(yaw);
 return rect(station.x*scale+c*x+s*z,station.z*scale-s*x+c*z,Math.abs(c)*w+Math.abs(s)*d,Math.abs(s)*w+Math.abs(c)*d);
}
export function buildLivestockDisplays({T,g,station,scale,box,mesh,obstacles}){
 const wood=0x79573b,trim=0xb88c5c,hay=0xc9aa58,cream=0xf6e5bd,red=0xa64e40,water=0x78acb5;
 const ball=(p,x,y,z,sx,sy,sz,c)=>{const m=mesh(p,new T.IcosahedronGeometry(1,0),c,x,y,z);m.scale.set(sx,sy,sz);return m;};
 const group=(p,x,y,z)=>{const m=new T.Group();m.position.set(x,y,z);p.add(m);return m;};
 const animals=[];
 for(const pen of LIVESTOCK_DISPLAY_PENS){
  const {x,z,w,d,kind}=pen,p=group(g,x,0,z);
  box(p,0,.035,0,w,.07,d,kind==="apiary"?0x91a46b:kind==="cattle"?0x8da465:0xbba576);
  for(let i=0;i<7;i++){const a=-w/2+.32+(i%3)*.30,b=d/2-.31-Math.floor(i/3)*.29;const tuft=ball(p,a,.11,b,.13,.09,.16,kind==="poultry"?0xd9bd78:0x718f4d);tuft.rotation.y=i*.8;}
  for(const s of [-1,1]){
   for(const a of [-1,0,1]){box(p,s*w/2,.48,a*d/2,.14,.96,.14,wood);box(p,a*w/2,.48,s*d/2,.14,.96,.14,wood);}
   for(const y of [.31,.72]){box(p,0,y,s*d/2,w,.12,.12,trim);box(p,s*w/2,y,0,.12,.12,d,trim);}
  }
  // Whole demonstration pen is non-walkable, not a live ranch facility.
  obstacles.push(livestockFootprint(station,scale,x,z,w+.16,d+.16));
  if(kind==="apiary"){
   for(const a of [-1.1,0,1.1]){for(const y of [.18,.48,.77])box(p,a,y,0,.65,.27,.63,y===.48?0xc89e55:0xe1be78);box(p,a,.96,0,.79,.13,.77,wood);box(p,a,.36,.34,.22,.055,.12,wood);}
   continue;
  }
  // Trough with a recessed blue surface.
  box(p,0,.19,-d/2+.38,1.06,.37,.50,wood);box(p,0,.385,-d/2+.38,.86,.024,.31,water);
  box(p,-w/2+.37,.22,-d/2+.85,.49,.44,.68,hay);
  for(const a of [-.13,.13])box(p,-w/2+.37+a,.23,-d/2+.85,.035,.46,.70,0x9e7a43);
  const shelter=group(p,0,0,-d/2+.62);for(const a of [-1,1]){box(shelter,a*1.15,.72,0,.12,1.44,.12,wood);box(shelter,a*1.15,.83,-.48,.12,1.66,.12,wood);}
  const cover=box(shelter,0,1.57,-.24,2.55,.12,1.07,0xa46c4c);cover.rotation.x=.16;
  if(kind==="poultry"){
   for(const [i,a] of [-.69,.59].entries()){
    const bird=group(p,a,.07,.35+i*.33);bird.rotation.y=i?-.8:1.2;
    ball(bird,0,.35,0,.34,.28,.26,cream);ball(bird,.22,.58,0,.17,.21,.16,cream);ball(bird,.30,.72,0,.075,.11,.07,red);
    ball(bird,.40,.58,0,.12,.065,.08,0xd5a34e);ball(bird,.29,.62,.13,.035,.04,.025,0x3c3024);
    ball(bird,-.31,.51,0,.22,.11,.14,0xd4b68e).rotation.z=-.6;
    for(const side of [-1,1])box(bird,0,.09,side*.10,.05,.20,.05,0xc79043);
    animals.push({node:bird,yaw:bird.rotation.y,phase:i*1.8});
   }
  }else{
   const cow=group(p,0,.07,.35);cow.rotation.y=.25;
   box(cow,-.15,.78,0,1.35,.71,.76,cream);ball(cow,-.3,.84,.39,.27,.25,.035,0x85583e);
   const head=group(cow,.63,1.04,0);ball(head,0,0,0,.37,.32,.32,cream);ball(head,.29,-.12,0,.21,.17,.25,0xd7a18a);
   for(const s of [-1,1]){ball(head,-.05,.19,s*.32,.14,.09,.16,0x865d41);ball(head,.1,.08,s*.27,.035,.045,.026,0x3c3024);
    for(const a of [-.62,.32]){box(cow,a,.28,s*.24,.18,.52,.18,cream);box(cow,a,.075,s*.24,.21,.15,.21,0x644635);}}
   animals.push({node:head,yaw:0,phase:2.2});
  }
 }
 // Local display animation is bounded; no additional render loop or physics.
 return {pens:LIVESTOCK_DISPLAY_PENS.length,update(t){for(const a of animals)a.node.rotation.y=a.yaw+Math.sin(t*.85+a.phase)*.16;}};
}
