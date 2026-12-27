// Care requires a verified zero asking price in both currencies. A missing
// RPC response is distinct from Soroban's explicit None (decoded as null).
export async function readRanchListings(wallet,profile){
 const animals=profile.ranch?.portfolio?.assets??[];
 // The Stellar transport serializes requests. These rows are shared with
 // the species-specific views, so each NFT needs only one read per refresh.
 for(const animal of animals){
  if(wallet.account()!==profile.account||wallet.pending())throw Error("Check your wallet");
  animal.price=null;
  try{
   const listing=await wallet.read("nft_listing",[animal.id]);
   if(listing===null){animal.price=0;continue;}
   if(!Number.isSafeInteger(listing?.price)||listing.price<0||!/^\d+$/.test(String(listing.grow_price)))continue;
   animal.deadline=Number(listing.deadline);
   // Retain the exact amount for a GROW listing, including values above 2^53.
   const grow=BigInt(listing.grow_price);
   animal.price=grow>0n?String(grow):listing.price;
   animal.currency=grow>0n?"GROW":"Coin";
  }catch{
   // Keep care locked for this animal without taking down the whole estate.
  }
 }
}
