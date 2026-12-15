import {WORLD_V015_REALM,candidateReleaseReady} from "./onboarding-v015.mjs";
import {WORLD_V012_REALM,WORLD_V013_REALM} from "./gno-rpc.mjs";
// Beta default; explicit V012 remains for isolated historical regression tests.
export const defaultRelease="v013";
// Replace only after exact public World/Market activation, actor and release audit.
// Never derive a deployment proof from query parameters or browser storage.
export const verifiedV015Release=null;
export const v015Readiness=async()=>verifiedV015Release;
export function releaseVersion(value,proof=verifiedV015Release){return value==="v015"&&candidateReleaseReady(proof)?"v015":value==="v013"?"v013":value==="v012"?"v012":defaultRelease;}
// Explicitly enable registration only after the new release and its referral ABI are audited.
export const referralRegistrationReady=(version,proof=verifiedV015Release)=>version==="v015"&&candidateReleaseReady(proof)&&proof.referralRegistration===true;
export const releaseRealm=(version,proof)=>({v012:WORLD_V012_REALM,v013:WORLD_V013_REALM,v015:WORLD_V015_REALM})[releaseVersion(version,proof)];
export const releaseMode=(version,proof)=>"world-"+releaseVersion(version,proof);
export const releaseHome=(version,proof)=>"./?release="+releaseVersion(version,proof)+"#account-setup";
export const releaseFarm=(version,workspace,proof)=>"./play.html?mode="+releaseMode(version,proof)+(workspace?"&workspace="+encodeURIComponent(workspace):"");
export const releaseVillage=(version,estate,proof)=>"./village.html?realm="+releaseVersion(version,proof)+(estate?"&estate="+encodeURIComponent(estate):"");

 // Direct entry is selected only after confirmed permanent profession.
 export function professionEntryV015(profession,proof){
  if(releaseVersion("v015",proof)!=="v015"||profession?.state!=="CLAIMED"||profession.claimed!==true)return null;
  switch(profession.role){
   case "Farmer":return releaseFarm("v015","starter",proof);
   case "Rancher":return releaseFarm("v015","rancher",proof);
   case "Chef":return releaseVillage("v015","chef",proof);
   case "Craftsman":return releaseVillage("v015","craftsman",proof);
   default:return null;
  }
 }

 
// V0.1.3 keeps the first-harvest contract gate, then sends each claimed role
// to its own work area. The profile must be chain-confirmed and starter-complete.
export function professionEntryV013(profile){
 if(releaseVersion("v013")!=="v013"||profile?.snapshot?.claimed!==true||profile?.inventory?.claimed!==true)return null;
 const role=profile.inventory.role;
 if(!role||profile.starter?.state!=="CLAIMED"||profile.starter.role!==role)return null;
 switch(role){
  case "Farmer":return releaseFarm("v013","starter");
  case "Rancher":return releaseFarm("v013","rancher");
  case "Chef":return releaseVillage("v013","chef");
  case "Craftsman":return releaseVillage("v013","craftsman");
  default:return null;
 }
}

// Compare the actual route, not serialized query parameter order.
export function atProfessionDestination(current,destination){
 const actual=new URL(current),expected=new URL(destination,actual);
 if(actual.origin!==expected.origin||actual.pathname!==expected.pathname)return false;
 for(const key of new Set(expected.searchParams.keys())){
  const a=actual.searchParams.getAll(key),b=expected.searchParams.getAll(key);
  if(a.length!==b.length||a.some((value,i)=>value!==b[i]))return false;
 }
 return true;
}
