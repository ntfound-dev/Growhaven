// Derive candidate NFT IDs from confirmed player state. Ledger-time, actual
// ownership, listings, health, costs and capacity remain contract checks.
const validId=id=>Number.isSafeInteger(id)&&id>0&&id<=4294967295;
export function breedingChoices(player,motherId=null){
 const locked=new Set(Object.values(player?.breeding??{}).flatMap(j=>[j?.mother,j?.father]));
 const candidates=Object.entries(player?.animal_nfts??{}).flatMap(([slot,id])=>{
  const animal=player?.animals?.[slot];
  if(!validId(id)||locked.has(id)||!animal||!['hen','cow'].includes(animal.kind)||
     typeof animal.male!=='boolean'||player?.breeding?.[animal.kind])return [];
  return [{value:id,kind:animal.kind,male:animal.male,label:animal.kind+' · NFT #'+id+' · slot '+slot}];
 }).sort((a,b)=>a.value-b.value);
 const mothers=candidates.filter(m=>!m.male&&candidates.some(f=>f.male&&f.kind===m.kind&&f.value!==m.value));
 const mother=mothers.find(m=>m.value===motherId)??mothers[0];
 const fathers=mother?candidates.filter(f=>f.male&&f.kind===mother.kind&&f.value!==mother.value):[];
 return {mothers,fathers};
}
