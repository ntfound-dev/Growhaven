// Paid property rights extend capacity, not ownership of specific map coordinates.
export const LAND_MARKET_URL="./asset-catalog.html?realm=full&collection=Property";
export function landOffer(profile){
 const b=profile?.business,inv=profile?.inventory;
 if(!inv?.claimed||!Array.isArray(b?.land))return null;
 const owned=b.land.length,max=b.rules?.maxLand,cost=b.rules?.landCost,coins=inv.coins;
 if(![owned,max,cost,coins].every(Number.isSafeInteger)||owned<0||max<owned||cost<=0||coins<0)return null;
 return {owned,max,cost,coins,missing:Math.max(0,cost-coins),enabled:owned<max&&coins>=cost};
}
