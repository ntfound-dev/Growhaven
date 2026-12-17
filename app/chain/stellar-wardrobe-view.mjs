// Keep this mapping aligned with Rules::cosmetic_slot, not the Gno portfolio wire format.
export const stellarCosmeticSlots=Object.freeze(['hair','head','top','bottom','feet','accessory']);
const kinds=Object.freeze([['founderHair'],['strawHat','adventurerHat','founderHat'],['villageShirt','adventurerJacket','founderJacket'],['villageBottom','adventurerTrousers','founderBottom'],['adventurerBoots','founderBoots'],['adventurerBackpack','adventurerGlasses','founderBackpack','founderGlasses','founderBadge','founderCape']]);
const validId=id=>Number.isSafeInteger(id)&&id>0&&id<=4294967295;
export function projectStellarWardrobe(raw){
 if(!raw||typeof raw!=='object'||!raw.items||!raw.equipped||Array.isArray(raw.items)||Array.isArray(raw.equipped))throw Error('Wardrobe unavailable');
 const entries=Object.entries(raw.items);if(entries.length>64)throw Error('Invalid wardrobe capacity');
 const items=entries.map(([key,kind])=>{
  const id=Number(key),index=kinds.findIndex(row=>row.includes(kind));
  if(!validId(id)||String(id)!==key||index<0)throw Error('Invalid cosmetic NFT');
  return {id,kind,slot:stellarCosmeticSlots[index],equipped:raw.equipped[index]===id};
 }).sort((a,b)=>a.id-b.id);
 for(const [key,id] of Object.entries(raw.equipped)){
  const index=Number(key);
  if(!Number.isInteger(index)||String(index)!==key||index<0||index>=6||!validId(id)||!items.some(i=>i.id===id&&i.slot===stellarCosmeticSlots[index]&&i.equipped))throw Error('Invalid equipped NFT');
 }
 return {created:true,items};
}
export function cosmeticAction(item){
 if(!item)return null;
 return item.equipped?{op:'unequip_cosmetic',args:[stellarCosmeticSlots.indexOf(item.slot)]}:{op:'equip_cosmetic',args:[item.id]};
}
