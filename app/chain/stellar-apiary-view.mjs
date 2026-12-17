// Derive apiary ownership exclusively from confirmed Player.apiary maps.
// A colony must be reciprocally assigned before it can render as an active hive.
const id=value=>Number.isSafeInteger(Number(value))&&Number(value)>0&&Number(value)<=4294967295?Number(value):0;
const count=value=>Number.isSafeInteger(value)&&value>=0?value:0;
const timestamp=value=>{const n=Number(value);return Number.isSafeInteger(n)&&n>=0?n:0;};
export function projectStellarApiary(apiary){
 const hives=Object.entries(apiary?.hives??{}).map(([key,colony])=>({id:id(key),colony:id(colony)})).filter(h=>h.id).sort((a,b)=>a.id-b.id);
 const colonies=Object.entries(apiary?.colonies??{}).filter(([key,c])=>id(key)&&c&&typeof c==='object').map(([key,c])=>({id:id(key),hive:id(c.hive),ready:timestamp(c.ready),waxReady:c.wax_ready===true,health:count(c.health),population:count(c.population),hunger:count(c.hunger),thirst:count(c.thirst),cleanliness:count(c.cleanliness),strength:count(c.strength),quality:count(c.quality),sick:c.sick===true})).sort((a,b)=>a.id-b.id);
 const byId=new Map(colonies.map(c=>[c.id,c]));
 const slots=hives.map(h=>{
  const c=byId.get(h.colony),assigned=c?.hive===h.id;
  return {hive:h.id,colony:assigned?c.id:null,status:assigned?c:null};
 });
 return {water:count(apiary?.water),hives,colonies,slots};
}
// Only present candidates that meet basic ownership/assignment checks.
// The contract still validates readiness, fees, capacity, supplies and cooldowns.
export function apiaryChoices(view,operation,label){
 if(!view)return [];
 if(label==='Colony NFT ID'){
  const assigned=new Set(view.slots.filter(s=>s.colony).map(s=>s.colony));
  return view.colonies.filter(c=>operation==='assign_colony'?c.hive===0&&c.ready===0&&!c.waxReady:assigned.has(c.id)).map(c=>({value:c.id,label:'Colony #'+c.id+(c.hive?' · Hive #'+c.hive:' · Unassigned')}));
 }
 if(label==='Hive NFT ID'||label==='Empty hive NFT ID')return view.hives.filter(h=>h.colony===0).map(h=>({value:h.id,label:'Hive #'+h.id+' · Empty'}));
 return [];
}
