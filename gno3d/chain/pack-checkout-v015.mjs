// Read-only quote/receipt guards for V015 paid packs. No signing, approvals
// or wallet integration until the live World actor is independently verified.
import {candidateReleaseReady,parseGrowPackCatalog} from "./onboarding-v015.mjs";
export const PACK_TREASURY="g1l5kva07u4nvgltzv7hvjtpemnku8fr9lxr3p0t";
const invalid=()=>{throw Error("Changed or invalid GROW package quote");};
export function reviewPack({catalog,terms,id,owner,treasury,preview,receipt,balance,allowance,readiness}={}){
 if(!candidateReleaseReady(readiness))throw Error("V0.1.5 release not ready");
 const parsed=parseGrowPackCatalog(catalog),pack=parsed.packs.find(p=>p.id===id);
 if(!pack||parsed.availability!=="AVAILABLE"||typeof owner!=="string"||!/^g1[02-9ac-hj-np-z]{38}$/.test(owner)||treasury!==PACK_TREASURY||owner===treasury)invalid();
 const expected=catalog.split("\n").find(row=>row.startsWith(id+"|"));
 if(terms!=="v1|AVAILABLE|"+expected)invalid();
 if(preview!=="eligible"||receipt!=="missing")throw Error("Package is not eligible for purchase");
 if(typeof balance!=="bigint"||typeof allowance!=="bigint"||balance<0n||allowance<0n)invalid();
 const amount=BigInt(pack.microGrow);
 return {pack,treasury,amount,status:balance<amount?"insufficient-balance":allowance===amount?"review-payment":allowance===0n?"review-approval":"revoke-existing-allowance"};
}
export function verifyPackReceipt({id,amount,receipt,allowance,transactionConfirmed}={}){
 if(transactionConfirmed!==true||typeof amount!=="bigint"||amount<=0n||receipt!=="v1|"+id+"|"+String(amount)||allowance!==0n)throw Error("Purchase not verified; refresh wallet and inventory");
 return true;
}
