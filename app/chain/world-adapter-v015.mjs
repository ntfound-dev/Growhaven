// Adapter for the existing farm scene and village sessions. All V015
// gameplay and package writes share one scoped manual wallet journal.
import {createRpc,GNO_CHAIN_ID,normalizeHash} from "./gno-rpc.mjs";
import {WORLD_V015_REALM} from "./onboarding-v015.mjs";
import {scopeKey} from "./contract.mjs";
import {createCandidatePackWallet} from "./pack-wallet-v015.mjs";
import {createWorldReader} from "./world-reader.mjs";
export function createV015WorldAdapter({rpc=createRpc(),transport, ...options}={}){
 const manual=transport??createCandidatePackWallet({rpc,...options});
 const reader=createWorldReader(rpc,WORLD_V015_REALM);
 function check(scope){
  const current=manual.scope();
  if(!current||current.realm!==WORLD_V015_REALM||current.chainId!==GNO_CHAIN_ID||!scope||scopeKey(current)!==scopeKey(scope))throw Error("V015 wallet scope changed");
  return current;
 }
 async function read(scope,fn){
  const current=check(scope),result=await fn(current.account);
  check(scope);return result;
 }
 async function combined(scope,before,assetBefore,board,market){
  return read(scope,async account=>{
   const [p,v]=await Promise.all([market?reader.marketProfile(account):reader.profile(account),board??reader.village({orderBefore:before,assetBefore})]);
   return {...v,...p,count:v.orderCount,nextBefore:v.nextOrder};
  });
 }
 return Object.freeze({
  reader,manual,
  connect:()=>manual.connect(),
  resume:()=>manual.resume(),
  recovery(scope){check(scope);return manual.pending();},
  profile:scope=>read(scope,account=>reader.profile(account)),
  quickProfile:scope=>read(scope,account=>reader.profile(account)),
  read:(scope,before,assetBefore)=>combined(scope,before,assetBefore,null,false),
  readVillage:(scope,before,assetBefore,previous)=>combined(scope,before,assetBefore,previous,true),
  submit(scope,command){check(scope);return manual.gameplay(command,true);},
  async receipt(scope,hash){check(scope);const pending=manual.pending();if(pending?.state!=="hash"||pending.hash!==normalizeHash(hash))throw Error("Unknown V015 transaction");return manual.receipt();},
  async acknowledgeUnknown(scope){check(scope);await manual.acknowledgeUnknown(true);},
  sessionStatus:()=>manual.sessionStatus?.()??{available:false},
  isDelegated:command=>manual.isDelegated?.(command)===true,
  enableGameplay(scope,confirmed,minutes){check(scope);return manual.enableGameplay(confirmed,minutes);},
  endGameplay(scope,confirmed){check(scope);return manual.endGameplay(confirmed);}
 });
}
