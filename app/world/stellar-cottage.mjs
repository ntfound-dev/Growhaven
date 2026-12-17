import {buildFarmCottage} from './farm-cottage.mjs';
import {insideRoom,doorStep,doorCanClose,doorColliders} from './rooms.mjs';
import {buildFarmerToolRack} from '../professions/farmer/farmer-warehouse-scene.mjs';
import {buildProfessionToolRack} from './profession-tool-scene.mjs';
import {shelfQuantity} from '../chain/stellar-estate-view.mjs';
// Shared geometry only. World inventory already represents warehouse contents;
// no deposit/withdraw or client-created assets are introduced.
export function buildStellarCottage(ctx,station,role){
 const storage=station.id==='warehouse';
 const room=buildFarmCottage({...ctx,v012Mode:false},station.x,station.z,storage?'Warehouse':'Home',storage);
 const {T,box,mesh}=ctx;
 const rack=storage?(role==='Farmer'?buildFarmerToolRack({T,parent:room.furniture,box,mesh}):buildProfessionToolRack({T,parent:room.furniture,box,mesh,role,positions:[[-2.17,.22,-2.05],[-2.17,1.2,-1.35],[2.17,.65,-1.95],[2.17,.2,-.75],[0,.93,-2.06]]})):null;
 const point={id:station.id,facility:station.id,fixture:storage?'storage':'home-care',label:storage?'Inspect warehouse':'Rest, drink or eat',x:room.x,z:room.z+1.45};
 function setView(view){
  if(!storage)return;
  const stock=view?.warehouse.stock??{};
  for(const [key,items] of Object.entries(room.stored))items.forEach((item,i)=>{item.visible=i<shelfQuantity(stock,key);});
  rack?.update(view?.warehouse.tools??[],null);
 }
 function updateDoor(x,z,dt){
  const inside=insideRoom(room,x,z),near=Math.abs(x-room.x)<1.85&&Math.abs(z-room.z-room.front)<2.6;
  room.progress=doorStep(room.progress,near||!doorCanClose(room,x,z),dt);
  room.hinge.rotation.y=room.progress*Math.PI/2;
  room.roof.visible=!(inside||near);
  for(const {side,m} of [...room.walls,...room.foundationSides])m.visible=!inside||side!=='front';
  room.lamp.visible=inside;
  return inside;
 }
 return {g:room.g,colliders:room.colliders,updateDoor,inside:(x,z)=>insideRoom(room,x,z),doorCollision:()=>doorColliders(room),nearest:(x,z)=>insideRoom(room,x,z)&&Math.hypot(x-point.x,z-point.z)<1.3?point:null,setView,effects(){}};
}
