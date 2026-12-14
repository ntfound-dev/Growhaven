// Decoration uses measured footprints and shared scene builders; no game state.
import {estateLandscape,fixtureClear,estateAccessPaths,estateAccessFixture} from "./estate-landscape.mjs";
export function buildEstateDecor({estate,group,box,cyl,roof,rect,obstacles,plane,pathMat,sign,flowers,bench,lamp,crate,barrel,fenceLine,paved,accessPaths=[]}){
 const r=estate.reserve;
 // Future expansion space, not an owned NFT or usable slot.
 paved.push({ax:r.x,az:r.z-r.d/2+.8,bx:r.x,bz:r.z+r.d/2-.8,w:r.w});
 plane(r.x,r.z,r.w,r.d,.013,pathMat);
 for(const side of [-1,1])fenceLine(r.x+side*r.w/2,r.z-r.d/2,r.x+side*r.w/2,r.z+r.d/2);
 fenceLine(r.x-r.w/2,r.z+r.d/2,r.x+r.w/2,r.z+r.d/2);
 sign("Expansion grounds",r.x,r.z+r.d/2,2.6,{timber:true,width:3.8});
 const timber=(x,z)=>{
  const yard=group(x,z);
  for(let i=0;i<3;i++)for(let j=0;j<3-i;j++){const log=cyl(yard,j*.48-i*.12,.28+i*.42,0,.25,.25,3,0x987149,9);log.rotation.x=Math.PI/2;}
  obstacles.push(rect(x,z,2.1,3.2));
 };
 // Outdoor landmarks are scenery only; the existing production and storage
 // controllers remain authoritative. Keep the central paths open.
 const shelter=(x,z,name,color)=>{
  const g=group(x,z);
  box(g,0,.09,0,3.6,.18,2.8,0xc4ab83);
  for(const a of [-1.55,1.55])for(const b of [-1.15,1.15])box(g,a,1.35,b,.18,2.7,.18,0x79563b);
  roof(g,4.0,3.15,2.65,color);
  sign(name,x,z+1.35,2.25,{timber:true,width:2.85});
  // Open front and sides: block only the posts and the rear display.
  for(const a of [-1.55,1.55])for(const b of [-1.15,1.15])obstacles.push(rect(x+a,z+b,.24,.24));
  return g;
 };
 const gardenTable=(x,z)=>{
  const g=group(x,z);
  cyl(g,0,.55,0,.13,.23,1.1,0x79563b,8);
  cyl(g,0,1.08,0,.73,.73,.12,0xd5ad78,12);
  for(const a of [-1.12,1.12]){box(g,a,.45,0,.57,.13,.61,0xa7794b);for(const b of [-.21,.21])box(g,a,.22,b,.11,.44,.11,0x79563b);box(g,a+Math.sign(a)*.24,.77,0,.1,.62,.61,0x79563b);obstacles.push(rect(x+a,z,.65,.68));}
  cyl(g,0,1.22,0,.12,.16,.17,0xd7c4a2,8);
  obstacles.push(rect(x,z,1.5,1.5));
 };
 const teaShelter=(x,z)=>{
  const g=shelter(x,z,"Garden shelter",0xa96d4d);
  box(g,0,.66,-.76,2.55,1.15,.65,0xb18a60);
  box(g,0,1.28,-.76,2.7,.12,.78,0xe5c79c);
  for(const a of [-.65,0,.65]){cyl(g,a,1.43,-.76,.13,.17,.22,0xe9e0c8,8);}
  box(g,-.85,1.53,-.76,.55,.42,.43,0x59696b);box(g,-.85,1.8,-.76,.45,.13,.35,0x59696b);
  obstacles.push(rect(x,z-.76,2.7,.8));
 };
 const timberShelter=(x,z)=>{
  const g=shelter(x,z,"Timber yard",0x75866a);
  for(let i=0;i<3;i++)for(let j=0;j<2;j++){const log=cyl(g,-.67+j*.6,.34+i*.42,-.52,.22,.22,1.8,0xa47a4c,8);log.rotation.x=Math.PI/2;}
  obstacles.push(rect(x-.3,z-.52,1.5,1.85));
  box(g,1.15,.65,0,.72,1.1,1.05,0x9f774f);
  box(g,1.15,1.24,0,.84,.12,1.15,0xc7a676);
  const blade=cyl(g,1.15,1.38,0,.27,.27,.065,0x7b898a,12);blade.rotation.x=Math.PI/2;
  obstacles.push(rect(x+1.15,z,.84,1.15));
 };
 const displayShelter=(x,z)=>{
  const g=shelter(x,z,"Craft display",0x677e88);
  for(const a of [-1.05,1.05])box(g,a,.9,-.75,.12,1.8,.65,0x79563b);
  for(const y of [.3,.88,1.45])box(g,0,y,-.75,2.25,.12,.65,0xb68e61);
  for(const a of [-.7,0,.7])box(g,a,1.15,-.75,.34,.36,.4,0xc3a57e);
  obstacles.push(rect(x,z-.75,2.3,.72));
 };
 const forgeShelter=(x,z)=>{
  const g=shelter(x,z,"Iron forge",0x8c6550);
  box(g,-.65,.53,-.65,1.18,1.06,.95,0x81766a);
  box(g,-.65,1.09,-.65,1.05,.12,.84,0x343a3a);
  box(g,-.65,1.18,-.65,.66,.08,.55,0xd48043);
  box(g,-.95,1.86,-1.02,.44,1.48,.44,0x81766a);
  box(g,.65,.42,-.45,.58,.84,.58,0x966b48);
  box(g,.65,.96,-.45,1.05,.23,.43,0x515d60);
  obstacles.push(rect(x-.65,z-.65,1.2,1.0),rect(x+.65,z-.45,1.05,.65));
 };
 const stockShelter=(x,z,name,color)=>{
  const g=shelter(x,z,name,color);
  for(const a of [-1.05,1.05])box(g,a,.9,-.72,.13,1.8,.68,0x79563b);
  for(const y of [.25,.85,1.45])box(g,0,y,-.72,2.28,.13,.75,0xb68e61);
  for(const a of [-.65,0,.65]){box(g,a,.52,-.72,.48,.4,.55,0xa7794b);box(g,a,1.08,-.72,.45,.32,.5,0xc4a476);}
  obstacles.push(rect(x,z-.72,2.4,.8));
 };
 const pantryShelter=(x,z)=>stockShelter(x,z,"Pantry",0xa96d4d);
 const warehouseShelter=(x,z)=>stockShelter(x,z,"Material warehouse",0x75866a);
 const recipeWell=(x,z)=>{
  const g=group(x,z);
  cyl(g,0,.4,0,.85,.94,.8,0xb5aa98,12);
  cyl(g,0,.82,0,.65,.65,.05,0x729ca3,12);
  for(const a of [-.87,.87])box(g,a,1.35,0,.13,2.7,.13,0x79563b);
  roof(g,2.25,1.65,2.55,0xa96d4d);
  box(g,0,1.85,0,1.85,.13,.13,0x79563b);
  cyl(g,.28,1.4,0,.17,.13,.3,0xa9875e,8);
  sign("Recipe water",x,z+1,2.1,{timber:true,width:2.6});
  obstacles.push(rect(x,z,1.95,1.8));
 };
 const draw={flowers,bench,lamp,crate,barrel,timber,gardenTable,teaShelter,timberShelter,displayShelter,forgeShelter,recipeWell,pantryShelter,warehouseShelter},placed=[];
 const candidates=estateLandscape(estate.role);
 const place=item=>{
  if(!fixtureClear(item,paved,obstacles))return;
  draw[item.kind](item.x,item.z,...item.args);placed.push(item);
 };
 // Build usable landmarks first, then reserve access lanes before scenery.
 candidates.filter(estateAccessFixture).forEach(place);
 for(const path of estateAccessPaths(estate,placed)){
  paved.push(path);accessPaths.push(path);
 }
 candidates.filter(item=>!estateAccessFixture(item)).forEach(place);
 return placed;
}
