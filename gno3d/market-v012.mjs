import {createMarketV012Adapter} from "./chain/market-v01-adapter.mjs";
import {marketCommand,marketPayment} from "./chain/market-v01-contract.mjs";
import {readMarketPageV012,readConversionV012,formatMicro,readActiveOrders,serviceQuote} from "./chain/market-v012-reader.mjs";
const api=createMarketV012Adapter(),el=id=>document.getElementById(id);
let tab=new URLSearchParams(location.search).get("tab")==="nft"?"nft":"goods",scope=null,funds=null,rows=[],next=0,command=null,busy=false,conversion=null,activeOrders=[];
const status=s=>el("status").textContent=s;
const pending=()=>scope?api.recovery(scope):null;
function node(tag,text){const n=document.createElement(tag);n.textContent=text;return n;}
function button(label,fn,disabled){const b=node("button",label);b.type="button";b.onclick=fn;b.disabled=!!disabled;return b;}
function render(){const lock=busy||!!pending(),root=el("content");el("connect").disabled=busy;el("sync").disabled=lock;el("check").hidden=pending()?.state!=="hash";el("check").disabled=busy;el("recover").hidden=pending()?.state!=="request";el("recover").disabled=busy;el("revoke").hidden=!funds||funds.allowance===0n;el("revoke").disabled=lock;
 el("funds").textContent=funds?formatMicro(funds.balance)+" GROW · allowance "+formatMicro(funds.allowance):"GROW balance —";
 for(const b of document.querySelectorAll("[data-tab]")){b.disabled=lock;b.setAttribute("aria-pressed",String(b.dataset.tab===tab));}
 root.replaceChildren(node("h2",({goods:"Produce listings",nft:"NFT listings",orders:"Player requests",convert:"Coin conversion",services:"Services"})[tab]));
 if(tab==="convert"){root.append(node("p",conversion?"Reserve: "+formatMicro(conversion.reserve)+" GROW · Your Coin: "+conversion.coins:"Connect and refresh to read the pool."));root.append(button(conversion?.command?"Convert 1,000 Coin → 0.1 GROW":"Conversion unavailable",()=>review(conversion.command),lock||!conversion?.command));}
 else if(tab==="services"){root.append(node("p","Find a Chef or Craftsman by wallet address and read the exact on-chain offer."));}
 else{if(!rows.length)root.append(node("p","No open offers on this page."));for(const r of rows){const card=node("section","");card.append(node("strong",r.label),node("p",formatMicro(r.amount)+" GROW · "+r.owner.slice(-6)));const mine=scope?.account===r.owner;card.append(button(mine?"Cancel":tab==="orders"?"Accept request":"Buy",()=>review(mine?r.cancel:r.command),lock||!scope));root.append(card);}if(next)root.append(button("Next page",()=>run(()=>load(next)),lock));}
 if(tab==="orders"&&scope){root.append(node("h2","My active requests"));for(const r of activeOrders){const card=node("section","");card.append(node("strong",r.label),node("p",r.status+" · "+formatMicro(r.amount)+" GROW"));for(const c of r.actions)card.append(button(({DeliverGrowOrder:"Deliver & receive GROW",ReleaseGrowOrder:"Release request",CancelGrowOrder:"Cancel & refund",ExpireGrowOrder:"Expire & refund"})[c.action],()=>review(c),lock));root.append(card);}}
 el("services").hidden=tab!=="services";for(const b of el("services").querySelectorAll("input,button"))b.disabled=lock||!scope;
 el("publish").hidden=tab==="convert"||tab==="services";for(const b of el("form").querySelectorAll("input,button"))b.disabled=lock||!scope;
 el("review").hidden=!command;if(command){const required=marketPayment(command);el("terms").textContent=command.action+" · "+command.args.join(" · ")+(required?" · total payment "+formatMicro(required)+" GROW":"");el("approve").hidden=required===0n;el("approve").disabled=lock||!funds||funds.allowance!==0n||funds.balance<required;el("submit").disabled=lock||!scope||!funds||required>0n&&(funds.allowance!==required||funds.balance<required);el("cancel").disabled=lock;}
}
async function load(start=1){if(scope)funds=await api.funds(scope);if(tab==="convert"){conversion=scope?await readConversionV012(scope.account):null;rows=[];next=0;}else if(tab==="services"){rows=[];next=0;}else{const p=await readMarketPageV012(tab,start);rows=p.rows;next=p.next;}activeOrders=tab==="orders"&&scope?await readActiveOrders(scope.account):[];status("Synced with Onyx.");}
async function run(fn){if(busy)return;busy=true;render();try{await fn();}catch(e){status(e.message);}finally{busy=false;render();}}
function review(c){command=marketCommand(c);render();}
el("connect").onclick=()=>run(async()=>{scope=await api.connect();funds=null;command=null;el("account").textContent=scope.account;await load();});
el("sync").onclick=()=>run(()=>load());el("check").onclick=()=>run(async()=>{const p=pending(),r=await api.receipt(scope,p.hash);if(r.status==="pending"){status("Pending on Onyx.");return;}await load();status(r.status==="confirmed"?"Confirmed. Review the next step.":"Failed on-chain.");});
el("recover").onclick=()=>run(async()=>{if(confirm("Only clear after checking Adena Activity and resolving the unknown request.")){api.acknowledgeUnknown(scope,true);await load();}});
el("revoke").onclick=()=>run(async()=>{if(confirm("Revoke remaining GROW allowance?")){await api.revoke(scope,true);status("Submitted. Check transaction.");}});
el("approve").onclick=()=>run(async()=>{if(confirm("Approve exactly "+formatMicro(marketPayment(command))+" GROW to the verified marketplace?")){await api.approve(scope,command,true);status("Approval submitted. Check confirmation before purchase.");}});
el("submit").onclick=()=>run(async()=>{if(confirm("Submit this exact "+command.action+" transaction in Adena?")){await api.submit(scope,command,true);command=null;status("Submitted. Check transaction.");}});
el("cancel").onclick=()=>{command=null;render();};
for(const b of document.querySelectorAll("[data-tab]"))b.onclick=()=>run(async()=>{tab=b.dataset.tab;command=null;rows=[];next=0;conversion=null;await load();});
el("form").onsubmit=e=>{e.preventDefault();try{const price=el("price").value;if(!/^\d{1,7}(?:\.\d{1,6})?$/.test(price))throw Error("Enter a GROW amount with up to six decimal places.");const [whole,frac=""]=price.split("."),amount=String(BigInt(whole)*1000000n+BigInt(frac.padEnd(6,"0")));const item=el("item").value.trim(),qty=Number(el("quantity").value);review({action:tab==="goods"?"ListCommodity":tab==="nft"?"ListNFT":"CreateGrowOrder",args:[item,qty,amount,3600,...(tab==="orders"?[el("workshop").checked]:[])]});}catch(e){status(e.message);}};
el("service-form").onsubmit=e=>{e.preventDefault();void run(async()=>review(await serviceQuote(scope.account,el("provider").value.trim(),el("service-item").value.trim(),{dine:el("dine").checked,toolId:Number(el("tool-id").value)})));};
el("service-publish").onsubmit=e=>{e.preventDefault();try{const value=el("offer-price").value;if(!/^\d{1,7}(?:\.\d{1,6})?$/.test(value))throw Error("Invalid GROW price");const [whole,frac=""]=value.split("."),amount=String(BigInt(whole)*1000000n+BigInt(frac.padEnd(6,"0"))),item=el("offer-item").value.trim(),ttl=amount==="0"?0:3600;review({action:item==="repair"?"SetGrowRepairOffer":"SetGrowCafeMenu",args:item==="repair"?[amount,ttl]:[item,amount,ttl]});}catch(e){status(e.message);}};
el("back").onclick=e=>{if(busy||pending()){e.preventDefault();status("Resolve the wallet request before leaving.");}};
run(()=>load());
