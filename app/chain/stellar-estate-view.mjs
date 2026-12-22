import {estateDefinition,ESTATE_SCALE} from '../world/profession-estates.mjs';
import {cityRoom} from '../village/village-layout.mjs';
import {projectStellarApiary} from './stellar-apiary-view.mjs';
// Pure presentation. No persisted game state and no optimistic asset ownership.
export function projectStellarEstate(player){
 if(!player||player.role?.[0]!=='Selected'||player.starter?.[0]!=='Claimed')return null;
 const role=player.role[1]?.[0];if(!['Farmer','Rancher','Chef','Craftsman'].includes(role))return null;
 const gender=player.gender?.[0]==='Female'?'female':'male';
 const integer=v=>Number.isSafeInteger(v)&&v>=0?v:0;
 const crop=player.crop?.[0]==='Active'?player.crop[1]:null;
 const warehouse=warehouseView(player);
 const animals=Object.entries(player.animals??{}).filter(([slot,a])=>/^\d+$/.test(slot)&&['hen','cow'].includes(a?.kind)).map(([slot,a])=>({slot:Number(slot),id:integer(player.animal_nfts?.[slot]),kind:a.kind,health:integer(a.health),hunger:integer(a.hunger),thirst:integer(a.thirst),fed:Number(a.fed_until??0),watered:Number(a.watered_until??0),ready:Number(a.ready??0),sick:a.sick===true}));
 return {role,gender,warehouse,username:player.username,property:integer(player.property_nft),coin:integer(player.coin),energy:integer(player.energy),food:integer(player.satiety),water:integer(player.hydration),mood:integer(player.happiness),crop:crop&&typeof crop.item==='string'?{item:crop.item,started:Number(crop.started),ready:Number(crop.ready),watered:crop.watered===true}:null,animals,apiary:projectStellarApiary(player.apiary),henWater:integer(player.workshop?.hen_water),cowWater:integer(player.workshop?.cow_water),jobs:Object.entries(player.jobs??{}).map(([slot,j])=>({slot:Number(slot),item:j.item,ready:Number(j.ready)})),stock:Object.fromEntries(Object.entries(player.inventory??{}).filter(([k,v])=>Number.isSafeInteger(v)&&v>0))};
}
export function cropStage(crop,now){return !crop?0:Math.max(.12,Math.min(1,(now-crop.started)/Math.max(1,crop.ready-crop.started)));}
// Canonical profession estate positions and road network. Extra Stellar storage
// and equipment remain in the reserve area until their outdoor models are migrated.
export function canonicalStellarEstate(groups){
 const role=groups.some(g=>g.id==='cafe')?'chef':groups.some(g=>g.id==='workshop')?'craftsman':null;
 const def=role&&estateDefinition(role);if(!def)return null;
 const home=def.stations.find(s=>s.home),main=def.stations.find(s=>s.id===def.facility),portal=def.stations.find(s=>s.portal);
 const room=cityRoom(main,ESTATE_SCALE),lot=(id,x,z,w,d)=>({...groups.find(g=>g.id===id),id,x,z,w,d,approachX:x,approachZ:z+d/2+1});
 const stations=[lot('home',home.x*ESTATE_SCALE,home.z*ESTATE_SCALE,6.2,5.6),lot(role==='chef'?'cafe':'workshop',room.x,room.z,room.w,room.d),lot('warehouse',def.reserve.x,def.reserve.z,6.2,5.6),lot('equipment',-13,15,5.6,4.8),
 {id:'visit-village',label:'Village Gate',x:portal.x*ESTATE_SCALE,z:portal.z*ESTATE_SCALE,w:4,d:1,approachX:0,approachZ:portal.z*ESTATE_SCALE-1.5}];
 const roads=[...def.roads,{ax:0,az:19,bx:13,bz:19,w:2.6},{ax:0,az:19,bx:-13,bz:19,w:2.6}];
 return {stations,roads,spawn:def.spawn};
}
export function estateStations(groups){
 const canonical=canonicalStellarEstate(groups);if(canonical)return canonical.stations;
 // A broad avenue and two rows of landmark lots. All approaches lie outside footprints.
 const kitchen=groups.some(g=>g.id==='cafe'),workshop=groups.some(g=>g.id==='workshop');
 const lots=groups.filter(g=>!kitchen||!['prep','stove','oven','drinks','pantry'].includes(g.id));
 // Chef's appliances share one real kitchen. Larger rooms require wider spacing.
 return lots.map((g,i)=>{const x=i%2===0?-10:10,z=Math.floor(i/2)*(kitchen||workshop?15:10)-(kitchen||workshop?24:25),w=g.id==='cafe'?12:g.id==='workshop'?10.6:g.id==='market'?10.4:['home','warehouse'].includes(g.id)?6.2:g.id==='quests'?4:5.6,d=g.id==='cafe'?11.2:g.id==='workshop'?9.2:g.id==='market'?8.2:['home','warehouse'].includes(g.id)?5.6:g.id==='quests'?2:4.8;return {...g,x,z,w,d,approachX:x,approachZ:z+d/2+1};});
}
export function nearestEstateFacility(stations,x,z){return stations.map(s=>({s,d:Math.hypot(x-s.approachX,z-s.approachZ)})).filter(v=>v.d<2.4).sort((a,b)=>a.d-b.d)[0]?.s??null;}

