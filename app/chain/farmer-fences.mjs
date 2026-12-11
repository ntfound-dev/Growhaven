import {WORLD_V012_REALM,WORLD_V013_REALM,isStarterWorldRealm} from "./gno-rpc.mjs";
import {starterLandTitle} from "../professions/farmer/farmer-care.mjs";
// No simulated stock, no implicit free fences. The deployed DecorationState is authoritative.
export function parseFencePortfolio(raw){
 const m=/^\("([^"\\]*)" string\)$/.exec(String(raw).trim());if(!m)throw Error("Invalid fence portfolio");
 if(m[1]==="unclaimed")return null;
 const [version,...rows]=m[1].split("|"),ids=new Set(),slots=new Set();
 if(version!=="v1"||rows.length>24)throw Error("Invalid fence portfolio");
 return rows.map(row=>{const [idRaw,kind,slotRaw,...extra]=row.split(","),id=Number(idRaw),slot=Number(slotRaw);if(extra.length||kind!=="fence"||!/^[1-9]\d{0,9}$/.test(idRaw)||!Number.isSafeInteger(id)||id>1000000000||! /^(0|[1-9]|1[0-2])$/.test(slotRaw)||ids.has(id)||slot>0&&slots.has(slot))throw Error("Invalid fence token");ids.add(id);if(slot)slots.add(slot);return {id,slot:slot?slot-1:null};});
}
export function farmerFenceState(profile){
 const f=profile?.business?.decor?.fence;
 return starterLandTitle(profile)&&profile.business?.primary==="Farmer"&&Array.isArray(f)&&f.length===12&&f.every(v=>typeof v==="boolean")?f:null;
}
export function farmerFenceDecision(session,index,clear){
 const p=session?.profile,f=farmerFenceState(p);
 const result=(label,reason="",command=null)=>({label,reason,command});
 if(!isStarterWorldRealm(session?.scope?.realm)||!session.snapshot?.claimed||!f||!Number.isInteger(index)||index<0||index>=12)return result("Fence unavailable","Sync farm");
 const installed=f[index],label=installed?"Remove fence":"Place fence";
 if(session.busy||session.pending)return result(label,"Wallet busy");
 const b=p.business;
 if(session.scope.realm===WORLD_V013_REALM){
  const owned=p.fenceNFTs;if(!Array.isArray(owned)||f.some((v,i)=>v!==owned.some(t=>t.slot===i)))return result(label,"Sync fence NFTs");
  if(installed){const t=owned.find(t=>t.slot===index);return result(label,"",{action:"RemoveFenceNFT",args:[t.id,index]});}
  const t=owned.find(t=>t.slot===null);if(!t)return result(label,"Buy a fence NFT from Craftsman");if(!clear)return result(label,"Step away from fence");return result(label,"",{action:"InstallFenceNFT",args:[t.id,index]});
 }
 if(installed){if(!Number.isSafeInteger(b.used)||!Number.isSafeInteger(b.capacity)||b.used>=b.capacity)return result(label,"Warehouse full");}
 else{if(!Number.isSafeInteger(b.stock?.fence)||b.stock.fence<1)return result(label,"Buy a fence from Craftsman");if(!clear)return result(label,"Step away from fence");}
 return result(label,"",{action:installed?"RemoveDecorationAt":"PlaceDecorationAt",args:["fence",index]});
}
