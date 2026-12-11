import {WORLD_V015_REALM,parseCosmeticPortfolio} from "../chain/onboarding-v015.mjs";
import {createRpc,validAddress,GNO_CHAIN_ID} from "../chain/gno-rpc.mjs";
import {decodeCandidateString} from "../chain/reader-v015.mjs";
import {attachCosmeticRig,outfitFromPortfolio} from "./cosmetic-rig-v015.mjs";
// One scoped read per confirmed profile revision. No timers, local ownership
// cache, signing or writes. Old worlds never construct the cosmetic rig.
export function bindSceneCosmetics(T,options,{rpc=createRpc()}={}){
 let rig=null,owner=null,key=null,epoch=0,adornments={};
 function reset(){adornments={};epoch++;key=null;owner=null;rig?.destroy();rig=null;}
 function sync(scope,height,confirmed){
  const valid=scope?.realm===WORLD_V015_REALM&&scope.chainId===GNO_CHAIN_ID&&validAddress(scope.account);
  if(!valid){if(owner!==null)reset();return;}
  if(owner!==scope.account){reset();owner=scope.account;}
  if(!confirmed||!Number.isSafeInteger(height)||height<1)return;
  const next=owner+":"+height;if(next===key)return;key=next;
  const token=++epoch,account=owner;
  void rpc.queryRealm(WORLD_V015_REALM,"CosmeticPortfolio",account).then(decodeCandidateString).then(parseCosmeticPortfolio).then(portfolio=>{
   if(token!==epoch||owner!==account)return;
   if(!portfolio.created){adornments={};rig?.destroy();rig=null;return;}
   rig??=attachCosmeticRig(T,options);
   rig.apply(portfolio);const outfit=outfitFromPortfolio(portfolio);adornments={hair:outfit.hair?.kind,accessory:outfit.accessory?.kind};
  }).catch(()=>{if(token===epoch){adornments={};rig?.destroy();rig=null;}});
 }
 return {sync,destroy:reset,adornments:()=>({...adornments})};
}
