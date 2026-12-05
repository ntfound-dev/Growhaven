// Dedicated livestock presentation over the existing signed village controller.
// No submit calls, state mutation, synthetic balances, or replacement wallet logic.
export function mountLivestockPresentation(trading,doc=document){
 const el=id=>doc.getElementById(id),body=el("village-trade-body"),panel=el("station-panel");
 let active=false,view="browse",publicData=null,error="";
 function decorate(){
  if(!active)return;
  const s=trading.state(),d=s.data,inv=d?.inventory,claimed=inv?.claimed===true,known=claimed&&!s.pending;
  const own=known?(d.assets??[]).filter(a=>a.owner===s.scope?.account&&a.kind==="hen"):[];
  el("livestock-count").textContent=publicData?String(publicData.assetCount):"—";
  el("livestock-chain").textContent=publicData?"Onyx · block "+publicData.height:error?"Onyx read unavailable":"Reading Onyx";
  el("livestock-wallet-state").textContent=s.pending?"Review transaction":s.busy?"Wallet working":!s.scope?"Wallet not connected":known?"Wallet connected":d?"Farm not claimed":"Profile unavailable";
  el("livestock-owned").textContent=known?String(own.length):"—";
  el("livestock-coins").textContent=known?String(inv.coins):"—";
  el("livestock-feed").textContent=known?String(inv.corn):"—";
  el("livestock-barn-status").textContent=!s.scope?"Connect your wallet to see your hens.":!known?"Claim or refresh your World farm to load your animals.":own.length?own.length+" owned "+(own.length===1?"hen":"hens")+" on this page.":d.assetCount===0?"Your barn is empty. Buy a hen in Market to begin.":"No hens owned by you on this page.";
  el("livestock-page-note").textContent=known&&d.assetCount>d.assets.length?"The registry is paginated. Use Latest / Older to browse the remaining records.":"";
  // The native controller renders and owns these real action buttons. Classify
  // its presentation using actual decoded records, without replacing handlers.
  const list=Array.from(body.children).find(e=>e.firstElementChild?.tagName==="H3"&&e.firstElementChild.textContent==="Productive hens");
  if(!list||!known)return;
  list.classList.add("hen-action-list");
  const buy=Array.from(list.children).find(e=>e.tagName==="BUTTON"&&e.textContent.startsWith("Buy hen"));
  if(buy)buy.classList.add("hen-buy");
  for(const row of list.querySelectorAll("article")){
   const p=row.querySelector("p");const id=Number(p?.textContent.match(/^Hen #(\d+) ·/)?.[1]);const a=d.assets.find(r=>r.id===id);
   if(!a)continue;
   row.classList.toggle("hen-owned",a.owner===s.scope?.account);
   const status=a.ready===0?"Needs feed":a.ready<=Math.floor(Date.now()/1000)?"Eggs ready":"Producing";
   if(p)p.textContent="Hen #"+a.id+" · "+(a.owner===s.scope?.account?"Yours":a.owner)+" · "+status;
  }
 }
 // Observe only controller render replacement, not class/text styling below.
 new MutationObserver(decorate).observe(body,{childList:true});
 return {render({selected,stationView,data,readError}){
  active=selected?.id==="assets";view=stationView;publicData=data;error=readError;
  panel.classList.toggle("livestock-mode",active);panel.dataset.livestockView=view;
  const pending=trading.state().pending;
  el("livestock-overview").hidden=!active||!!pending;
  el("livestock-product").hidden=!active||!!pending||view!=="browse";
  el("livestock-barn-note").hidden=!active||!!pending||view!=="actions";
  if(active)decorate();
 }};
}
