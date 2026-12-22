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
