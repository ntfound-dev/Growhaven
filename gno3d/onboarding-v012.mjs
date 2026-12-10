import {releaseVersion,releaseFarm,releaseVillage} from "./chain/release-route.mjs";
import {createCharacterV012Adapter,createCharacterV013Adapter,validReferralCode,renameCharacterError} from "./chain/character-v012.mjs";
const params=new URLSearchParams(location.search),version=releaseVersion(params.get("ref")?"v013":params.get("release"));
const v013=version==="v013";
const api=v013?createCharacterV013Adapter():createCharacterV012Adapter(),el=id=>document.getElementById(id);
if(v013){el("enter-link").href=releaseFarm(version);el("public-village-link").href=releaseVillage(version);el("release-label").textContent="Onyx · V0.1.3";el("release-note").hidden=false;el("referral-field").hidden=false;const code=new URLSearchParams(location.search).get("ref");if(validReferralCode(code))el("referral-code").value=code;}
let scope=null,p=null,busy=false;
const status=(s,type="")=>{el("status").textContent=s;el("status").dataset.state=type;};
const starterLabel=p=>p?.starter?.state==="CLAIMED"?"Starter pack claimed: "+p.starter.role:p?.starter?.state==="AVAILABLE"?"Starter pack ready to claim":p?.snapshot?.claimed?"Your adventure has begun":"Your first homestead awaits";
function render(){
 const pending=scope?api.pending(scope):null;
 el("connect").disabled=busy||!!pending;el("connect").hidden=!!scope;el("switch-wallet").disabled=busy||!!pending;el("wallet-details").hidden=!scope;if(pending)el("wallet-details").open=true;el("account").hidden=!scope;el("sync").hidden=!scope;el("sync").disabled=busy||!scope||!!pending;
 el("receipt").hidden=!(pending?.state==="hash"||pending?.state==="request"&&pending.correlation);el("receipt").disabled=busy;
 el("recover").hidden=pending?.state!=="request";el("recover").disabled=busy;
 el("character").hidden=!p;
 const lock=busy||!!pending;
 const character=p?.character,nowSeconds=Math.floor(Date.now()/1000),rename=el("rename-character"),name=el("rename-name"),error=renameCharacterError(character,name.value,nowSeconds);rename.hidden=!v013||!character;if(rename.hidden)rename.open=false;name.disabled=lock||!character||nowSeconds<character.renameAvailableAt;el("rename-submit").disabled=lock||!!error;el("rename-hint").textContent=character&&nowSeconds<character.renameAvailableAt?"Next change: "+new Date(character.renameAvailableAt*1000).toLocaleString():error||"Username changes are limited to once every 30 days.";
 el("create").hidden=!!p?.character;el("identity-card").hidden=!p?.character;el("identity").textContent=p?.character?p.character.username+" (Player #"+p.character.id+")":"";el("starter-summary").textContent=starterLabel(p);if(p?.character)el("character-avatar").src="./assets/farmer-"+p.character.gender+".webp";
 el("claim").hidden=!p?.character||p?.snapshot.claimed;el("claim-card").hidden=el("claim").hidden;el("claim").disabled=lock;el("claim").textContent=lock?"Preparing your farm…":"Claim my farm";
 for(const b of el("create").querySelectorAll("button,input"))b.disabled=lock;
 el("starter-progress").hidden=!p?.snapshot.claimed;el("tutorial").hidden=!p?.snapshot.claimed||p?.starter?.state==="CLAIMED";
 el("profession").hidden=!p?.snapshot.claimed;
 el("enter").hidden=lock||!p?.snapshot.claimed||!!p.inventory?.role&&p.starter?.state!=="CLAIMED";
 if(!p?.snapshot.claimed)return;
 const plot=p.snapshot.plots[0],now=Math.floor(Date.now()/1000);
 el("balance").textContent=p.snapshot.coins+" Coin, "+p.snapshot.seeds+" seeds, "+p.snapshot.wheat+" wheat";
 el("crop").textContent=plot.ready===0?"Plot 1: empty":plot.ready<=now?"Plot 1: ready to harvest":"Plot 1: growing until "+new Date(plot.ready*1000).toLocaleTimeString();
 for(const b of document.querySelectorAll("[data-act]")){const a=b.dataset.act;b.disabled=lock||!(a==="Plant"?plot.ready===0&&p.snapshot.seeds>0:a==="Water"?plot.ready>now&&!plot.watered:a==="Harvest"?plot.ready>0&&plot.ready<=now:a==="SellWheat"?p.snapshot.wheat>0:p.snapshot.coins>=4);}
 const tutorialDone=/^v1\|true\|true\|(?:true|false)$/.test(p.tutorial);
 el("roles").hidden=!!p.inventory.role;
 for(const b of el("roles").querySelectorAll("button"))b.disabled=lock||!tutorialDone;
 el("starter-status").textContent=p.inventory.role?p.inventory.role+" · "+p.starter.state:tutorialDone?"Your profession is permanent. Choose carefully.":"Harvest and sell wheat to unlock professions.";
 el("pack").hidden=p.starter.state!=="AVAILABLE";el("pack").disabled=lock;
 el("property").textContent=p.propertyId?"Starter property NFT #"+p.propertyId:"";
}
async function run(fn){if(busy)return;busy=true;render();try{await fn();}catch(e){status(e.message,"error");}finally{busy=false;render();}}
async function sync(){p=await api.profile(scope);if(p.starter.state==="AVAILABLE")el("starter-progress").open=true;status("Welcome to Growhaven.","ready");}
async function checkPending(){
 const pending=api.pending(scope);if(!pending)return false;
 if(pending.state==="request"){
  if(!pending.correlation){status("Wallet response missing. Review Adena Activity, then sync. Do not resend.");return false;}
  if(!await api.recoverRequest(scope)){status("Checking Onyx for your wallet request. Do not resend.");return false;}
 }
 const r=await api.receipt(scope);
 if(r.status==="pending"){status("Waiting for Onyx confirmation. Do not resend.");return false;}
 p=null;render();
 try{await sync();status(r.status==="confirmed"?"Confirmed on Onyx.":"Transaction failed. State synced.",r.status==="confirmed"?"":"error");}
 catch(e){status((r.status==="confirmed"?"Transaction confirmed.":"Transaction failed.")+" Profile sync unavailable. Tap Sync to refresh; do not resend.","error");}
 return true;
}
function submit(action,args=[]){return run(async()=>{if(!scope||api.pending(scope))return;if(!confirm("Approve "+action+" in Adena?"))return;status("Confirm in Adena. Preparing your adventure…","working");try{await api.submit(scope,{action,args},true);}catch(e){if(!api.pending(scope))throw e;status("Wallet response missing. Checking the original request; do not resend.");}
 for(let i=0;i<4;i++){if(await checkPending())return;if(!api.pending(scope)?.correlation&&api.pending(scope)?.state==="request")return;await new Promise(resolve=>setTimeout(resolve,1500));}status("Confirmation pending. Use Check transaction; do not resend.");});}
