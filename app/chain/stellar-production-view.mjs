import {chefWorkstation} from '../professions/chef/chef-workstations.mjs';
import {workshopStationId} from '../professions/craftsman/workshop-scene.mjs';
import {craftsmanRecipes} from './production-v012-catalog.mjs';
// Presentation from confirmed Player; ledger simulation remains authoritative.
const human=s=>String(s).replace(/([a-z])([A-Z])/g,'$1 $2');
const slotKey=s=>/^\d+$/.test(s)&&Number.isSafeInteger(Number(s))&&Number(s)<=4294967295;
const nftId=id=>Number.isInteger(id)&&id>0&&id<=4294967295;
const readyLabel=(ready,now)=>Number(ready)>now?'Growing / working':'Ready to check';
export function fieldCards(player,now=Date.now()/1000){
 if(!player||!nftId(player.property_nft))return [];
 return [0,...Object.entries(player.land_nfts??{}).filter(([s,id])=>slotKey(s)&&Number(s)>0&&nftId(id)).map(([s])=>Number(s)).sort((a,b)=>a-b)].map(slot=>{
  const state=slot===0?player.crop:player.extra_crops?.[slot];
  const crop=state?.[0]==='Active'?state[1]:null;
  return {value:slot,item:crop?.item??null,label:'Field '+(slot+1),detail:crop?.item?human(crop.item)+' · '+readyLabel(crop.ready,now):'Empty field',active:!!crop};
 });
}
export function animalCards(player){
 return Object.entries(player?.animals??{}).filter(([s,a])=>slotKey(s)&&nftId(player.animal_nfts?.[s])&&['hen','cow'].includes(a?.kind)).map(([s,a])=>({value:Number(s),item:a.kind,label:human(a.kind)+' · NFT #'+player.animal_nfts[s],detail:'Health '+(a.health??'—')+' · Hunger '+(a.hunger??'—')+' · Thirst '+(a.thirst??'—')+(a.sick?' · Needs treatment':''),kind:a.kind})).sort((a,b)=>a.value-b.value);
}
export function jobCards(player,now=Date.now()/1000){
 const count=player?.facility_slots;
 if(!Number.isInteger(count)||count<1||count>6)return [];
 return Array.from({length:count},(_,slot)=>{
  const job=player.jobs?.[slot],item=typeof job?.item==='string'?job.item:null;
  return {value:slot,item,label:'Slot '+(slot+1),detail:item?human(item)+' · '+readyLabel(job.ready,now):'Available',active:!!item};
 });
}
export function productionSlots(player,group,row,now=Date.now()/1000){
 if(!row)return null;
 if(row.operation==='field_action'||row.operation==='field_environment')return fieldCards(player,now);
 if(row.operation==='animal_action')return animalCards(player);
 if(!['start_job','craft_equipment','collect_job','finish_equipment','finish_fence'].includes(row.operation))return null;
 const catalog=group.catalogRows??group.rows;
 const recipes=catalog.find(r=>r.operation==='start_job')?.fields.find(f=>f.label==='Recipe'||f.label==='Product')?.options??[];
 const equipment=catalog.find(r=>r.operation==='craft_equipment')?.fields.find(f=>f.label==='Equipment')?.options??[];
 return jobCards(player,now).filter(j=>{
  if(['start_job','craft_equipment'].includes(row.operation))return !j.active;
  if(row.operation==='finish_fence')return j.item==='fence';
  if(row.operation==='finish_equipment')return equipment.includes(j.item);
  return j.item!=='fence'&&recipes.includes(j.item);
 });
}

 // These choices reflect confirmed inventory and crop identity; simulation still checks timers and ownership.
export function cropChoices(player,slot,allCrops){
 const field=fieldCards(player).find(c=>c.value===slot);
 if(!field)return {actions:[],items:[]};
 if(!field.active)return {actions:['Plant'],items:allCrops};
 return {actions:['Water','Fertilize','Harvest','Spray','Treat',...(field.item==='wheat'?['HarvestStraw']:[])],items:[field.item]};
}
export function animalFeedChoices(player,slot){
 const animal=animalCards(player).find(a=>a.value===slot);
 return animal?.kind==='hen'?['poultryFeed']:animal?.kind==='cow'?['hay','cattleFeed']:[];
}
export function cafeTickets(player,now=Date.now()/1000){
 return Object.values(player?.cafe?.tickets??{}).filter(q=>nftId(q?.id)&&typeof q.item==='string'&&q.served===false&&Number(q.until)>now).map(q=>({value:q.id,item:q.item,label:'Customer #'+q.id,detail:human(q.item)+' · '+q.price+' Coin · '+(Number(q.ready)>now?'Waiting':'Ready to check')})).sort((a,b)=>a.value-b.value);
}
export function cafeMenu(player){
 return Object.entries(player?.cafe?.menu??{}).filter(([item,price])=>Number.isInteger(price)&&price>0&&price<=100).map(([item,price])=>({item,price,stock:player.inventory?.[item]??0}));
}

 // Quick actions use the same confirmed state as the facility panels.
