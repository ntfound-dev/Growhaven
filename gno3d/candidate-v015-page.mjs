import {mountProfessionV015,renderPackCard} from "./profession-v015-ui.mjs";
import {mountWardrobeV015} from "./wardrobe-v015-ui.mjs";
import {parseGrowPackCatalog} from "./chain/onboarding-v015.mjs";
import {previewCatalog} from "./chain/catalog-preview-v015.mjs";
import {createCandidateReader} from "./chain/reader-v015.mjs";
import {createAdena} from "./chain/adena.mjs";
// This route is intentionally read-only. No adapter with submit methods
// is constructed. A future release must use a separate verified controller.
const $=id=>document.getElementById(id);
const reader=createCandidateReader(),wallet=createAdena(undefined,{preferExisting:true,injectionWaitMs:2000});
const profession=mountProfessionV015($("candidate-profession"));
const wardrobe=mountWardrobeV015($("candidate-wardrobe"),{readMetadata:reader.metadata});
let profile=null,catalog=parseGrowPackCatalog(previewCatalog),active="profession",busy=false;
const tabs=[...document.querySelectorAll("[data-view]")];
function render(){
 for(const t of tabs){t.setAttribute("aria-pressed",String(t.dataset.view===active));$("candidate-"+t.dataset.view).hidden=t.dataset.view!==active;}
 if(active==="profession"){
  const state=profile?.profession??{state:"AVAILABLE",role:null,claimed:false};
  profession.render({state,catalog,ready:false,busy});
 }else if(active==="cosmetics"){
  const root=$("candidate-cosmetics");root.replaceChildren();root.classList.add("profession-v015");
  const h=document.createElement("h2");h.textContent="Cosmetic packs";
  const note=document.createElement("p");note.textContent="Optional outfits only. Default clothing is always free. No passive Coin bonus.";
  root.append(h,note);
  for(const pack of catalog.packs.filter(p=>p.category==="cosmetic"))root.append(renderPackCard(pack));
 }else{
  wardrobe.render({portfolio:profile?.wardrobe??{created:false,items:[]},characterId:profile?.characterId??0,ready:false,busy});
 }
}
for(const t of tabs)t.onclick=()=>{if(active==="wardrobe")wardrobe.destroy();active=t.dataset.view;render();};
$("read-account").onclick=async()=>{
 if(busy)return;
 busy=true;profile=null;$("read-account").disabled=true;$("account-status").textContent="Reading account and V0.1.5 profile…";render();
 try{
  const owner=await wallet.connect();const next=await reader.profile(owner);
  if(await wallet.account()!==owner)throw Error("Wallet changed");
  profile=next;catalog=next.catalog;$("account-status").textContent=next.characterId?"Profile read from Onyx. Transactions remain disabled.":"No character in this realm yet.";
 }catch{
  catalog=parseGrowPackCatalog(previewCatalog);$("account-status").textContent="Profile unavailable. Check Adena and World activation. Showing contract catalogue preview only.";
 }finally{busy=false;$("read-account").disabled=false;render();}
};
render();
