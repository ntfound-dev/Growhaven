import {projectStellarWardrobe} from "./stellar-wardrobe-view.mjs";
import {dailyEligibility,rankPeriod} from "./stellar-quest-view.mjs";
import {settlementView} from "./stellar-settlement-view.mjs";

// The transport serializes requests. Never run concurrent reads or reuse an
// answer after the wallet identity changes.
export function stellarServices(wallet,account){
 const verify=()=>{if(!account||wallet.account()!==account||wallet.pending())throw Error("Refresh your wallet");};
 async function market(kind,before){
  verify();
  const page=await wallet.marketPage(kind,before);
  verify();
  return page;
 }
 async function read(operation,args=[]){
  verify();
  const result=await wallet.read(operation,args);
  verify();
  return result;
 }
 return {
  assetGrade:id=>read("asset_grade",[id]),
  wins:category=>read("rank_wins",[account,category]),
  allocation:day=>read("daily_allocation",[BigInt(day)]),
  stakeAllocation:day=>read("stake_daily_allocation",[BigInt(day)]),
  stakeEntry:day=>read("stake_daily_entry",[account,BigInt(day)]),
  conversionQuote:coins=>read("conversion_quote",[account,coins]),
  async referralDetails(){
   return {reviewer:await read("referral_reviewer"),evidence:await read("referral_evidence",[account]),
    review:await read("referral_review",[account]),rewards:await read("referral_rewards",[account])};
  },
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
  listings:before=>market("nft",before),
  async barters(before){
   const page=await market("barter",before);
   return {next:page.next,rows:page.records.map(b=>({...b,giveQty:b.give_qty,wantQty:b.want_qty,
    status:b.status[0].toUpperCase(),deadline:Number(b.deadline)}))};
  },
  async productivePack(pack){
   return {terms:await read("productive_pack",[pack]),capacity:await read("productive_capacity",[account,pack]),
    claim:await read("productive_claim",[account])};
  },
  cosmeticPack:pack=>read("cosmetic_pack",[pack]),
  cosmeticSlot:item=>read("cosmetic_slot",[item]),
  stakePolicy:()=>read("stake_policy"),
  nftBalance:()=>read("balance",[account]),
  tokenUri:id=>read("token_uri",[id]),
  crop:item=>read("crop",[item]),
  meal:item=>read("meal",[item]),
  async tool(item){return {role:await read("tool_role",[item]),uses:await read("tool_uses",[item])};},
  async asset(id){
   const asset=await read("asset",[id]);
   if(!asset)return null;
   const owner=await read("owner_of",[id]),listing=await read("nft_listing",[id]);
   return {...listing,id,asset,owner};
  }
 };
}
