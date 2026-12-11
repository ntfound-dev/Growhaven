import {WORLD_V015_REALM,candidateReleaseReady} from "./onboarding-v015.mjs";
import {validAddress} from "./gno-rpc.mjs";
import {PACK_TREASURY} from "./pack-checkout-v015.mjs";
import {verifiedV015Release} from "./release-route.mjs";
import {createV015WorldAdapter} from "./world-adapter-v015.mjs";

// A direct URL does not authorize a candidate wallet or a legacy fallback.
// Only an audited, source-controlled release proof may enable the candidate.
export function candidateSceneReady(proof=verifiedV015Release){
 return candidateReleaseReady(proof)&&validAddress(proof.worldActor)&&proof.worldActor!==PACK_TREASURY;
}
export function createCandidateSceneAdapter({proof=verifiedV015Release,makeAdapter=createV015WorldAdapter,...options}={}){
 if(!candidateSceneReady(proof))throw Error("V0.1.5 is not yet verified for gameplay");
 const readiness=async()=>proof;
 const gameplayFactory=proof.sessionPolicyVerified===true?async settings=>{
  const sdk=await import("../assets/gameplay-sdk.mjs?v=session12");
  return sdk.createGameplaySession({sdk,adena:globalThis.adena,...settings,realm:WORLD_V015_REALM,candidateReadiness:readiness});
 }:null;
 return makeAdapter({...options,verifiedWorldActor:proof.worldActor,readiness,gameplayFactory});
}
