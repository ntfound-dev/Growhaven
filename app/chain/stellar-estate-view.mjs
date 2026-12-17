// Pure presentation. No persisted game state and no optimistic asset ownership.
export function projectStellarEstate(player){
 if(!player||player.role?.[0]!=='Selected'||player.starter?.[0]!=='Claimed')return null;
 const role=player.role[1]?.[0];if(!['Farmer','Rancher','Chef','Craftsman'].includes(role))return null;
 const gender=player.gender?.[0]==='Female'?'female':'male';
 const integer=v=>Number.isSafeInteger(v)&&v>=0?v:0;
 const crop=player.crop?.[0]==='Active'?player.crop[1]:null;
 const animals=Object.entries(player.animals??{}).filter(([slot,a])=>/^\d+$/.test(slot)&&['hen','cow'].includes(a?.kind)).map(([slot,a])=>({slot:Number(slot),kind:a.kind,health:integer(a.health),hunger:integer(a.hunger),thirst:integer(a.thirst),fed:Number(a.fed_until??0),watered:Number(a.watered_until??0),ready:Number(a.ready??0),sick:a.sick===true}));
 return {role,gender,username:player.username,property:integer(player.property_nft),coin:integer(player.coin),energy:integer(player.energy),food:integer(player.satiety),water:integer(player.hydration),mood:integer(player.happiness),crop:crop&&typeof crop.item==='string'?{item:crop.item,started:Number(crop.started),ready:Number(crop.ready),watered:crop.watered===true}:null,animals,jobs:Object.entries(player.jobs??{}).map(([slot,j])=>({slot:Number(slot),item:j.item,ready:Number(j.ready)})),stock:Object.fromEntries(Object.entries(player.inventory??{}).filter(([k,v])=>Number.isSafeInteger(v)&&v>0))};
}
export function cropStage(crop,now){return !crop?0:Math.max(.12,Math.min(1,(now-crop.started)/Math.max(1,crop.ready-crop.started)));}
export function estateStations(groups){
 // A broad avenue and two rows of landmark lots. All approaches lie outside footprints.
 return groups.map((g,i)=>{const x=i%2===0?-10:10,z=Math.floor(i/2)*10-25,w=g.id==='market'?10.4:g.id==='home'?6.2:g.id==='quests'?4:5.6,d=g.id==='market'?8.2:g.id==='home'?5.6:g.id==='quests'?2:4.8;return {...g,x,z,w,d,approachX:x,approachZ:z+d/2+1};});
}
export function nearestEstateFacility(stations,x,z){return stations.map(s=>({s,d:Math.hypot(x-s.approachX,z-s.approachZ)})).filter(v=>v.d<2.4).sort((a,b)=>a.d-b.d)[0]?.s??null;}
