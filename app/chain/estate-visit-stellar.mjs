import {validUsername} from "./character-v012.mjs";
import {fieldCards,animalCards,jobCards} from "./stellar-production-view.mjs";

export const STELLAR_VISIT_REALM="stellar";
const roles=new Set(["Farmer","Rancher","Chef","Craftsman"]);
export const validStellarAccount=value=>typeof value==="string"&&/^G[A-Z2-7]{55}$/.test(value);

function claimedRole(player){
 const role=player?.role?.[0]==="Selected"?player.role[1]?.[0]:null;
 const claimed=player?.starter?.[0]==="Claimed"&&roles.has(role);
 return claimed?role:null;
}

function publicCrop(state){
 const crop=state?.[0]==="Active"?state[1]:null;
 return {ready:Number(crop?.ready??0),started:Number(crop?.started??0),watered:crop?.watered===true,fertilized:crop?.fertilized===true};
}

function visitVisual(player,role){
 if(role==="Farmer")return {plots:fieldCards(player).map(({value:slot,item})=>({slot,item:item??"",...publicCrop(slot===0?player.crop:player.extra_crops?.[slot])}))};
 if(role==="Rancher")return {animals:animalCards(player).map(({value:slot,kind})=>({id:player.animal_nfts[slot],kind,ready:Number(player.animals?.[slot]?.ready??0)}))};
 const jobs=jobCards(player).map(({value:slot,item})=>({slot,item:item??"",ready:Number(player.jobs?.[slot]?.ready??0)}));
 if(role==="Chef")return {jobs,cafeOpen:player.cafe?.open===true};
 return {jobs};
}

async function requireOpenVisit(wallet,owner){
 const permission=await wallet.visitAllowed(owner);
 if(permission?.allowed!==true)throw Error("This estate is closed to visitors");
 return permission;
}

async function loadHost(wallet,owner){
 const response=await wallet.read("player",[owner],{withLedger:true});
 const player=response?.value??response,height=response?.ledger;
 if(!player||typeof player.username!=="string")throw Error("Estate is not ready");
 const role=claimedRole(player);
 if(!role)throw Error("Estate is not ready");
 if(!Number.isSafeInteger(height)||height<1)throw Error("Invalid visit network");
 return {player,role,height};
}

// Read-only visitor view. The connected wallet stays the visitor; the host
// account is never used as a signing identity.
export async function readEstateVisitStellar({account,owner,wallet}={}){
 if(!validStellarAccount(account))throw Error("Connect your own wallet first");
 if(!validStellarAccount(owner)||account===owner)throw Error("Choose another player");
 if(!wallet?.read||!wallet.visitAllowed)throw Error("Visit lookup unavailable");
 await requireOpenVisit(wallet,owner);
 const {player,role,height}=await loadHost(wallet,owner);
 await requireOpenVisit(wallet,owner);
 return Object.freeze({realm:STELLAR_VISIT_REALM,visitor:account,owner,username:player.username,role,access:"visitor",canProduce:false,height});
}

export async function findEstateVisitStellar({account,search,wallet}={}){
 if(!validStellarAccount(account))throw Error("Connect your own wallet first");
 const name=String(search??"").trim();
 if(!validStellarAccount(name)&&!validUsername(name))throw Error("Enter a player username or wallet address");
 let owner=name;
 if(!validStellarAccount(name)){
  const found=await wallet.lookupUsername(name);
  owner=found?.owner??null;
  if(!validStellarAccount(owner))throw Error("Player not found or username lookup unavailable.");
 }
 const view=await readEstateVisitStellar({account,owner,wallet});
 if(!validStellarAccount(name)&&view.username.toLowerCase()!==name.toLowerCase())throw Error("Player identity changed; search again");
 return view;
}

export async function readEstateSceneStellar({account,owner,wallet}={}){
 const view=await readEstateVisitStellar({account,owner,wallet});
 const {player,role,height}=await loadHost(wallet,owner);
 if(role!==view.role||player.username!==view.username)throw Error("Estate is not ready");
 await requireOpenVisit(wallet,owner);
 return Object.freeze({...view,height,visual:visitVisual(player,role)});
}

export async function readOwnVisitPermissionStellar(scope,wallet){
 if(scope?.realm!==STELLAR_VISIT_REALM||scope.chainId!=="stellar-testnet"||!validStellarAccount(scope.account))throw Error("Invalid estate owner scope");
 if(!wallet?.visitAllowed)throw Error("Visit lookup unavailable");
 const permission=await wallet.visitAllowed(scope.account);
 if(permission?.allowed!==true&&permission?.allowed!==false)throw Error("Invalid visit permission");
 return permission.allowed===true;
}
