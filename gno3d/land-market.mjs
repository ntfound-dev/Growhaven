// Paid property rights extend capacity, not ownership of specific map coordinates.
export const LAND_MARKET_URL="./village.html?realm=full&station=assets&view=land";
export function landOffer(profile){
 const b=profile?.business,inv=profile?.inventory;
 if(!inv?.claimed||!Array.isArray(b?.land))return null;
 const owned=b.land.length,max=b.rules?.maxLand,cost=b.rules?.landCost,coins=inv.coins;
 if(![owned,max,cost,coins].every(Number.isSafeInteger)||owned<0||max<owned||cost<=0||coins<0)return null;
 return {owned,max,cost,coins,missing:Math.max(0,cost-coins),enabled:owned<max&&coins>=cost};
}


// A purchased right is already part of LandState. Map its canonical index,
// never mint a second right or infer ownership from a decorative field mesh.
export function landFieldAccess(profile,index){
 const offer=landOffer(profile);
 if(!offer||!Number.isInteger(index)||index<0||index>=offer.max)return null;
 return {...offer,index,field:index+1,isOwned:index<offer.owned,paidCount:Math.max(0,offer.owned-6),latestExpansion:offer.owned>6?offer.owned-1:null};
}
export function nearestLandSlot(slots,profile,x,z,radius=3.05){
 const offer=landOffer(profile);if(!offer)return null;
 let best=null,distance=radius;
 for(let i=0;i<Math.min(offer.max,slots.length);i++){
  const p=slots[i],d=Math.hypot(x-p.x,z-p.z);
  if(d<distance){distance=d;best={i,x:p.x,z:p.z,owned:i<offer.owned};}
 }
 return best;
}