// Find a walkable path in the same collision footprint as the 3D estate.
// Only directions are rendered; selecting a destination never changes player position.
export function estateRoute(stations,position,destination,obstacles=[]){
 const target=stations.find(s=>s.id===destination);if(!target)return [];
 const free=(x,z)=>x>=-19&&x<=19&&z>=-31&&z<=31&&!stations.some(s=>Math.abs(x-s.x)<s.w/2+.64&&Math.abs(z-s.z)<s.d/2+.59)&&!obstacles.some(r=>{const qx=Math.max(r.minX,Math.min(x,r.maxX)),qz=Math.max(r.minZ,Math.min(z,r.maxZ));return (x-qx)**2+(z-qz)**2<.44**2;});
 const sx=Math.round(position.x),sz=Math.round(position.z),tx=Math.round(target.approachX),tz=Math.round(target.approachZ);
 const key=(x,z)=>x+','+z;
 const begin=key(sx,sz),end=key(tx,tz),queue=[[sx,sz]],parents=new Map([[begin,null]]);
 if(!free(tx,tz))return [];
 for(let i=0;i<queue.length;i++){
  const [x,z]=queue[i],here=key(x,z);if(here===end)break;
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const nx=x+dx,nz=z+dz,k=key(nx,nz);
   if(!parents.has(k)&&[.25,.5,.75,1].every(f=>free(x+dx*f,z+dz*f))){parents.set(k,here);queue.push([nx,nz]);}
  }
 }
 if(!parents.has(end))return [];
 const path=[];for(let k=end;k!==null;k=parents.get(k)){const [x,z]=k.split(',').map(Number);path.push({x,z});}
 path.reverse();path[0]={x:position.x,z:position.z};return path;
}
export function stellarHud(view){
 if(!view)return [];
 const sum=keys=>keys.reduce((n,k)=>n+(view.stock[k]??0),0);
 const common=[['Coin',view.coin],['Energy',view.energy],['Food',view.food],['Water',view.water],['Mood',view.mood]];
 const resources=({Farmer:[['Seeds',Object.entries(view.stock).filter(([k])=>k==='seed'||k.endsWith('Seed')).reduce((n,[,v])=>n+v,0)],['Harvest',sum(['wheat','corn','vegetables','tomato','cabbage','carrot','lettuce','bellPepper','pumpkin','herbal','coffee','grass','flower','fiber'])]],Rancher:[['Animals',view.animals.length],['Eggs',sum(['eggs'])],['Milk',sum(['milk'])],['Hives',view.apiary.hives.length],['Colonies',view.apiary.colonies.length]],Chef:[['Meals',sum(['bread','breakfast','soup','pancake','omelette','tomatoSoup','cabbageRolls','carrotSoup','gardenSalad','stuffedPepper','pumpkinPie','cornSoup','pizza','sandwich'])],['Jobs',view.jobs.length]],Craftsman:[['Materials',sum(['wood','stone','ironOre','leather','fiber','plank','ironIngot','cloth','leatherStrap'])],['Jobs',view.jobs.length]]})[view.role]??[];
 return [...common,...resources];
}

