import {mountWardrobeV015} from "./wardrobe-v015-ui.mjs";
import {createCandidateReader} from "../chain/reader-v015.mjs";
import {WORLD_V015_REALM,candidateReleaseReady} from "../chain/onboarding-v015.mjs";
// Same wardrobe component inside Farm Journal and Village Menu. Never opens
// another page, connects another wallet or reads a legacy realm.
export function wardrobeControls(profile,submit){
 return {
  reader:{profile},network:"stellar",
  onEquip:id=>submit({action:"EquipCosmetic",args:[id]}),
  onUnequip:slot=>submit({action:"UnequipCosmetic",args:[slot]}),
  onRestore:()=>submit({action:"ResetWardrobe",args:[]})
 };
}
export function mountGameWardrobe(root,{network="gno",reader=createCandidateReader(),onEquip,onUnequip,onRestore}={}){
 if(!root)return {sync(){},destroy(){}};
 const content=root.querySelector("[data-v015-wardrobe]"),status=root.querySelector("[data-v015-wardrobe-status]");
 const panel=mountWardrobeV015(content,{readMetadata:reader.metadata,onEquip,onUnequip,onRestore});
 let current=null,owner=null,key=null,epoch=0,profile=null,signature="";
 function clear(){epoch++;key=null;profile=null;signature="";panel.destroy();status.textContent="";}
 function draw(){
  if(!root.open||!current)return;
  const {scope,height,busy,pending,readiness}=current;
  const ready=network==="stellar"?scope.realm==="stellar":candidateReleaseReady(readiness);
  const next=scope.account+":"+height;
  if(profile&&key===next){const sig=JSON.stringify([next,ready,!!busy||!!pending]);if(sig!==signature){signature=sig;panel.render({portfolio:profile.wardrobe,characterId:profile.characterId,ready,busy:busy||pending});}return;}
  if(busy||pending||!Number.isSafeInteger(height)||height<1||key===next)return;
  key=next;profile=null;signature="";panel.destroy();const token=++epoch;status.textContent="Reading your wardrobe…";
  void Promise.resolve().then(()=>reader.profile(scope.account)).then(value=>{
   if(token!==epoch||!root.open)return;
   profile=value;status.textContent="";draw();
  }).catch(()=>{if(token===epoch){key=null;status.textContent="Wardrobe unavailable. Refresh your profile."; }});
 }
 root.addEventListener("toggle",()=>{if(root.open)draw();else clear();});
 return {
  sync(state={}){
   const valid=state.scope?.realm===(network==="stellar"?"stellar":WORLD_V015_REALM);
   if(!valid){if(owner!==null)clear();current=null;owner=null;root.hidden=true;root.open=false;return;}
   if(owner!==state.scope.account){clear();owner=state.scope.account;}
   current=state;root.hidden=false;
   if(root.open)draw();
  },
  destroy(){clear();owner=null;current=null;root.hidden=true;root.open=false;}
 };
}
