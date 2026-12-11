import {createGnoAdapter} from "../../chain/gno.mjs";
import {createFarmSession} from "../../chain/farm-session.mjs";
const session=createFarmSession(createGnoAdapter());
const el=id=>document.getElementById(id);
const set=(id,value)=>{el(id).textContent=String(value);};
const actions=[...document.querySelectorAll("[data-action]")];
let working=false;
function render(){
 const {scope,snapshot,pending}=session.state();
 const locked=working||!!pending;
 set("farm-account",scope?.account??"Not connected");
 set("farm-state",pending?"Pending transaction":snapshot?(snapshot.claimed?"Claimed":"Not claimed"):"Not loaded");
 for(const key of ["coins","seeds","wheat"])set("farm-"+key,snapshot?.claimed?snapshot[key]:"—");
 const p=snapshot?.claimed?snapshot.plots[Number(el("farm-plot").value)]:null;
 set("plot-state",p?(p.ready?"Ready time: "+new Date(p.ready*1000).toLocaleString()+(p.watered?" · Watered":""):"Empty plot"):"No claimed plot loaded.");
 el("farm-connect").disabled=locked;
 el("farm-refresh").disabled=locked||!scope;
 el("farm-check-tx").disabled=working||!pending;
 for(const button of actions) {
   const action=button.dataset.action;
   button.disabled=locked||!snapshot||(action==="claim"?snapshot.claimed:!snapshot.claimed);
 }
}
async function task(fn){
 if(working)return;
 working=true;render();
 try{await fn();}catch(e){set("farm-message",e.message);}
 finally{working=false;render();}
}
el("farm-connect").onclick=()=>task(async()=>{set("farm-message","Connecting to Adena and reading Onyx…");await session.connect();set("farm-message","Chain state loaded.");});
el("farm-refresh").onclick=()=>task(async()=>{await session.refresh();set("farm-message","Chain state refreshed.");});
el("farm-plot").onchange=render;
for(const button of actions)button.onclick=()=>task(async()=>{
 set("farm-message","Review and approve the transaction in Adena.");
 const action=button.dataset.action;
 const receipt=await session.submit(action,["plant","water","harvest"].includes(action)?Number(el("farm-plot").value):undefined);
 set("farm-hash",receipt.hash);set("farm-message","Pending. Check transaction before sending another.");
});
el("farm-check-tx").onclick=()=>task(async()=>{
 const r=await session.check();
 set("farm-message",r.status==="pending"?"Still pending. Check again shortly.":r.status+" at block "+r.height+(r.refreshFailed?". Refresh chain state before another action.":". Chain state refreshed."));
});
render();
