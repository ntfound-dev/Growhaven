import {releaseFarm,releaseVillage} from "../chain/release-route.mjs";
const gateByRole=Object.freeze({Farmer:"farm",Rancher:"ranch",Chef:"well",Craftsman:"workshop"});
const labels=Object.freeze({farm:"Farm Gate",ranch:"Ranch Gate",well:"Chef Gate",workshop:"Craftsman Gate"});
// Use the currently scoped profile, not a query parameter or a previous wallet.
export function professionGate(state,release,{estate=false,realm}={}){
 if(estate)return {id:"farm",label:"Village Gate",href:releaseVillage(release)};
 const scope=state?.scope??state?.appearanceScope;
 const live=state?.data,cache=state?.lastKnownProfile;
 const profile=scope?.account&&scope.realm===realm?(live?.account===scope.account?live:cache?.account===scope.account?cache:null):null;
 const role=profile?.inventory?.claimed?profile.inventory.role:null;
 const starter=profile?.starter;
 const id=(!starter||starter.state==="CLAIMED"&&starter.role===role)&&Object.hasOwn(gateByRole,role)?gateByRole[role]:"farm";
 return {id,label:labels[id],href:id==="ranch"?releaseFarm(release,"rancher"):id==="well"?releaseVillage(release,"chef"):id==="workshop"?releaseVillage(release,"craftsman"):releaseFarm(release,"starter")};
}
