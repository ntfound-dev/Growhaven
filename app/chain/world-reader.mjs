import {WORLD_V015_REALM,parseProfessionStart} from "./onboarding-v015.mjs";
import {decodeCandidateString} from "./reader-v015.mjs";
import {readEstateServices} from "./estate-services-v013.mjs";
import {readRanchEstate} from "./ranch-estate-v013.mjs";
import {rankedCategories,parseRankedLeaderboard} from "./ranking-v013.mjs";
import {parseFencePortfolio} from "./farmer-fences.mjs";
import {parseCharacter,parseStarter} from "./character-v012.mjs";
import {WORLD_REALM,WORLD_FULL_REALM,GROW_REALM,isWorldRealm,createRpc,validAddress,parseSnapshot,isFullWorldRealm,WORLD_V012_REALM,WORLD_V013_REALM,isStarterWorldRealm} from "./gno-rpc.mjs";
import {parseInventory,parseProduction,parseOrderCount,parseOrder,parseBarter} from "./economy-contract.mjs";
import {parseNpcQuote} from "./coin-catalog-v013.mjs";
import {categories,parseNeeds,parseScores,parseAsset,parseLeaderboard,parseHappiness} from "./world-contract.mjs";
import {parseNPCQuota} from "./npc-market.mjs";
import {conversionSeasonAt,parseConversionQuote,parseConversionSeason,parseGrowInt} from "./coin-conversion.mjs";
import {readFullBusiness,overviewQueries,parseBusiness,parseExtendedInventory,parseCropStock,parseLand,parseRules,parseFacility,parseMealJobs,parseTerms} from "./world-business.mjs";
const pageSize=10;
function page(count,before){
 const end=before===undefined?count:before;
 if(!Number.isSafeInteger(end)||end<0||end>count)throw Error("Invalid World page");
 return {ids:Array.from({length:Math.min(pageSize,end)},(_,i)=>end-i),next:Math.max(0,end-pageSize)};
}
// Public read-only adapter. No wallet, local balances, simulated state, or automatic writes.
// The legacy inventory and the permanent profession must agree before any
// candidate profile reaches production controls. Keep selected-but-unclaimed
// characters on onboarding rather than projecting an owned property.
export function validateV015SceneProfile(profile,profession){
 if(!profession||!["uncreated","AVAILABLE","SELECTED","CLAIMED"].includes(profession.state))throw Error("Invalid permanent profession");
 const claimed=profession.state==="CLAIMED"&&profession.claimed===true;
 if(claimed!==!!profile.snapshot?.claimed||claimed!==!!profile.inventory?.claimed)throw Error("V015 starter state changed; refresh");
 if(claimed&&(!profile.character||profile.inventory.role!==profession.role||profile.business?.primary!==profession.role||profile.business?.secondary||profile.starter?.state!=="CLAIMED"||profile.starter.role!==profession.role||!Number.isSafeInteger(profile.propertyId)||profile.propertyId<1))throw Error("V015 permanent profession mismatch; refresh");
 return {...profile,profession};
}
export function createWorldReader(rpc=createRpc(),realm=WORLD_REALM){
 const candidate=realm===WORLD_V015_REALM;
 if(!candidate&&!isWorldRealm(realm))throw Error("Invalid World scope");
 // V015 inherits V013 read formats, but all queries use the actual realm.
 const schemaRealm=candidate?WORLD_V013_REALM:realm;
 const full=isFullWorldRealm(schemaRealm);
 const query=(method,arg)=>rpc.queryRealm(realm,method,arg);
 return Object.freeze({
  realm,
  async character(account){if(!isStarterWorldRealm(schemaRealm)||!validAddress(account))return null;return parseCharacter(await query("CharacterProfile",account),account);},
  async conversion(account){
   if(!full||isStarterWorldRealm(schemaRealm)||!validAddress(account))throw Error("Use the V0.1.2 Marketplace conversion");
   await rpc.status();
   const grow=(method,arg)=>rpc.queryRealm(GROW_REALM,method,arg);
   const [launch,growBalance,inventory,tutorial]=await Promise.all([grow("LaunchAt").then(parseGrowInt),grow("BalanceOf",account).then(parseGrowInt),query("Inventory",account).then(v=>parseInventory(v,schemaRealm)),query("TutorialState",account)]);
   const season=conversionSeasonAt(launch,Math.floor(Date.now()/1000));
   const eligible=inventory.claimed&&!!inventory.role&&/^\("v1\|true\|true\|(?:true|false)" string\)$/.test(tutorial.trim());
   const [policy,quote]=season?await Promise.all([grow("ConversionSeason",season).then(parseConversionSeason),grow("ConversionQuote",[season,account]).then(parseConversionQuote)]):[null,null];
   return {launch,season,policy,quote,coins:inventory.coins??0,growBalance,eligible};
  },
  async npcQuote(item){if(schemaRealm!==WORLD_V013_REALM)throw Error("V013 NPC quote required");return parseNpcQuote(await query("NPCQuote",item));},
  async npcQuota(account){
   if(!full||!validAddress(account))throw Error("Invalid NPC quota scope");
   return parseNPCQuota(await query("NPCQuota",account));
  },
  // Market does not need quest, production, global accounting or score reads.
  // The claimed check and all stock fields are scoped to the verified account.
  async landProfile(account){
   if(!full||!validAddress(account))throw Error("Invalid land scope");
   await rpc.status();
   const inventory=await query("Inventory",account).then(v=>parseInventory(v,schemaRealm));
   if(!inventory.claimed)return {inventory,business:null};
   const [land,rules]=await Promise.all([query("LandState",account).then(v=>parseLand(v,isStarterWorldRealm(schemaRealm)?24:12,schemaRealm===WORLD_V013_REALM?1:6)),query("WorldRules").then(parseRules)]);
   return {inventory,business:{land,rules},...(schemaRealm===WORLD_V013_REALM?{realm}:{})};
  },
  async marketProfile(account){
   if(!full)return this.profile(account);
   if(isStarterWorldRealm(schemaRealm)){const [profile,npcQuota]=await Promise.all([this.profile(account),this.npcQuota(account).catch(()=>null)]);const b=profile.business,ranchEstate=schemaRealm===WORLD_V013_REALM&&profile.inventory?.role==="Rancher"&&profile.starter?.state==="CLAIMED"?await readRanchEstate(account,rpc,realm).catch(()=>null):null;return {...profile,npcQuota,...(schemaRealm===WORLD_V013_REALM?{ranchEstate}:{}),kitchen:b?{slots:b.facilities.Chef.length,jobs:b.mealJobs,terms:b.terms}:null,workshop:b?{jobs:b.facilities.Craftsman,terms:b.terms}:null};}
   if(!validAddress(account))throw Error("Invalid Onyx address");
   const network=await rpc.status();
   const [initial,raw]=await Promise.all([query("Inventory",account).then(v=>parseInventory(v,schemaRealm)),query("FarmOverview",account).catch(()=>null)]);
   if(!initial.claimed)return {account,height:network.height,inventory:initial,business:null,needs:null};
   if(raw===null){const [profile,npcQuota]=await Promise.all([this.profile(account),this.npcQuota(account).catch(()=>null)]);return {...profile,npcQuota};}
   const local=overviewQueries(raw,()=>{throw Error("Unexpected market RPC read");});
   const [inventory,needs,business,extended,crops,npcQuota]=await Promise.all([local("Inventory",account).then(v=>parseInventory(v,schemaRealm)),local("Needs",account).then(parseNeeds),local("BusinessState",account).then(parseBusiness),local("ExtendedInventory",account).then(parseExtendedInventory),local("CropInventory",account).then(parseCropStock),local("NPCQuota",account).then(parseNPCQuota).catch(()=>this.npcQuota(account).catch(()=>null))]);
   if(!inventory.claimed||!needs||business.primary!==inventory.role)throw Error("Inconsistent market profile");
   let kitchen=null;try{const [slots,jobs,terms]=await Promise.all([local("FacilityState",[account,"Chef"]).then(v=>parseFacility(v,"Chef")),local("ExtendedProduction",account).then(parseMealJobs),local("BusinessTerms",account).then(parseTerms)]);kitchen={slots:slots.length,jobs,terms};}catch{/* Market reads remain available if kitchen state is unavailable. */}
   let workshop=null;try{const [jobs,terms]=await Promise.all([local("FacilityState",[account,"Craftsman"]).then(v=>parseFacility(v,"Craftsman")),local("BusinessTerms",account).then(parseTerms)]);workshop={jobs,terms};}catch{/* No unverified production controls. */}
   const rules=await query("WorldRules").then(parseRules).catch(()=>null);
   return {account,height:network.height,inventory,needs,npcQuota,kitchen,workshop,business:{...business,rules,stock:{...business.stock,...extended,...crops}}};
  },
  // One authoritative FarmOverview read for gameplay; no quest, global supply
  // or score request on the critical path. The deployed realm is immutable.
  async quickProfile(account,previous){
   if(!full||isStarterWorldRealm(schemaRealm)||!previous?.business?.rules||!previous.snapshot?.claimed)return this.profile(account);
   if(!validAddress(account)||previous.account!==account)throw Error("Invalid quick profile scope");
   const network=await rpc.status();
   const raw=await query("FarmOverview",account);
   const local=overviewQueries(raw,()=>{throw Error("Unexpected quick profile network read");});
   const [inventory,needs,happiness,business,production]=await Promise.all([
    local("Inventory",account).then(v=>parseInventory(v,schemaRealm)),local("Needs",account).then(parseNeeds),local("Happiness",account).then(parseHappiness),
    readFullBusiness(query,account,{overview:raw,quick:true,previousRules:previous.business.rules}),
    query("Production",account).then(parseProduction)
   ]);
   if(!inventory.claimed||!needs||!happiness||!production||business.primary!==inventory.role)throw Error("Inconsistent quick farm read");
   // Snapshot and LandState read the same wheat slots on the deployed contract;
   // use the first six for legacy Snapshot compatibility.
   const {coins,seeds,wheat}=inventory;
   const snapshot={claimed:true,coins,seeds,wheat,plots:business.land.slice(0,6)};
   return {account,height:network.height,snapshot,inventory,production,needs,happiness,scores:null,business,detailsPending:true};
  },
  async profile(account){
   if(!validAddress(account))throw Error("Invalid Onyx address");
   const network=await rpc.status();
   const [snapshot,inventory,production,needs,scores,happiness]=await Promise.all([
    query("Snapshot",account).then(parseSnapshot),query("Inventory",account).then(v=>parseInventory(v,schemaRealm)),
    query("Production",account).then(parseProduction),query("Needs",account).then(parseNeeds),
    query("Scores",account).then(parseScores),full?query("Happiness",account).then(parseHappiness):null
   ]);
   if([inventory.claimed,!!production,!!needs,!!scores,...(full?[!!happiness]:[])].some(x=>x!==snapshot.claimed))throw Error("Inconsistent World reads; refresh");
   if(snapshot.claimed&&["coins","seeds","wheat"].some(k=>snapshot[k]!==inventory[k]))throw Error("World balances changed during reads; refresh");
   const [business,identityRows]=await Promise.all([full&&snapshot.claimed?readFullBusiness(query,account,{maxLand:isStarterWorldRealm(schemaRealm)?24:12,v012:isStarterWorldRealm(schemaRealm),minLand:schemaRealm===WORLD_V013_REALM?1:6,v013:schemaRealm===WORLD_V013_REALM}):null,isStarterWorldRealm(schemaRealm)?Promise.all([this.character(account),query("StarterPackState",account).then(parseStarter),query("StarterPropertyID",account)]):null]);
   if(business&&business.primary!==inventory.role)throw Error("World profession changed during reads; refresh");
   if(candidate&&business?.secondary)throw Error("V015 cannot have a second profession");
   let identity={};
   if(isStarterWorldRealm(schemaRealm)){
    const [character,starter,property]=identityRows;
    const m=/^\((\d+) int\)$/.exec(property.trim());if(!m||snapshot.claimed&&!character||starter.state==="CLAIMED"&&Number(m[1])===0)throw Error("Inconsistent V0.1.2 profile");
    // FarmOverview already contains confirmed tutorial milestones; never add a blocking RPC request.
    const milestones=business?.progress?.tutorial;
    const tutorial=!candidate&&snapshot.claimed&&!inventory.role&&milestones?"v1|"+milestones.harvest+"|"+milestones.sold+"|"+milestones.finished:null;
    identity={character,starter,propertyId:Number(m[1]),...(tutorial?{tutorial}:{})};
   }
   const [fenceNFTs,estateServices]=schemaRealm===WORLD_V013_REALM&&snapshot.claimed?await Promise.all([query("FencePortfolio",account).then(parseFencePortfolio).catch(()=>null),["Chef","Rancher","Craftsman"].includes(inventory.role)?readEstateServices(query,account,inventory.role).catch(()=>null):null]):[null,null];
   const profile={account,height:network.height,snapshot,inventory,production,needs,scores,...(full?{happiness,business}:{}),...identity,...(schemaRealm===WORLD_V013_REALM?{realm,fenceNFTs,estateServices}:{})};
   if(!candidate)return profile;
   const profession=parseProfessionStart(decodeCandidateString(await query("ProfessionStartState",account)));
   return validateV015SceneProfile(profile,profession);
  },
  async barters(before){
   if(!full)throw Error("Barter requires World Full");
   await rpc.status();const count=await query("BarterCount").then(parseOrderCount),range=page(count,before);
   const rows=await Promise.all(range.ids.map(id=>query("Barter",id).then(v=>parseBarter(v,id,schemaRealm))));
   if(rows.some(v=>v===null))throw Error("Barter entry missing; refresh");
   return {count,rows,next:range.next};
  },
  async village({orderBefore,assetBefore}={}){
   const network=await rpc.status();
   const [farms,orderCount,assetCount,...leaderboards]=await Promise.all([
    query("FarmCount").then(parseOrderCount),query("OrderCount").then(parseOrderCount),query("AssetCount").then(parseOrderCount),
    ...(schemaRealm===WORLD_V013_REALM?rankedCategories.map(c=>query("RankedLeaderboard",c).then(v=>parseRankedLeaderboard(v,c))):categories.map(c=>query("Leaderboard",c).then(v=>parseLeaderboard(v,c))))
   ]);
   const op=page(orderCount,orderBefore),ap=page(assetCount,assetBefore);
   const [orders,assets]=await Promise.all([
    Promise.all(op.ids.map(async id=>{const order=parseOrder(await query("Order",id),id,schemaRealm);if(!order||schemaRealm!==WORLD_V013_REALM)return order;try{const flagged=parseOrder(await query("WorkshopOrder",id),id,schemaRealm);if(flagged&&JSON.stringify(flagged)!==JSON.stringify(order))return {...order,workshop:null};return {...order,workshop:!!flagged};}catch{return {...order,workshop:null};}})),
    Promise.all(ap.ids.map(id=>query("Asset",id).then(v=>parseAsset(v,id,schemaRealm))))
   ]);
   if(orders.some(v=>v===null)||assets.some(v=>v===null))throw Error("World entry missing; refresh");
   return {height:network.height,farms,orderCount,assetCount,leaderboards,orders,assets,nextOrder:op.next,nextAsset:ap.next};
  }
 });
}
