import {WORLD_V013_REALM} from "../app/chain/gno-rpc.mjs";
import {WORLD_V015_REALM,candidateReleaseReady} from "../app/chain/onboarding-v015.mjs";
import {verifiedV015Release} from "../app/chain/release-route.mjs";
// The caller cannot activate V015. Only the trusted, audited release constant
// determines whether its own on-chain character registry may be queried.
export function playerRealm(world,proof=verifiedV015Release){
 if(world==="v013")return WORLD_V013_REALM;
 if(world==="v015"&&candidateReleaseReady(proof))return WORLD_V015_REALM;
 return null;
}
export function activePlayerRealm(realm){
 return realm===playerRealm("v013")||realm===playerRealm("v015")&&realm!==null;
}