el("connect").onclick=()=>run(async()=>{p=null;scope=null;scope=await api.connect();el("account").textContent=scope.account;await sync();});
el("switch-wallet").onclick=el("connect").onclick;
el("sync").onclick=()=>run(sync);
el("receipt").onclick=()=>run(checkPending);
el("recover").onclick=()=>run(async()=>{if(confirm("Only continue after reviewing Adena Activity and confirming the unknown request is resolved. Clear local recovery record?")){api.acknowledgeUnknown(scope,true);await sync();}});
el("create").onsubmit=e=>{e.preventDefault();const args=[el("username").value,el("create").elements.gender.value,1],code=v013?el("referral-code").value.trim():"";if(code&&!validReferralCode(code)){status("Invalid invitation code.","error");return;}submit(code?"CreateCharacterWithReferral":"CreateCharacter",code?[...args,code]:args);};
el("rename-name").oninput=render;
el("rename-form").onsubmit=e=>{e.preventDefault();if(!v013||busy||!scope||api.pending(scope))return;const name=el("rename-name").value.trim(),error=renameCharacterError(p?.character,name,Math.floor(Date.now()/1000));if(error){status(error,"error");return;}void submit("RenameCharacter",[name]);};
el("claim").onclick=()=>submit("Claim");
el("pack").onclick=()=>submit("ClaimProfessionStarter");
for(const b of document.querySelectorAll("[data-act]"))b.onclick=()=>submit(b.dataset.act,["Plant","Water","Harvest"].includes(b.dataset.act)?[0]:[]);
for(const b of document.querySelectorAll("[data-role]"))b.onclick=()=>submit("SelectProfession",[b.dataset.role]);
setInterval(render,1000);render();
// Read-only resume: never request wallet permission or submit a transaction automatically.
void run(async()=>{try{scope=await api.resume();}catch{return;}el("account").textContent=scope.account;if(api.pending(scope)){await checkPending();if(api.pending(scope)){p=await api.profile(scope);render();}}else await sync();});
function resumePending(){if(busy||!scope||document.hidden)return;const pending=api.pending(scope);if(pending?.state==="hash"||pending?.correlation)void run(checkPending);}
window.addEventListener("focus",resumePending);
document.addEventListener("visibilitychange",resumePending);
setInterval(resumePending,5000);
