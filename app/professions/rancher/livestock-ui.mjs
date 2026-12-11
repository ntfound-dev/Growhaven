import {mountNftMarket} from "../../market/nft-market-ui.mjs";
import {WORLD_FULL_NFT_LIVE} from "../../chain/nft-portfolio.mjs";
import {renderCanonicalAnimalMarket} from "./animal-workspace.mjs";
// Catalog follows contracts/gno/world/assets.gno and social-assets.gno.
// It is a design/source catalog, not an on-chain quote or owned inventory.
export const ANIMALS=Object.freeze({
 hen:Object.freeze({name:"Hen",price:12,feed:"1 Corn",time:"60s",yield:"2 Eggs",purpose:"Produces eggs for your farm."}),
 cow:Object.freeze({name:"Cow",price:24,feed:"2 Corn",time:"120s",yield:"2 Milk + 1 Fertilizer",purpose:"Produces milk and fertilizer."})
});
export function mountLivestockPresentation(trading,{onView=()=>{},onExchange=()=>{},doc=document,full=false,v012=false}={}){
 const el=id=>doc.getElementById(id),panel=el("station-panel"),preview=el("animal-preview");
 let animal="hen",active=false,view="browse",generation=0,marketKind="all";
 const images=new Map(),collection=full&&!v012?mountNftMarket({doc,trading}):null;
 async function art(kind){
  const request=++generation;
  preview.src="./assets/nft/"+kind+".svg";preview.alt=ANIMALS[kind].name+" catalog preview";
  if(images.has(kind)){preview.src=images.get(kind);return;}
  try{
   const {renderAnimalPreview}=await import("./animal-preview.mjs");
   const image=renderAnimalPreview(kind);
   if(image)images.set(kind,image);
   if(request===generation&&image)preview.src=image;
  }catch{/* Existing artwork is the accessible fallback if GPU preview fails. */}
 }
 function product(){
  const a=ANIMALS[animal];el("animal-name").textContent=a.name;el("animal-price").textContent=String(a.price);el("animal-purpose").textContent=a.purpose;
  el("animal-feed").textContent=a.feed;el("animal-time").textContent=a.time;el("animal-yield").textContent=a.yield;
  el("animal-buy").textContent="Buy "+animal;
  // No signing path is enabled until the exact deployed World Full adapter and
  // signed purchase/receipt tests have been explicitly wired and reviewed.
  el("animal-buy").disabled=!full;
  el("animal-lock").textContent=full?"Review your purchase before bringing an animal home.":WORLD_FULL_NFT_LIVE?"Purchases are not available here yet.":"Purchases open when World Full is active.";
  for(const button of el("livestock-product").querySelectorAll("[data-animal]"))button.setAttribute("aria-pressed",String(button.dataset.animal===animal));
  void art(animal);
 }
 for(const b of el("livestock-product").querySelectorAll("[data-animal]"))b.onclick=()=>{if(ANIMALS[b.dataset.animal]&&animal!==b.dataset.animal){animal=b.dataset.animal;product();}};
 el("animal-buy").onclick=()=>{if(full){trading.selectAnimal(animal);onView("actions");}};
 el("player-market-shop").onclick=()=>onView("browse");
 for(const b of el("animal-market-filter").querySelectorAll("button"))b.onclick=()=>{marketKind=b.dataset.marketKind;for(const x of el("animal-market-filter").querySelectorAll("button"))x.setAttribute("aria-pressed",String(x.dataset.marketKind===marketKind));if(!full)renderCanonicalAnimalMarket(el("animal-market-content"),null,{kind:marketKind});};
 return {render({selected,stationView}){
  const wasActive=active;active=selected?.id==="assets";view=stationView;const pending=trading.state().pending;
  panel.classList.toggle("livestock-mode",active);panel.dataset.livestockView=view;
  el("livestock-product").hidden=!active||!!pending||view!=="browse";
  el("livestock-trade-note").hidden=!active||!!pending||view!=="registry";
  if(active&&!wasActive){animal="hen";product();}
  el("animal-market-filter").hidden=full;el("legacy-animal-market-intro").hidden=full;el("legacy-animal-market-footer").hidden=full;el("animal-market-content").hidden=full;
  collection?.render(active&&!pending&&view==="registry");
  if(v012){const root=el("village-collection");root.hidden=!active||!!pending||view!=="registry";root.replaceChildren();if(!root.hidden){const a=doc.createElement("button");a.type="button";a.textContent="Browse NFT marketplace";a.onclick=onExchange;root.append(a);}}
  if(!full&&active&&!pending&&view==="registry")renderCanonicalAnimalMarket(el("animal-market-content"),null,{kind:marketKind});
 }};
}
