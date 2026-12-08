import {createCharacterV012Adapter} from "./chain/character-v012.mjs";
const api=createCharacterV012Adapter(),el=id=>document.getElementById(id);
let scope=null,p=null,busy=false;
const status=s=>el("status").textContent=s;
function render(){
 const pending=scope?api.pending(scope):null;
 el("connect").disabled=busy;el("sync").disabled=busy||!scope;
 el("receipt").hidden=pending?.state!=="hash";el("receipt").disabled=busy;
 el("recover").hidden=pending?.state!=="request";el("recover").disabled=busy;
 el("character").hidden=!p;
 const lock=busy||!!pending;
 el("create").hidden=!!p?.character;el("identity").textContent=p?.character?"#"+p.character.id+" · "+p.character.username+" · "+p.character.gender:"";
 el("claim").hidden=!p?.character||p?.snapshot.claimed;el("claim").disabled=lock;
 for(const b of el("create").querySelectorAll("button,input"))b.disabled=lock;
 el("tutorial").hidden=!p?.snapshot.claimed;
 el("profession").hidden=!p?.snapshot.claimed;
 el("enter").hidden=lock||!p?.snapshot.claimed||!!p.inventory?.role&&p.starter?.state!=="CLAIMED";
 if(!p?.snapshot.claimed)return;
 const plot=p.snapshot.plots[0],now=Math.floor(Date.now()/1000);
 el("balance").textContent=p.snapshot.coins+" Coin · "+p.snapshot.seeds+" seeds · "+p.snapshot.wheat+" wheat";
 el("crop").textContent=plot.ready===0?"Plot 1 · empty":plot.ready<=now?"Plot 1 · ready to harvest":"Plot 1 · growing until "+new Date(plot.ready*1000).toLocaleTimeString();
 for(const b of document.querySelectorAll("[data-act]")){const a=b.dataset.act;b.disabled=lock||!(a==="Plant"?plot.ready===0&&p.snapshot.seeds>0:a==="Water"?plot.ready>now&&!plot.watered:a==="Harvest"?plot.ready>0&&plot.ready<=now:a==="SellWheat"?p.snapshot.wheat>0:p.snapshot.coins>=4);}
 const tutorialDone=/^v1\|true\|true\|(?:true|false)$/.test(p.tutorial);
 el("roles").hidden=!!p.inventory.role;
 for(const b of el("roles").querySelectorAll("button"))b.disabled=lock||!tutorialDone;
 el("starter-status").textContent=p.inventory.role?p.inventory.role+" · "+p.starter.state:tutorialDone?"Your profession is permanent. Choose carefully.":"Harvest and sell wheat to unlock professions.";
 el("pack").hidden=p.starter.state!=="AVAILABLE";el("pack").disabled=lock;
 el("property").textContent=p.propertyId?"Starter property NFT #"+p.propertyId:"";
}
async function run(fn){if(busy)return;busy=true;render();try{await fn();}catch(e){status(e.message);}finally{busy=false;render();}}
async function sync(){p=await api.profile(scope);status("Onyx state synced.");}
function submit(action,args=[]){return run(async()=>{if(!scope)return;if(!confirm("Approve "+action+" in Adena?"))return;await api.submit(scope,{action,args},true);status("Transaction submitted. Check confirmation before continuing.");});}
el("connect").onclick=()=>run(async()=>{scope=await api.connect();p=null;el("account").textContent=scope.account;await sync();});
el("sync").onclick=()=>run(sync);
el("receipt").onclick=()=>run(async()=>{const r=await api.receipt(scope);if(r.status==="pending")status("Waiting for Onyx confirmation.");else{await sync();status(r.status==="confirmed"?"Confirmed on Onyx.":"Transaction failed. State synced.");}});
el("recover").onclick=()=>run(async()=>{if(confirm("Only continue after reviewing Adena Activity and confirming the unknown request is resolved. Clear local recovery record?")){api.acknowledgeUnknown(scope,true);await sync();}});
el("create").onsubmit=e=>{e.preventDefault();submit("CreateCharacter",[el("username").value,el("create").elements.gender.value,1]);};
el("claim").onclick=()=>submit("Claim");
el("pack").onclick=()=>submit("ClaimProfessionStarter");
for(const b of document.querySelectorAll("[data-act]"))b.onclick=()=>submit(b.dataset.act,["Plant","Water","Harvest"].includes(b.dataset.act)?[0]:[]);
for(const b of document.querySelectorAll("[data-role]"))b.onclick=()=>submit("SelectProfession",[b.dataset.role]);
setInterval(render,1000);render();
