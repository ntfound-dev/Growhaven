import {createGrowAdapter} from "../chain/grow-adapter.mjs";
import {growControls,growSummary} from "./grow-view.mjs";
const api=createGrowAdapter(),el=id=>document.getElementById(id),set=(id,value)=>{el(id).textContent=String(value)};
let scope=null,state=null,quote=null,busy=false;
function pending(){return scope?api.recovery(scope):null;}
function resetQuote(){quote=null;el("review").checked=false;set("quote-result","No quote");}
function render(){
 let record;try{record=pending()}catch(e){set("status",e.message);for(const node of document.querySelectorAll("button,input"))node.disabled=true;return;}
 const controls=growControls({available:api.available,scope,state,busy,pending:record,quote,quantity:el("quantity").value,reviewed:el("review").checked});
 for(const id of ["connect","refresh","quantity","quote","buy","claim","refund","receipt"])el(id).disabled=!controls[id];
 el("review").disabled=!controls.quote||!quote;
 el("recovery").hidden=!controls.recovery;el("recovery-check").disabled=busy;el("ack").disabled=!controls.recovery||busy||!el("recovery-check").checked;
 set("account",scope?.account??"No account connected");
 set("hash",record?.state==="hash"?"Pending hash: "+record.hash:"");
 const summary=growSummary(state);
 for(const [id,key] of Object.entries({"hero-balance":"balance",decision:"decision","unit-price":"unitPrice",limit:"limit",grant:"grant",released:"released",claimable:"claimable",refundable:"refundable",supply:"supply"}))set(id,summary?.[key]??"—");
 set("height",state?"Observed block "+state.height+" · latest-state reads":"No chain data loaded");
}
async function run(fn){if(busy)return;busy=true;render();try{await fn();}catch(e){set("status",e.message);}finally{busy=false;render();}}
async function load(){state=null;resetQuote();state=await api.read(scope);set("status","Chain state loaded. Review before signing.");}
el("connect").onclick=()=>run(async()=>{scope=null;state=null;resetQuote();scope=await api.connect();if(pending()){set("status","Resolve recovered wallet request before continuing.");return;}await load();});
el("refresh").onclick=()=>run(load);
el("quantity").oninput=()=>{resetQuote();render();};el("review").onchange=render;el("recovery-check").onchange=render;
el("quote").onclick=()=>run(async()=>{resetQuote();const whole=el("quantity").value,payment=await api.quote(scope,whole);quote={whole,payment};set("quote-result",payment+" ugnot for "+whole+" GROW (fee not included)");set("status","Exact quote obtained. Review the destination and payment in the wallet.");});
function submit(action,args){return run(async()=>{try{const r=await api.submit(scope,{action,args});state=null;resetQuote();set("status","Submitted. Check committed transaction before another action.");}catch(e){state=null;resetQuote();throw e;}});}
el("buy").onclick=()=>{if(!quote||!el("review").checked||quote.whole!==el("quantity").value)return;submit("BuyPresale",[quote.whole,quote.payment]);};
el("claim").onclick=()=>submit("ClaimSale",["public_presale"]);
el("refund").onclick=()=>submit("RefundPresale",[]);
el("receipt").onclick=()=>run(async()=>{const r=await api.receipt(scope,pending().hash);if(r.status==="pending"){set("status","Transaction not yet committed. Do not resend.");return;}try{await load();set("status","Transaction "+r.status+" at block "+r.height+".");}catch(e){set("status","Transaction "+r.status+" at block "+r.height+"; state refresh failed: "+e.message);}});
el("ack").onclick=()=>run(async()=>{if(!el("recovery-check").checked)return;api.acknowledgeUnknown(scope);el("recovery-check").checked=false;await load();});
if(api.available)set("network","Onyx · GROW");
render();
