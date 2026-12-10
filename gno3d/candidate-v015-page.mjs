import {mountProfessionV015,renderPackCard} from "./profession-v015-ui.mjs";
import {WORLD_V015_REALM,candidateReleaseReady} from "./chain/onboarding-v015.mjs";
import {createCandidateReader} from "./chain/reader-v015.mjs";
// Mount in the existing account setup, never a new page or separate wallet.
// The release controller supplies its confirmed scope and manual actions.
export function mountCandidateOnboarding(root,{reader=createCandidateReader(),onStart,onClaim,onReviewPack}={}){
 const profession=root.querySelector("[data-v015-profession]"),cosmetics=root.querySelector("[data-v015-cosmetics]"),status=root.querySelector("[data-v015-status]");
 const panel=mountProfessionV015(profession,{onStart,onClaim,onReviewPack});
 let revision=0,key=null,profile=null;
 function render(ready,busy){
  if(!profile)return;
  panel.render({state:profile.profession,catalog:profile.catalog,ready,busy});
  cosmetics.replaceChildren();
  for(const pack of profile.catalog.packs.filter(p=>p.category==="cosmetic"))cosmetics.append(renderPackCard(pack,{enabled:ready&&!busy&&profile.characterId>0&&profile.catalog.availability==="AVAILABLE",onReview:onReviewPack}));
 }
 function reset(){revision++;key=null;profile=null;root.hidden=true;panel.destroy();cosmetics.replaceChildren();status.textContent="";}
 return {
  sync({scope,height,readiness,busy=false,pending=false}={}){
   if(scope?.realm!==WORLD_V015_REALM){if(!root.hidden)reset();return;}
   root.hidden=false;
   const ready=candidateReleaseReady(readiness);
   const next=scope.account+":"+height;
   if(key===next){render(ready,busy||pending);return;}
   if(busy||pending||!Number.isSafeInteger(height)||height<1)return;
   key=next;profile=null;panel.destroy();cosmetics.replaceChildren();status.textContent="Reading your adventure…";
   const token=++revision;
   void reader.profile(scope.account).then(value=>{if(token!==revision)return;profile=value;status.textContent=ready?"":"The new World is awaiting release verification.";render(ready,false);}).catch(()=>{if(token===revision){key=null;status.textContent="Your V0.1.5 profile is unavailable. Refresh your account."; }});
  },destroy:reset
 };
}
