import {createCandidateReader} from "../chain/reader-v015.mjs";
import {WORLD_V015_REALM,MARKET_V015_REALM,candidateReleaseReady} from "../chain/onboarding-v015.mjs";
import {createMarketV012Adapter,createMarketV013Adapter,createMarketV015Adapter} from "../chain/market-v01-adapter.mjs";
import {marketCommand,marketPayment} from "../chain/market-v01-contract.mjs";
import {readMarketPageV012,readConversionV012,formatMicro,readActiveOrders,serviceQuote} from "../chain/market-v012-reader.mjs";
import {exchangeStation,exchangeAllows} from "./grow-exchange-policy.mjs";
import {exchangeTemplate} from "./grow-exchange-template.mjs";
import {renderGrowConversion} from "./grow-conversion-ui.mjs";
import {exchangeReview,exchangeError} from "./grow-exchange-review.mjs";
import {fullGoods,fullSupplies} from "../chain/economy-contract.mjs";
import {v013CoinGoods} from "../chain/coin-catalog-v013.mjs";
import {preflightGrowV013} from "../chain/grow-market-preflight-v013.mjs";
import {resolveServicePlayer} from "../chain/player-directory-v013.mjs";
import {readNftPortfolio} from "../chain/nft-portfolio.mjs";
import {WORLD_V012_REALM,WORLD_V013_REALM,MARKET_V012_REALM,MARKET_V013_REALM,isStarterWorldRealm,createRpc} from "../chain/gno-rpc.mjs";
import {marketArt} from "./market-art.mjs";
import {nftMarketVisual} from "./nft-market-art-v013.mjs";
const human=v=>String(v).replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,c=>c.toUpperCase());
export function mountGrowExchange({doc=document,worldState,connectWorld,resumeWorld=async()=>{},syncWorld,canPublishService=()=>false,realm=WORLD_V012_REALM,rpc=createRpc(),verifiedActor=null,readiness=async()=>null,api=realm===WORLD_V015_REALM?createMarketV015Adapter({rpc,verifiedActor,readiness,enabled:true}):realm===WORLD_V013_REALM?createMarketV013Adapter({rpc}):createMarketV012Adapter({rpc})}){
if(realm!==WORLD_V015_REALM&&!isStarterWorldRealm(realm))throw Error("Unsupported exchange world");
const v015=realm===WORLD_V015_REALM;
const marketRealm=v015?MARKET_V015_REALM:realm===WORLD_V013_REALM?MARKET_V013_REALM:MARKET_V012_REALM;
const cosmeticReader=v015?createCandidateReader({rpc}):null,artCache=new Map();
function cosmeticArt(id){
 if(!artCache.has(id)){
  if(artCache.size>=64)artCache.delete(artCache.keys().next().value);
  artCache.set(id,cosmeticReader.metadata("GH_COS",id).catch(()=>{artCache.delete(id);return null;}));
 }
 return artCache.get(id);
}
const dialog=doc.createElement("dialog");
dialog.id="grow-exchange";dialog.className="grow-exchange";dialog.setAttribute("aria-labelledby","grow-exchange-title");const content=doc.createElement("div");content.innerHTML=exchangeTemplate();dialog.append(content);doc.body.append(dialog);
let inlineHost=null,observedWorldAccount=null,observedIdentity="";
const el=id=>content.querySelector('[data-field="'+id+'"]'),tabs=[...content.querySelectorAll("[data-tab]")];
let releaseReady=!v015,station="ranks",tab="goods",scope=null,funds=null,rows=[],next=0,command=null,busy=false,conversion=null,activeOrders=[],portfolio=[],loaded=false,changed=false;
const worldAccount=()=>{const w=worldState()?.scope;return w?.realm===realm?w.account:null;};
const walletIdentity=()=>worldAccount()?{state:"connected",account:worldAccount()}:worldState()?.walletIdentity??{state:v015?"disconnected":"unknown",account:null};
const identityKey=()=>{const w=walletIdentity();return w.state+":"+(w.account??"")+":"+!!worldState()?.busy+":"+!!worldState()?.pending;};
const sameAccount=()=>!!scope&&scope.account===worldAccount();
const serviceKind=()=>exchangeStation(station)?.service;
const hasWriteAccess=()=>releaseReady&&sameAccount()&&!!funds&&!worldState()?.busy&&!worldState()?.pending;
const v013=v015||realm===WORLD_V013_REALM,goods=v013?v013CoinGoods:[...new Set([...fullGoods,...fullSupplies])];
function ownedStock(item){const p=worldState()?.data??worldState()?.displayData??worldState()?.profile;const n=p?.business?.stock?.[item]??p?.inventory?.[item];return Number.isSafeInteger(n)&&n>=0?n:0;}
function configure(){
 const rule=exchangeStation(station);el("title").textContent=rule.title;
 for(const b of tabs)b.hidden=!rule.tabs.includes(b.dataset.tab)||rule.tabs.length===1;
 content.querySelector("nav").hidden=rule.tabs.length===1;
 const repair=serviceKind()==="repair";
 el("service-heading").textContent=repair?"Find a repair offer":"Find a café offer";
 for(const id of ["meal-label","dine-label","offer-label"])el(id).hidden=repair;
 el("tool-label").hidden=!repair;el("tool-id").required=repair;el("service-item").required=!repair;el("offer-item").required=!repair;
 el("service-offer").hidden=!canPublishService(station);
 el("publish-title").textContent=tab==="orders"?"Post a request":tab==="nft"?"Sell an NFT":"Sell produce";
 el("quantity-wrap").hidden=tab==="nft";el("quantity").required=tab!=="nft";el("workshop-label").hidden=tab!=="orders";
 const select=el("item"),old=select.value;select.replaceChildren();
 const choices=tab==="nft"?portfolio.filter(x=>x.transferable!==false&&(!v013||!x.price&&!x.listed&&!x.ready&&!x.equipped&&!x.installed)).map(x=>[x.collection+":"+x.id,x.label]):goods.filter(x=>!v013||tab!=="goods"||ownedStock(x)>0).map(x=>[x,human(x)]);
 for(const [value,label] of choices){const o=doc.createElement("option");o.value=value;o.textContent=tab==="goods"&&v013?label+" ("+ownedStock(value)+")":label;select.append(o);}
 if(choices.some(x=>x[0]===old))select.value=old;
 el("item-label").textContent=tab==="nft"?"Your NFT":tab==="goods"?"Choose from your bag":"Item";updateSellPreview();
}
function updateSellPreview(){const item=el("item").value,art=el("sell-art"),stock=el("sell-stock");let src=null;if(tab==="goods"&&item){try{src=marketArt(item);}catch{}}art.hidden=!src;if(src)art.src=src;else art.removeAttribute("src");stock.textContent=tab==="goods"&&item?human(item)+" · "+ownedStock(item)+" in your bag":"";}
el("item").addEventListener("change",updateSellPreview);
const status=s=>el("status").textContent=s;
const report=e=>{console.warn("GROW exchange",e);status(exchangeError(e));};
const pending=()=>scope?api.recovery(scope):null;
function node(tag,text){const n=doc.createElement(tag);n.textContent=text;return n;}
function button(label,fn,disabled){const b=node("button",label);b.type="button";b.onclick=fn;b.disabled=!!disabled;return b;}
function render(){const lock=busy||!!pending()||!hasWriteAccess(),root=el("content");const wallet=walletIdentity(),account=wallet.account;el("connect").hidden=wallet.state!=="disconnected"||station==="ranks";el("wallet-state").textContent=({connected:"Wallet connected",checking:"Checking wallet…",disconnected:"Wallet not connected",locked:"Unlock Adena",unknown:"Wallet status unknown"})[wallet.state]??"Wallet status unknown";el("wallet-state").dataset.connected=String(wallet.state==="connected");el("account").textContent=account?account.slice(0,8)+"…"+account.slice(-5):"";el("connect").disabled=busy||!!pending()||!releaseReady;el("back").disabled=busy||!!pending();el("sync").disabled=busy||!!pending()||!!worldState()?.busy||!!worldState()?.pending;el("check").hidden=pending()?.state!=="hash";el("check").disabled=busy;el("recover").hidden=pending()?.state!=="request";el("recover").disabled=busy;el("revoke").hidden=!funds||funds.allowance===0n;el("revoke").disabled=lock;
 el("funds").textContent=sameAccount()&&funds?formatMicro(funds.balance)+" GROW":"— GROW";
 el("allowance").textContent=sameAccount()&&funds&&funds.allowance>0n?"Approved: "+formatMicro(funds.allowance)+" GROW":"";
 for(const b of tabs){b.disabled=busy||!!pending();b.setAttribute("aria-pressed",String(b.dataset.tab===tab));}
 root.replaceChildren();
 if(tab==="convert"){renderGrowConversion(root,{quote:sameAccount()?conversion:null,busy,locked:lock,walletConnected:wallet.state==="connected",onReview:review});}
 else if(tab==="services"){root.replaceChildren();root.append(node("p",serviceKind()==="repair"?"Choose a provider and the tool to repair.":"Find a player’s meal offer and check its price."));}
 else{if(!rows.length){const empty=node("div","");empty.className="exchange-empty";const art=doc.createElement("img");art.src=marketArt("wheat");art.alt="";empty.append(art,node("strong",busy?"Opening the market…":loaded?"No offers yet":"Market unavailable"));if(!busy)empty.append(node("p",loaded?(tab==="orders"?"Post a request for goods you need.":"Offer something from your bag to get started."):"Tap refresh to try again."));root.append(empty);}for(const r of rows){const card=node("article","");card.className="exchange-listing";if(tab==="goods"||tab==="orders"||tab==="nft"){const image=doc.createElement("img");let src=null;try{src=tab==="nft"?nftMarketVisual(r.command.args[2],r.command.args[4].split(",")[0]):marketArt(r.command.args[2]);}catch{/* An unsupported historical listing must not blank the marketplace. */}if(src){image.src=src;image.alt="";image.loading="lazy";card.append(image);}else if(v015&&tab==="nft"&&r.command.args[2]==="GH_COS"){image.alt="Cosmetic artwork";image.loading="lazy";card.append(image);void cosmeticArt(Number(r.command.args[3])).then(meta=>{if(!image.isConnected)return;if(meta?.image)image.src=meta.image;else image.remove();});}}const info=node("div","");const price=node("p",formatMicro(r.amount)+" GROW");price.className="exchange-price";info.append(node("strong",tab==="nft"?human(r.command.args[4].split(",")[0])+" #"+r.command.args[3]+" · "+r.command.args[2]:human(r.command.args[2])),node("p",tab==="nft"?"Player "+r.owner.slice(-6):r.command.args[3]+" items · Player "+r.owner.slice(-6)),price);card.append(info);const mine=scope?.account===r.owner;card.append(button(mine?"Cancel":tab==="orders"?"Accept request":"Buy",()=>review(mine?r.cancel:r.command),lock||!scope));root.append(card);}if(next)root.append(button("Next page",()=>run(()=>load(next)),busy||!!pending()));}
 if(tab==="orders"&&scope){root.append(node("h2","My active requests"));for(const r of activeOrders){const card=node("article","");card.className="exchange-order";card.append(node("strong",r.label),node("p",human(r.status.toLowerCase())+": "+formatMicro(r.amount)+" GROW"));for(const c of r.actions)card.append(button(({DeliverGrowOrder:"Deliver & receive GROW",ReleaseGrowOrder:"Release request",CancelGrowOrder:"Cancel & refund",ExpireGrowOrder:"Expire & refund"})[c.action],()=>review(c),lock));root.append(card);}}
 el("services").hidden=tab!=="services";el("service-offer").hidden=!canPublishService(station);for(const b of el("services").querySelectorAll("input,button"))b.disabled=lock;
 el("publish").hidden=tab==="convert"||tab==="services";for(const b of el("form").querySelectorAll("input,button,select"))b.disabled=lock;el("item").disabled=lock||!el("item").options.length;el("form").querySelector("button").disabled=lock||!el("item").options.length;
 el("review").hidden=!command;
 root.hidden=!!command;content.querySelector("nav").hidden=!!command||exchangeStation(station).tabs.length===1;
 el("services").hidden=!!command||tab!=="services";el("publish").hidden=!!command||tab==="convert"||tab==="services"||!hasWriteAccess();
 el("sell-empty").hidden=!!el("item").options.length||tab!=="goods";el("form").hidden=tab==="goods"&&!el("item").options.length;
 if(command){
  const required=marketPayment(command,marketRealm),model=exchangeReview(command,marketRealm),approved=required===0n||funds?.allowance===required;
  el("terms").textContent=model.title;el("exact-terms").textContent=model.exact;
  const details=el("review-details");details.replaceChildren();for(const [key,value] of model.rows)details.append(node("dt",key),node("dd",value));
  el("review-warning").textContent=required>0n?"Approve exactly "+formatMicro(required)+" GROW. Confirm only after approval. Revoke any unused allowance.":"Review the exact terms before approving in Adena.";
  el("approve").hidden=approved;el("approve").textContent="Approve "+formatMicro(required)+" GROW";el("approve").disabled=lock||!funds||funds.allowance!==0n||funds.balance<required;
  el("submit").hidden=!approved;el("submit").disabled=lock||!scope||!funds||required>0n&&(funds.allowance!==required||funds.balance<required);el("cancel").disabled=lock;
 }
 const primary=command?(!el("approve").hidden?el("approve"):el("submit")):!el("connect").hidden?el("connect"):tab==="convert"?root.querySelector("button"):tab==="services"?el("service-form").querySelector("button"):el("publish").open?el("form").querySelector("button"):null;
 for(const btn of content.querySelectorAll("button"))btn.classList.toggle("exchange-primary",btn===primary);
}
async function load(start=1){if(v015){releaseReady=candidateReleaseReady(await readiness())&&api.available===true;if(!releaseReady){rows=[];portfolio=[];funds=null;conversion=null;activeOrders=[];command=null;next=0;loaded=false;status("Marketplace is awaiting release verification.");return;}}if(sameAccount()){funds=null;funds=await api.funds(scope);}else funds=null;if(tab==="convert"){conversion=null;conversion=sameAccount()?await readConversionV012(scope.account,rpc,marketRealm):null;rows=[];next=0;}else if(tab==="services"){rows=[];next=0;}else{const p=await readMarketPageV012(tab,start,rpc,marketRealm,verifiedActor);rows=p.rows;next=p.next;}activeOrders=tab==="orders"&&sameAccount()?await readActiveOrders(scope.account,rpc,marketRealm):[];if(tab==="nft"&&sameAccount()){portfolio=(await readNftPortfolio(scope.account,{realm,rpc})).assets;}else portfolio=[];configure();loaded=true;status(worldState()?.busy?"Checking wallet…":walletIdentity().state==="connected"&&!worldAccount()?"Wallet connected. World sync unavailable.":!worldAccount()&&walletIdentity().state==="disconnected"?"Connect Adena from your wallet menu.":!worldAccount()?"Refresh to sync your wallet.":"");}
async function run(fn){if(busy)return;busy=true;render();try{await fn();}catch(e){report(e);}finally{busy=false;render();refreshWorld();}}
function review(c){try{if(!hasWriteAccess()||pending())throw Error("Connect the active wallet before trading.");command=marketCommand(c,marketRealm);render();el("review").scrollIntoView({block:"nearest"});}catch(e){report(e);}}
async function attach(){if(v015){releaseReady=candidateReleaseReady(await readiness())&&api.available===true;if(!releaseReady){status("Marketplace is awaiting release verification.");return;}}const account=worldAccount();if(!account)return;if(scope&&!sameAccount()&&pending())throw Error("Resolve the previous GROW transaction first");funds=null;scope=null;scope=await api.resume(account);if(!sameAccount())throw Error("Wallet account changed");el("account").textContent=scope.account.slice(0,8)+"…"+scope.account.slice(-5);if(pending()){status("Resolve the previous GROW transaction.");return;}await load();}
el("connect").onclick=()=>run(async()=>{if(v015&&!candidateReleaseReady(await readiness()))throw Error("Marketplace is awaiting release verification");if(!worldAccount()){if(walletIdentity().state==="disconnected")await connectWorld();else await resumeWorld();}observedWorldAccount=worldAccount();observedIdentity=identityKey();if(worldAccount())await attach();else{status(walletIdentity().state==="connected"?"Wallet connected. World sync unavailable.":"Check Adena and try again.");}});
el("sync").onclick=()=>run(async()=>{if(!worldAccount())await resumeWorld();observedWorldAccount=worldAccount();observedIdentity=identityKey();if(sameAccount())await load();else if(worldAccount())await attach();else await load();});el("check").onclick=()=>run(async()=>{const p=pending(),r=await api.receipt(scope,p.hash);if(r.status==="pending"){status("Pending on Onyx.");return;}if(r.status==="confirmed")changed=true;await load();status(r.status==="confirmed"?"Confirmed. Review the next step.":"Failed on-chain.");});
el("recover").onclick=()=>run(async()=>{if(confirm("Only clear after checking Adena Activity and resolving the unknown request.")){api.acknowledgeUnknown(scope,true);await load();}});
el("revoke").onclick=()=>run(async()=>{if(confirm("Revoke remaining GROW allowance?")){await api.revoke(scope,true);status("Submitted. Check transaction.");}});
el("approve").onclick=()=>run(async()=>{if(confirm("Approve exactly "+formatMicro(marketPayment(command,marketRealm))+" GROW to the verified marketplace?")){await api.approve(scope,command,true);status("Approval submitted. Check confirmation before purchase.");}});
el("submit").onclick=()=>run(async()=>{if(confirm(exchangeReview(command,marketRealm).title+"? Confirm the exact transaction in Adena.")){await api.submit(scope,command,true);command=null;status("Submitted. Check transaction.");}});
el("cancel").onclick=()=>{command=null;render();};
el("publish").addEventListener("toggle",()=>{const btn=el("form").querySelector("button");btn.classList.toggle("exchange-primary",el("publish").open&&!command&&sameAccount());});
for(const b of tabs)b.onclick=async()=>{if(busy||tab===b.dataset.tab||!exchangeAllows(station,b.dataset.tab)||pending())return;await run(async()=>{tab=b.dataset.tab;command=null;rows=[];next=0;conversion=null;loaded=false;el("publish").open=false;configure();await load();});if(document.documentElement.dataset.reduceUiMotion!=="true"&&!matchMedia("(prefers-reduced-motion: reduce)").matches)el("content").animate?.([{opacity:.45,translate:"0 4px"},{opacity:1,translate:"0 0"}],{duration:260,easing:"cubic-bezier(.22,.78,.25,1)"});};
el("form").onsubmit=e=>{e.preventDefault();try{const price=el("price").value;if(!/^\d{1,7}(?:\.\d{1,6})?$/.test(price))throw Error("Enter a GROW amount with up to six decimal places.");const [whole,frac=""]=price.split("."),amount=String(BigInt(whole)*1000000n+BigInt(frac.padEnd(6,"0")));let item=el("item").value.trim(),qty=Number(el("quantity").value);if(tab==="nft"){const [collection,id]=item.split(":");item=collection;qty=Number(id);if(!portfolio.some(x=>x.collection===item&&x.id===qty&&x.transferable!==false))throw Error("Select a transferable owned NFT.");}const draft={action:tab==="goods"?"ListCommodity":tab==="nft"?"ListNFT":"CreateGrowOrder",args:[item,qty,amount,3600,...(tab==="orders"?[el("workshop").checked]:[])]};if(v013){if(!scope||!hasWriteAccess())throw Error("Connect wallet first.");const owner=scope.account;void run(async()=>{await preflightGrowV013(rpc,owner,draft,realm);if(scope?.account!==owner||!hasWriteAccess())throw Error("Wallet changed.");review(draft);});}else review(draft);}catch(e){report(e);}};
el("service-form").onsubmit=e=>{e.preventDefault();void run(async()=>{if(!scope||!hasWriteAccess())throw Error("Connect wallet first.");const account=scope.account,search=el("provider").value.trim(),repair=serviceKind()==="repair",provider=v013?(await resolveServicePlayer({account,realm},search,repair?"Craftsman":"Chef",rpc)).owner:search;const quote=await serviceQuote(account,provider,repair?"repair":el("service-item").value.trim(),{dine:!repair&&el("dine").checked,toolId:repair?Number(el("tool-id").value):0,rpc,marketRealm});if(v013)await preflightGrowV013(rpc,account,quote,realm);review(quote);});};
el("service-publish").onsubmit=e=>{e.preventDefault();try{const value=el("offer-price").value;if(!/^\d{1,7}(?:\.\d{1,6})?$/.test(value))throw Error("Invalid GROW price");const [whole,frac=""]=value.split("."),amount=String(BigInt(whole)*1000000n+BigInt(frac.padEnd(6,"0"))),item=serviceKind()==="repair"?"repair":el("offer-item").value.trim(),ttl=amount==="0"?0:3600;if(!canPublishService(station)||!hasWriteAccess())throw Error("Only your active profession can publish offers.");review({action:item==="repair"?"SetGrowRepairOffer":"SetGrowCafeMenu",args:item==="repair"?[amount,ttl]:[item,amount,ttl]});}catch(e){report(e);}};
function refreshWorld(){if(!dialog.open&&!inlineHost)return;if(busy)return;const account=worldAccount();const identity=identityKey();if(account===observedWorldAccount){if(identity!==observedIdentity){observedIdentity=identity;render();if(!worldState()?.busy&&!worldState()?.pending&&!pending()&&account&&!sameAccount())void run(attach);else if(!worldState()?.busy&&!worldState()?.pending&&!pending()&&el("status").textContent==="Checking wallet…")status(account?"":"Refresh to sync your wallet.");}return;}if(pending()){render();return;}if(worldState()?.busy||worldState()?.pending)return;observedWorldAccount=account;observedIdentity=identity;scope=null;funds=null;command=null;portfolio=[];conversion=null;rows=[];loaded=false;configure();status("");void run(()=>account?attach():load());}
function settled(){if(changed){changed=false;void syncWorld();}}
function close(){if(busy||pending()){status("Resolve the wallet request before leaving.");return false;}if(inlineHost){inlineHost.hidden=true;inlineHost=null;content.classList.remove("grow-exchange","grow-exchange-inline");dialog.append(content);settled();}else if(dialog.open)dialog.close();return true;}
el("back").onclick=close;dialog.addEventListener("cancel",e=>{e.preventDefault();close();});
dialog.addEventListener("close",settled);
window.addEventListener("beforeunload",e=>{if(busy||pending()){e.preventDefault();e.returnValue="";}});
return {isOpen:()=>dialog.open,isInline:()=>!!inlineHost,refreshWorld,close,open(id,{host=null}={}){
 if(!exchangeStation(id)||dialog.open||inlineHost||busy||(!host&&worldState()?.busy)||worldState()?.pending||host&&id!=="ranks")return false;
 observedWorldAccount=worldState()?.busy?null:worldAccount();observedIdentity=identityKey();releaseReady=!v015;station=id;tab=exchangeStation(id).tabs[0];scope=null;funds=null;rows=[];next=0;command=null;conversion=null;activeOrders=[];portfolio=[];loaded=false;
 status("");el("account").textContent="";el("publish").open=false;el("service-offer").open=false;el("review").querySelector("details").open=false;
 for(const form of content.querySelectorAll("form"))form.reset();
 configure();if(host){inlineHost=host;content.classList.add("grow-exchange","grow-exchange-inline");host.append(content);host.hidden=false;}else dialog.showModal();void run(async()=>{if(worldAccount()&&!worldState()?.busy)await attach();else await load();});return true;
}};
}