// Receipt presentation is deliberately separate from transaction preparation.
// Missing arguments (e.g. recovery after reload) never invent a specific work animation.
export function stellarWorkMotion(operation,args=[]){
 const kind=args[0],item=args[1];
 if(operation==='crop_action'||operation==='field_action'){const care=operation==='field_action'?args[1]:kind;return ['Plant','Water','Fertilize','Harvest','Spray','Treat','HarvestStraw'].includes(care)?{facility:'field',kind:care.toLowerCase()}:null;}
 if(operation==='animal_action')return ['Water','Feed','Collect','Manure','Clean','Treat'].includes(item)?{facility:'barn',kind:'animal-'+item.toLowerCase(),care:item,animalSlot:Number(kind)}:null;
 if(operation==='bee_action'&&['Feed','Honey','Wax','Water','Supplement','Clean','Smoke','Treat','Queen'].includes(item))return {facility:'apiary',kind:'bee-'+item.toLowerCase(),colony:Number(kind)};
 if(operation==='start_job'){
  if(['bread','breakfast','pancake','pumpkinPie','pizza'].includes(item))return {facility:'oven',kind:'bake',prop:'cafe'};
  if(['omelette','gardenSalad','sandwich'].includes(item))return {facility:'prep',kind:'chop',prop:'cafe'};
  if(['mineralWater','freshMilk','carrotJuice','tomatoJuice','vegetableSmoothie','pumpkinMilkshake','coffeeDrink','honeyDrink'].includes(item))return {facility:'drinks',kind:'brew',prop:'cafe'};
  if(['soup','tomatoSoup','cabbageRolls','carrotSoup','stuffedPepper','cornSoup','cornMilk','herbalTea'].includes(item))return {facility:'stove',kind:'cook',prop:'cafe',slot:0};
  if(item==='ironIngot')return {facility:'workshop',kind:'forge',prop:'workshop'};
  if(['plank','fence','furniture','cafeTable'].includes(item))return {facility:'workshop',kind:'saw',id:'saw',prop:'workshop'};
  if(['parts','cloth','leatherStrap','henTrough','cowTrough'].includes(item))return {facility:'workshop',kind:'hammer',prop:'workshop'};
 }
 if(operation==='craft_equipment'||operation==='repair_equipment')return {facility:'workshop',kind:'hammer',prop:'workshop'};
 if(operation==='gather_kitchen_water')return {facility:'drinks',kind:'wash',prop:'cafe'};
 return null;
}

export function interiorFacility(point,room){
 if(!point)return null;
 if(room==='workshop')return {...point,facility:'workshop',fixture:point.id.replace(/^workshop-/,'')};
 const kind=point.kind,facility=({cook:'stove',bake:'oven',chop:'prep',brew:'drinks',wash:'drinks',fridge:'pantry',stock:'pantry',serve:'cafe',sit:'cafe'})[kind];
 return facility?{...point,facility,fixture:point.id}:null;
}

// Same capacity accounting as World::check_capacity, including reserved deliveries and barter refunds.
export function warehouseView(player){
 const uint=v=>Number.isSafeInteger(v)&&v>=0?v:0;
 const stock=Object.fromEntries(Object.entries(player?.inventory??{}).filter(([,n])=>uint(n)>0));
 const used=Object.values(stock).reduce((a,b)=>a+b,0),reserved=uint(player?.order_reserved)+uint(player?.barter_locked),capacity=uint(player?.warehouse);
 const tools=Object.entries(player?.tool_nfts??{}).filter(([,id])=>uint(id)>0).map(([kind,id])=>({kind,id,uses:uint(player?.tool_charges?.[kind])}));
 return {stock,used,reserved,capacity,available:Math.max(0,capacity-used-reserved),tools};
}
// Map shared Gno shelf model names to Stellar inventory symbols, not a second inventory.
export function shelfQuantity(stock,key){
 const names={seeds:'seed',pepper:'bellPepper',pepperSeeds:'bellPepperSeed'};
 return stock[names[key]??(key.endsWith('Seeds')?key.slice(0,-1):key)]??0;
}

// Shared village landmarks are independent of the player's permanent profession.
export function stellarVillageStations(groups){
 const layout=[['market',-10,-10,10.4,8.2],['orders',10,-10,7,5.6],['assets',-10,6,7,5.6],['quests',10,6,5,3]];
 return [...layout.map(([id,x,z,w,d])=>{const g=groups.find(g=>g.id===id);if(!g)throw Error('Missing public facility');return {...g,x,z,w,d,approachX:x,approachZ:z+d/2+1};}),{id:'return-estate',label:'Return to workplace',x:0,z:-25,w:4,d:1,approachX:0,approachZ:-23.5}];
}
