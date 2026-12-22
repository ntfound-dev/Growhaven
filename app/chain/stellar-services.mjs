import {projectStellarWardrobe} from "./stellar-wardrobe-view.mjs";
import {dailyEligibility,rankPeriod} from "./stellar-quest-view.mjs";
import {settlementView} from "./stellar-settlement-view.mjs";

// The transport serializes requests. Never run concurrent reads or reuse an
// answer after the wallet identity changes.
export function stellarServices(wallet,account){
 async function read(operation,args=[]){
  const verify=()=>{if(!account||wallet.account()!==account||wallet.pending())throw Error("Refresh your wallet");};
  verify();
  const result=await wallet.read(operation,args);
  verify();
  return result;
 }
 return {
  async weather(){
   const [weather,until]=await read("weather");
   const kind=({Sunny:"sunny",Rain:"rain",HeavyRain:"heavyRain",Drought:"drought"})[weather?.[0]];
   if(!kind||!Number.isSafeInteger(Number(until)))throw Error("Weather unavailable");
   return {kind,until:Number(until)};
  },
  async field(plot){
   if(!plot)return null;
   const environment=await read("field_environment",[account,plot.slot]);
   return environment?{...environment,ready:plot.ready,sprayed:plot.sprayed,treated:plot.treated}:null;
  },
  async wardrobe(characterId){
   return {characterId,wardrobe:projectStellarWardrobe(await read("wardrobe",[account]))};
  },
  async daily(player){return dailyEligibility(await read("daily_request",[account]),player);},
  entry:day=>read("daily_entry",[account,BigInt(day)]),
  async ranking(category){
   const key=({"Weekly Earnings":"WeeklyEarnings","Weekly Referral":"WeeklyReferral","All-time Referral":"AllTimeReferral"})[category]??category;
   const day=["Wealth","AllTimeReferral"].includes(key)?0:Number((await read("daily_request",[account])).day);
   const period=rankPeriod(key,day);
   const rows=await read("leaderboard",[key,period,0,10]);
   if(!Array.isArray(rows))throw Error("Rankings unavailable");
   return {category,week:Number(period),rows:rows.map(r=>({owner:r.owner,points:r.points,name:"Player "+r.player_id}))};
  },
  position:(category,period)=>read("rank_position",[account,category,period]),
  async referral(start=0){
   const profile=await read("referral",[account]);
   if(!profile)return {profile:null,rows:[]};
   const page=await read("referral_history",[account,start,10]);
   return {profile:{code:profile.id,parent:profile.parent,status:profile.parent?"Registered with invitation":"Registered"},
    total:profile.invited,next:page.next,rows:page.children.map(c=>({id:c.id,status:Number(c.qualified_at)>0?"Qualified":"Registered"}))};
  },
  async settlement(){
   return settlementView({enabled:await read("conversion_enabled"),checkout:await read("paid_checkout_enabled"),
    custody:await read("stake_custody"),position:await read("stake_position",[account]),
    state:await read("conversion_state"),treasury:await read("pack_treasury")});
  },
  listings:before=>wallet.marketPage("nft",before),
  async asset(id){
   const asset=await read("asset",[id]);
   if(!asset)return null;
   const owner=await read("owner_of",[id]),listing=await read("nft_listing",[id]);
   return {...listing,id,asset,owner};
  }
 };
}
