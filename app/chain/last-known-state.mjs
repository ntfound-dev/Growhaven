import {validAddress,validRealm,GNO_CHAIN_ID} from "./gno-rpc.mjs";

// Display-only snapshots. Never consult this store to authorize a chain write.
export function lastKnownState(storage){
 const store=()=>storage??globalThis.localStorage;
 const key=(scope,kind)=>{
  if(scope?.chainId!==GNO_CHAIN_ID||!validRealm(scope?.realm)||!validAddress(scope?.account))return null;
  if(!["character","profile"].includes(kind))return null;
  return "growhaven:last-known:v1:"+JSON.stringify([scope.chainId,scope.realm,scope.account,kind]);
 };
 const valid=(scope,kind,value)=>kind==="character"?
  !!value&&value.owner===scope.account&&typeof value.username==="string"&&["male","female"].includes(value.gender):
  !!value&&value.account===scope.account&&Number.isSafeInteger(value.height)&&value.height>0&&
  typeof value.inventory?.claimed==="boolean"&&typeof value.snapshot?.claimed==="boolean"&&
  value.snapshot.claimed===value.inventory.claimed&&(!value.character||valid(scope,"character",value.character));
 function read(scope,kind){
  try{const k=key(scope,kind);if(!k)return null;
   const raw=store()?.getItem(k);if(!raw||raw.length>524288)return null;
   const entry=JSON.parse(raw);
   return entry?.version===1&&Number.isSafeInteger(entry.savedAt)&&entry.savedAt>0&&valid(scope,kind,entry.value)?entry:null;
  }catch{return null;}
 }
 function save(scope,kind,value){
  try{const k=key(scope,kind);if(!k||!valid(scope,kind,value))return false;
   const prior=read(scope,kind);
   if(kind==="profile"&&prior&&prior.value.height>value.height)return false;
   const raw=JSON.stringify({version:1,savedAt:Date.now(),value});
   if(raw.length>524288)return false;
   const s=store();if(!s)return false;s.setItem(k,raw);return true;
  }catch{return false;}
 }
 function clear(scope,kind){try{const k=key(scope,kind);if(k)store()?.removeItem(k);}catch{/* Storage is optional. */}}
 return {read,save,clear};
}
