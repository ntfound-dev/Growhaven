import {createRpc} from "../chain/gno-rpc.mjs";
import {createAdena} from "../chain/adena.mjs";
import {inspectNetwork,inspectWallet} from "../chain/readiness.mjs";
const el=id=>document.getElementById(id);
const set=(id,value)=>{el(id).textContent=String(value);};
function task(id,work) {
  el(id).addEventListener("click",async()=>{
    if(el(id).disabled)return;
    el(id).disabled=true;
    try {await work();} finally {el(id).disabled=false;}
  });
}
task("check",async()=>{
  set("height","—");set("network-status","Checking Onyx…");
  try {
    const result=await inspectNetwork(createRpc());
    set("height",result.height);set("network-status","RPC responded on "+result.chainId);
  } catch(e) {set("network-status","RPC check failed: "+e.message);}
});
task("connect",async()=>{
  for(const id of ["address","balance","realm"])set(id,"—");
  set("wallet-status","Open Adena and approve growhaven-pi.vercel.app. If no approval appears, check whether the wallet is unlocked.");
  try {
    const result=await inspectWallet(createAdena());
    set("address",result.address);set("balance",result.coins??"Unavailable");
    set("realm",result.realm);set("wallet-status","Wallet reports Onyx. No transaction sent.");
  } catch(e) {set("wallet-status",e.message);}
});
