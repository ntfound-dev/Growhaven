import {kitchenStockKeys,workshopStockKeys} from "./production-v012-catalog.mjs";
export const supplementalStockKeys=Object.freeze(["sugarSyrup","animalMedicine","honey","beeswax","henManure","cowManure","hay","poultryFeed","cattleFeed"]);
const extraCrops=["herbal","coffee","grass","flower","fiber"];
export const v013ExtraDiscardKeys=Object.freeze([...new Set([...supplementalStockKeys,...kitchenStockKeys,...workshopStockKeys,"straw","pesticide","cropMedicine",...extraCrops,...extraCrops.map(k=>k+"Seed")])]);
function values(raw,count){
 const m=/^\("v1\|([0-9|]+)" string\)$/.exec(String(raw).trim());if(!m)throw Error("Invalid inventory response");
 const p=m[1].split("|");if(p.length!==count||p.some(s=>!/^(0|[1-9]\d*)$/.test(s)||!Number.isSafeInteger(Number(s))||Number(s)>1000000000))throw Error("Invalid inventory amount");return p.map(Number);
}
export function parseItemStock(raw){const [available,escrow,installed]=values(raw,3);return {available,escrow,installed};}
export function parseWarehouseState(raw){const [capacity,available,incoming,escrow]=values(raw,4);if(capacity<48||capacity>240||available+incoming+escrow>capacity)throw Error("Invalid warehouse capacity");return {capacity,available,incoming,escrow};}
export async function readSupplementalStock(query,account){
 const [warehouse,...items]=await Promise.all([query("WarehouseState",account).then(parseWarehouseState).catch(()=>null),...supplementalStockKeys.map(k=>query("ItemStock",[account,k]).then(parseItemStock).catch(()=>null))]);
 const stock={};for(let i=0;i<items.length;i++)if(items[i]!==null)stock[supplementalStockKeys[i]]=items[i].available;
 return {warehouse,stock,complete:items.every(Boolean)};
}