export function quickProductionActions(role,player){
 if(!player)return [];
 if(role==='Farmer'){
  const field=fieldCards(player).find(f=>f.value===0);
  const refill=['Refill water','refill_water',[]];
  if(!field)return [refill];
  if(!field.active)return [['Plant wheat','crop_action',['Plant','wheat']],refill];
  const item=field.item;
  return [['Water '+human(item),'crop_action',['Water',item]],['Harvest '+human(item),'crop_action',['Harvest',item]],refill];
 }
 if(role==='Rancher'){
  const animal=animalCards(player)[0];
  if(!animal)return [];
  const {value,kind}=animal,feed=animalFeedChoices(player,value)[0];
  return [['Water '+kind,'animal_action',[value,'Water',feed]],['Feed '+kind,'animal_action',[value,'Feed',feed]],['Collect '+(kind==='hen'?'eggs':'milk'),'animal_action',[value,'Collect',feed]]];
 }
 if(role==='Chef'||role==='Craftsman'){
  const item=role==='Chef'?'bread':'parts',jobs=jobCards(player),free=jobs.find(j=>!j.active),active=jobs.find(j=>j.item===item),out=[];
  if(free)out.push([role==='Chef'?'Bake bread':'Craft parts','start_job',[free.value,item]]);
  if(active)out.push(['Collect '+item,'collect_job',[active.value]]);
  return out;
 }
 return [];
}

// Use canonical workstation identities and recipe placement, but intersect with
// the actual Stellar command catalog. Never add a command or recipe from Gno.
export function scopeStellarFacility(group,fixture){
 if(!group||!fixture)return group;
 if(group.id==='workshop'){
  const station=workshopStationId(fixture);
  if(!station)return group;
  const titles={tools:'Tool workbench',parts:'Assembly bench',saw:'Saw table',forge:'Forge and anvil',furniture:'Furniture bench',materials:'Material rack',storage:'Finished goods',pickup:'Pickup counter','yard-saw':'Outdoor woodworking','yard-fence':'Fence assembly'};
  const matches=item=>station==='pickup'||(station==='yard-saw'?item==='plank':station==='yard-fence'?item==='fence':craftsmanRecipes[item]?.station===station);
  const catalogRows=group.rows.map(row=>({...row,fields:row.fields.map(field=>['Product','Equipment'].includes(field.label)&&field.options?{...field,options:field.options.filter(matches),value:field.options.filter(matches)[0]}:field)})).filter(row=>row.fields.every(field=>!field.options||field.options.length));
  const allowed=station==='materials'||station==='storage'?[]:station==='pickup'?['collect_job','finish_equipment','finish_fence']:['start_job','collect_job','recipe_terms','craft_equipment','finish_equipment','equipment_recipe',...(['saw','yard-fence'].includes(station)?['finish_fence']:[]),...(station==='tools'?['set_repair_price']:[])];
  const rows=catalogRows.filter(row=>allowed.includes(row.operation)&&(row.operation!=='finish_equipment'||catalogRows.some(r=>r.operation==='craft_equipment'))&&(row.operation!=='collect_job'||catalogRows.some(r=>r.operation==='start_job')));
  return {...group,label:titles[station],rows,catalogRows,station};
 }
 const station=chefWorkstation(fixture);
 if(!station||!['prep','stove','oven','drinks','pantry','cafe'].includes(group.id))return group;
 const rows=station.kind==='water'?group.rows.filter(r=>r.operation==='gather_kitchen_water'):station.kind==='storage'?[]:station.kind==='recipe'?group.rows.filter(r=>r.operation!=='gather_kitchen_water'):group.rows;
 return {...group,label:station.title,rows,catalogRows:group.rows,station:station.id};
}
