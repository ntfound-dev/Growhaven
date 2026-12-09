import {WORLD_V012_REALM} from "./gno-rpc.mjs";
import {starterLandTitle} from "../assets/farmer-care.mjs";
// No simulated stock, no implicit free fences. The deployed DecorationState is authoritative.
export function farmerFenceState(profile){
 const f=profile?.business?.decor?.fence;
 return starterLandTitle(profile)&&profile.business?.primary==="Farmer"&&Array.isArray(f)&&f.length===12&&f.every(v=>typeof v==="boolean")?f:null;
}
export function farmerFenceDecision(session,index,clear){
 const p=session?.profile,f=farmerFenceState(p);
 const result=(label,reason="",command=null)=>({label,reason,command});
 if(session?.scope?.realm!==WORLD_V012_REALM||!session.snapshot?.claimed||!f||!Number.isInteger(index)||index<0||index>=12)return result("Fence unavailable","Sync farm");
 const installed=f[index],label=installed?"Remove fence":"Place fence";
 if(session.busy||session.pending)return result(label,"Wallet busy");
 const b=p.business;
 if(installed){if(!Number.isSafeInteger(b.used)||!Number.isSafeInteger(b.capacity)||b.used>=b.capacity)return result(label,"Warehouse full");}
 else{if(!Number.isSafeInteger(b.stock?.fence)||b.stock.fence<1)return result(label,"Buy a fence from Craftsman");if(!clear)return result(label,"Step away from fence");}
 return result(label,"",{action:installed?"RemoveDecorationAt":"PlaceDecorationAt",args:["fence",index]});
}
