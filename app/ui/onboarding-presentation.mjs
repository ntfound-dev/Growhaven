// Presentation only: the existing onboarding controller owns every wallet action.
const phases=Object.freeze({wallet:["Welcome","Connect your wallet"],loading:["Your account","Reading character"],character:["Character creation","Name & appearance"],starter:["Your first home","Choose a starter pack"],harvest:["First harvest","Learn the basics"],profession:["Your profession","Choose your trade"],pack:["Your profession","Claim your starter pack"],adventure:["Ready to play","Your adventure awaits"]});
const professions=Object.freeze({Farmer:"Grow crops, care for your fields and supply ingredients to other professions.",Rancher:"Care for animals and supply eggs, milk and other livestock produce.",Chef:"Turn ingredients into food and drinks and serve customers at your café.",Craftsman:"Process materials and craft equipment, goods and tools for the village."});
export function renderOnboardingPhase(stage,doc=document){const [label,detail]=phases[stage]??phases.loading;const changed=doc.body.dataset.accountStep!==stage;doc.body.dataset.accountStep=stage;if(changed)doc.dispatchEvent(new Event("growhaven-account-stage"));doc.getElementById("onboarding-phase").textContent=label;doc.getElementById("onboarding-phase-detail").textContent=detail;}
export function renderProfessionDetail(role,doc=document){const root=doc.getElementById("profession-detail");root.hidden=!Object.hasOwn(professions,role);if(!root.hidden){doc.getElementById("profession-detail-title").textContent=role;doc.getElementById("profession-detail-copy").textContent=professions[role];}}
export function mountCharacterStage({root,form}){
 const doc=root.ownerDocument,el=id=>doc.getElementById(id),sceneRoot=el("character-scene"),fallback=el("character-preview-fallback"),fallbackPortrait=el("character-preview-fallback-portrait"),hint=el("character-preview-hint"),motion=matchMedia("(prefers-reduced-motion: reduce)");
 const buttons=[el("character-rotate-left"),el("character-zoom-out"),el("character-zoom-in"),el("character-rotate-right")],optionPortraits=[...doc.querySelectorAll("[data-avatar-portrait]")];
 let stage=false,preview=null,loading=null,failed=false,available=false,gender=form.elements.gender.value;
 function controls(){for(const b of buttons)b.disabled=!preview||!available;}
 function paint(canvas,next){
  const image=canvas.parentElement?.querySelector("img"),ready=!!preview?.renderPortrait(canvas,next);
  canvas.hidden=!ready;if(image)image.hidden=ready;return ready;
 }
 function paintFallback(){
  const ready=!!preview?.renderPortrait(fallbackPortrait,gender);
  fallbackPortrait.hidden=!ready;fallback.hidden=ready;return ready;
 }
 function availability(value){
  available=value;const portraitReady=fallbackPortrait.dataset.portrait===gender;
  fallbackPortrait.hidden=value||!portraitReady;fallback.hidden=value||portraitReady;
  hint.textContent=value?"Drag to rotate your character":portraitReady?"Character portrait":"3D preview unavailable";controls();
 }
 function refresh(){
  const next=form.elements.gender.value;
  if(next!==gender){gender=next;fallback.src="./assets/farmer-"+gender+".webp";preview?.setGender(gender);if(preview){paintFallback();availability(available);}}
  el("character-preview-name").textContent=el("username").value.trim()||"Your character";
 }
 function release(){if(preview){preview.dispose();preview=null;}availability(false);}
 function sync(value=stage){
  stage=value;const visible=stage&&doc.body.classList.contains("account-active");root.hidden=!visible;if(visible)refresh();else if(preview)release();
  if(visible&&!loading&&!preview&&!failed){loading=import("../player/character-stage.mjs").then(({mountAvatarStage})=>{
   if(!stage||!doc.body.classList.contains("account-active"))return;
   preview=mountAvatarStage(sceneRoot,{gender,reduced:motion.matches||doc.body.classList.contains("menu-reduced"),onAvailability:availability});
   if(!preview){failed=true;availability(false);return;}
   for(const canvas of optionPortraits)paint(canvas,canvas.dataset.avatarPortrait);
   paintFallback();availability(sceneRoot.dataset.scene==="ready");
  }).catch(()=>{failed=true;availability(false);}).finally(()=>{loading=null;controls();});}
 }
 form.addEventListener("input",refresh);form.addEventListener("change",refresh);doc.addEventListener("growhaven-account-view",()=>sync());
 motion.addEventListener("change",()=>preview?.setReduced(motion.matches||doc.body.classList.contains("menu-reduced")));
 buttons[0].onclick=()=>preview?.rotate(-.4);buttons[3].onclick=()=>preview?.rotate(.4);buttons[1].onclick=()=>preview?.zoom(-1);buttons[2].onclick=()=>preview?.zoom(1);controls();
 window.addEventListener("pagehide",event=>{preview?.setVisible(false);if(!event.persisted)release();});window.addEventListener("pageshow",()=>{preview?.setVisible(true);sync();});
 return {sync};
}
