import {markNightEmitter} from "./night-lighting.mjs";
import {detailCottageWalls,decorateTable,detailCabinet} from "./cottage-details.mjs";
// Private cottage interior, uses existing collision geometry and scene helpers.
import {estateHomeRoom} from "./profession-estates.mjs";
import {HOME_FURNITURE} from "./estate-home-motion.mjs";
import {roomWalls} from "./rooms.mjs";
export function buildEstateHome({station,g,box,roof,rect,obstacles,chef}){
 const h=estateHomeRoom(station),{x,z,w,d,front,doorW}=h,wood=0x805a3a,cream=0xe7d8b7,trim=0xb58b5d,walls=[];
 const wall=(a,b,c,ww,hh,dd)=>{const m=box(g,a,b,c,ww,hh,dd,cream);walls.push(m);return m;};
 box(g,0,.05,0,w,.1,d,0xb38e65);
 for(let i=0;i<14;i++)box(g,-w/2+(i+.5)*w/14,.11,0,w/14-.025,.025,d-.12,i%2?0xc49d73:0xc9a77d);
 wall(0,1.35,-d/2,w,2.7,.22);for(const side of [-1,1]){wall(side*w/2,1.35,0,.22,2.7,d);wall(side*(doorW/2+(w-doorW)/4),1.35,front,(w-doorW)/2,2.7,.22);}
 wall(0,2.5,front,doorW,.4,.23);
 const top=roof(g,w+.7,d+.7,2.75,chef?0xa87554:0x596c79),ceiling=box(g,0,2.7,0,w,.12,d,wood);
 obstacles.push(...roomWalls(h));
 const furniture=(cx,cz,cw,cd)=>obstacles.push(rect(x+cx,z+cz,cw,cd));
 // Bed with headboard, linens and a clear aisle.
 box(g,HOME_FURNITURE.bed.x,.29,HOME_FURNITURE.bed.z,1.5,.42,2.25,wood);box(g,-1.9,.57,-1.25,1.38,.2,2.12,0xf1e5c8);box(g,-1.9,.69,-1.02,1.35,.09,1.55,chef?0xc48060:0x68878a);box(g,-1.9,.73,-2.03,1.08,.15,.46,0xfff3df);box(g,-1.9,.82,-2.37,1.58,1.1,.13,wood);furniture(-1.9,-1.25,1.6,2.3);
 const seam=chef?0xe8bb9d:0xa9c5bf;for(const x of [-2.35,-1.9,-1.45])box(g,x,.742,-1.02,.025,.014,1.45,seam);for(const z of [-1.48,-1.02,-.56])box(g,-1.9,.742,z,1.29,.014,.025,seam);
 // Dining table and seats. Actual needs recovery is handled by World actions.
 for(const a of [-.53,.53])for(const b of [-.38,.38])box(g,1.72+a,.39,.7+b,.1,.78,.1,wood);
 box(g,HOME_FURNITURE.table.x,.84,HOME_FURNITURE.table.z,1.35,.14,1.05,trim);furniture(1.72,.7,1.35,1.05);
 for(const b of [-.98,.98]){const seat=box(g,1.72,.44,.7+b,.56,.12,.56,trim);seat.userData.homeSeatId="home-chair-"+Math.sign(b);const back=box(g,1.72,.75,.7+b+Math.sign(b)*.23,.56,.58,.1,wood);back.userData.homeSeatId=seat.userData.homeSeatId;furniture(1.72,.7+b,.64,.62);}
 box(g,2.55,.69,-1.85,1.1,1.38,.8,wood);box(g,2.55,1.41,-1.85,1.2,.1,.9,trim);furniture(2.55,-1.85,1.2,.9);
 for(const a of [-2.3,2.3]){markNightEmitter(box(g,a,1.74,2.89,1.2,.85,.04,0x8cb0ae));box(g,a,1.74,2.86,.06,.85,.05,cream);}
 box(g,0,.13,1.5,1.2,.035,1.9,chef?0xc79d76:0x9ca898);
 decorateTable(g,box,HOME_FURNITURE.table.x,.91,HOME_FURNITURE.table.z,chef?"chef":"craft");
 detailCabinet(g,box,2.55,1.0,-1.42);
 for(const side of [-1,1]){box(g,side*(doorW/2+.36),2.08,front+.20,.20,.32,.17,wood);markNightEmitter(box(g,side*(doorW/2+.36),2.08,front+.30,.12,.20,.07,0xe8c280),"porch");}
 box(g,0,2.52,-.4,.34,.12,.34,wood);markNightEmitter(box(g,0,2.40,-.4,.23,.15,.23,0xe8c280),"interior");
 detailCottageWalls({parent:g,box,w,d,h:2.7,add:(_side,m)=>walls.push(m)});
 return {id:"home",h,top,ceiling,walls,exterior:[],fadeMeshes:[]};
}
