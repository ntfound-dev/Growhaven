import {mountPackCheckout} from "../market/pack-checkout-v015-ui.mjs";
import {mountProfessionV015,renderPackCard} from "../ui/profession-v015-ui.mjs";
import {WORLD_V015_REALM,candidateReleaseReady} from "../chain/onboarding-v015.mjs";
import {createCandidateReader} from "../chain/reader-v015.mjs";
// Mount in the existing account setup, never a new page or separate wallet.
// The release controller supplies its confirmed scope and manual actions.
export function mountCandidateOnboarding(root,{reader=createCandidateReader(),onStart,onClaim,onReviewPack,wallet,confirm,onRefresh,onStatus}={}){
 if(!root)return {sync(){},destroy(){}};
 const profession=root.querySelector("[data-v015-profession]"),cosmetics=root.querySelector("[data-v015-cosmetics]"),status=root.querySelector("[data-v015-status]");
 const checkout=mountPackCheckout(root.querySelector("[data-v015-checkout]"),{wallet,confirm,onRefresh,onStatus});
 const review=onReviewPack??(wallet&&typeof confirm==="function"?id=>checkout.open(id):undefined);
 const panel=mountProfessionV015(profession,{onStart,onClaim,onReviewPack:review});
 let revision=0,key=null,owner=null,profile=null,signature="",current=null;
 function render(ready,busy){
  if(!profile)return;
  const nextSignature=JSON.stringify([key,ready,busy]);if(signature===nextSignature)return;signature=nextSignature;
  panel.render({state:profile.profession,catalog:profile.catalog,ready,busy});
  cosmetics.replaceChildren();
  for(const pack of profile.catalog.packs.filter(p=>p.category==="cosmetic"))cosmetics.append(renderPackCard(pack,{enabled:ready&&!busy&&profile.characterId>0&&profile.catalog.availability==="AVAILABLE",onReview:review}));
 }
 function reset(){checkout.reset();revision++;key=null;owner=null;profile=null;signature="";current=null;root.hidden=true;panel.destroy();cosmetics.replaceChildren();status.textContent="";}
 return {
  sync({scope,height,readiness,busy=false,pending=false}={}){
   if(scope?.realm!==WORLD_V015_REALM){if(!root.hidden)reset();return;}
   if(owner!==scope.account){reset();owner=scope.account;}
   root.hidden=false;current={readiness,busy,pending};
   const ready=candidateReleaseReady(readiness);
   const next=scope.account+":"+height;
   if(key===next){render(ready,busy||pending);return;}
   if(busy||pending||!Number.isSafeInteger(height)||height<1)return;
   key=next;profile=null;signature="";panel.destroy();cosmetics.replaceChildren();status.textContent="Reading your adventure…";
   const token=++revision;
   void reader.profile(scope.account).then(value=>{if(token!==revision)return;profile=value;const active=candidateReleaseReady(current?.readiness);status.textContent=active?"":"The new World is awaiting release verification.";render(active,!!current?.busy||!!current?.pending);}).catch(()=>{if(token===revision){key=null;status.textContent="Your V0.1.5 profile is unavailable. Refresh your account."; }});
  },destroy:reset
 };
}
