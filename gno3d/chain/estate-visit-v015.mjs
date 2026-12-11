import {parseLandCrops,parseFacility,parseMealJobs} from "./world-business.mjs";
import {readRanchAssets} from "./ranch-estate-v013.mjs";
import {parseCafeState} from "./estate-services-v013.mjs";
// Visiting another player's estate is a read-only view. The active wallet
// remains the visitor; the host never becomes a transaction caller.
import {createRpc,validAddress,GNO_CHAIN_ID} from "./gno-rpc.mjs";
import {WORLD_V015_REALM,parseProfessionStart} from "./onboarding-v015.mjs";
import {decodeCandidateString} from "./reader-v015.mjs";
import {parseUsernameOwner} from "./player-directory-v013.mjs";
import {parseCharacter,validUsername} from "./character-v012.mjs";
const roles=new Set(["Farmer","Rancher","Chef","Craftsman"]);
export function estateAccessV015({account,owner,profession,role,allowVisits}={}){
 if(!validAddress(account)||!validAddress(owner)||!roles.has(role))return "closed";
 if(account===owner)return profession?.state==="CLAIMED"&&profession.claimed===true&&profession.role===role?"owner":"closed";
 return allowVisits===true?"visitor":"closed";
}
export async function readEstateVisitV015({account,owner,rpc=createRpc()}={}){
 if(!validAddress(account)||!validAddress(owner)||account===owner)throw Error("Choose another player");
 const network=await rpc.status();
 if(network.chainId!==GNO_CHAIN_ID||!Number.isSafeInteger(network.height)||network.height<1)throw Error("Invalid visit network");
 const query=(method)=>rpc.queryRealm(WORLD_V015_REALM,method,owner);
 if(String(await query("CanVisit")).trim()!=="(true bool)")throw Error("This estate is closed to visitors");
 const [character,profession]=await Promise.all([query("CharacterProfile").then(raw=>parseCharacter(raw,owner)),query("ProfessionStartState").then(decodeCandidateString).then(parseProfessionStart)]);
 if(!character||profession.state!=="CLAIMED"||!profession.claimed)throw Error("Estate is not ready");
 // Recheck permission after loading public information. No balance, bag,
 // signing adapter or host account is assigned to the visitor's wallet.
 if(String(await query("CanVisit")).trim()!=="(true bool)")throw Error("This estate is closed to visitors");
 return Object.freeze({realm:WORLD_V015_REALM,visitor:account,owner,username:character.username,role:profession.role,access:"visitor",canProduce:false,height:network.height});
}

export async function findEstateVisitV015({account,search,rpc=createRpc()}={}){
 if(!validAddress(account))throw Error("Connect your own wallet first");
 const name=String(search??"").trim();
 if(!validAddress(name)&&!validUsername(name))throw Error("Enter a player username or wallet address");
 const owner=validAddress(name)?name:parseUsernameOwner(await rpc.queryRealm(WORLD_V015_REALM,"UsernameOwner",name));
 const view=await readEstateVisitV015({account,owner,rpc});
 if(!validAddress(name)&&view.username.toLowerCase()!==name.toLowerCase())throw Error("Player identity changed; search again");
 return view;
}

// Visual state only: no host wallet, stock counts, revenue, NFT transfer
// controls or profile usable by a signing controller. Timers are chain state,
// not evidence that a remote player is currently online or animating.
export async function readEstateSceneV015({account,owner,rpc=createRpc()}={}){
 const view=await readEstateVisitV015({account,owner,rpc});
 const query=(method,arg=owner)=>rpc.queryRealm(WORLD_V015_REALM,method,arg);
 let visual;
 switch(view.role){
 case "Farmer":{
  const crops=parseLandCrops(await query("LandCropState"),1);
  visual={plots:crops.map((c,slot)=>({slot,item:c.item,ready:c.ready,watered:c.watered,fertilized:c.fertilized}))};break;
 }
 case "Rancher":{
  const animals=await readRanchAssets(owner,rpc,WORLD_V015_REALM);
  visual={animals:animals.map(({id,kind,ready})=>({id,kind,ready}))};break;
 }
 case "Chef":{
  const [jobs,cafe]=await Promise.all([query("ExtendedProduction").then(raw=>parseMealJobs(raw,true)),query("CafeState").then(parseCafeState)]);
  visual={jobs:jobs.map(({item,ready},slot)=>({slot,item,ready})),cafeOpen:cafe.open};break;
 }
 case "Craftsman":{
  const jobs=parseFacility(await query("FacilityState",[owner,"Craftsman"]),"Craftsman",true);
  visual={jobs:jobs.map(({item,ready},slot)=>({slot,item,ready}))};break;
 }
 default:throw Error("Unknown estate profession");
 }
 if(String(await query("CanVisit")).trim()!=="(true bool)")throw Error("This estate is closed to visitors");
 const confirmed=await rpc.status();
 if(confirmed.chainId!==GNO_CHAIN_ID||!Number.isSafeInteger(confirmed.height)||confirmed.height<view.height)throw Error("Estate network changed");
 return Object.freeze({...view,height:confirmed.height,visual});
}

// The owner control reads its own scope; no wallet or host impersonation.
export async function readOwnVisitPermissionV015(scope,rpc=createRpc()){
 if(scope?.realm!==WORLD_V015_REALM||scope.chainId!==GNO_CHAIN_ID||!validAddress(scope.account))throw Error("Invalid estate owner scope");
 const network=await rpc.status();
 if(network.chainId!==GNO_CHAIN_ID||!Number.isSafeInteger(network.height)||network.height<1)throw Error("Invalid visit network");
 const raw=String(await rpc.queryRealm(WORLD_V015_REALM,"CanVisit",scope.account)).trim();
 if(raw!=="(true bool)"&&raw!=="(false bool)")throw Error("Invalid visit permission");
 return raw==="(true bool)";
}
