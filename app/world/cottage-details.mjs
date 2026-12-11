import {markNightEmitter} from "./night-lighting.mjs";
// Decorative joinery and furnishings. All furniture stays within existing footprints.
export function detailCottageWalls({parent,box,w,d,h,warehouse=false,add}){
 const wood=warehouse?0x866448:0x956d48,cream=0xe9d5ab;
 const piece=(side,x,y,z,sx,sy,sz,c)=>{const m=box(parent,x,y,z,sx,sy,sz,c);add(side,m);return m;};
 for(const sign of [-1,1]){
  const side=sign<0?"left":"right",x=sign*(w/2+.125);
  markNightEmitter(piece(side,x,1.66,-.35,.06,.83,1.04,0x739b9c));
  for(const y of [1.20,2.12])piece(side,x+sign*.045,y,-.35,.11,.10,1.24,cream);
  for(const z of [-.93,.23,-.35])piece(side,x+sign*.045,1.66,z,.10,.83,.065,cream);
  piece(side,x+sign*.08,1.16,-.35,.20,.10,1.35,wood);
  for(const z of [-d/2+.12,d/2-.12])piece(side,x,h*.52,z,.12,h*.84,.16,wood);
 }
 const z=-d/2-.125;
 for(const x of [-w*.24,w*.24]){
  markNightEmitter(piece("back",x,1.65,z,.82,.72,.06,0x739b9c));
  for(const y of [1.22,2.08])piece("back",x,y,z-.045,1.02,.10,.10,cream);
  for(const dx of [-.46,0,.46])piece("back",x+dx,1.65,z-.045,.065,.80,.10,cream);
 }
 piece("back",0,h*.81,z,w-.15,.12,.12,wood);
}
export function decorateTable(parent,box,x,y,z,theme){
 const palette=theme==="chef"?0xb46d50:0x658b86;
 box(parent,x,y+.012,z,.55,.024,.36,0xd6c49b);
 box(parent,x-.14,y+.045,z,.23,.042,.23,0xe9e0c5);
 box(parent,x+.15,y+.10,z-.07,.13,.16,.13,palette);
 box(parent,x+.15,y+.183,z-.07,.095,.012,.095,0x77563f);
}
export function detailCabinet(parent,box,x,y,z){
 for(const side of [-1,1])box(parent,x+side*.16,y,z,.10,.055,.06,0xd2ad66);
}
