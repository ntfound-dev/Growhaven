import {mountPlayerSettings} from "./player-settings.mjs";

// The handbook only arranges existing game actions. Wallet and item mutations
// remain in their respective controllers.
export function mountFarmHandbook(doc,{collapse,getWorkspace,getSession,openBag,onOpen}){
 const el=id=>doc.getElementById(id),nav=el("farm-top-navigation"),mode=nav.querySelector(".mode");
 const make=(tag,className,text)=>{const n=doc.createElement(tag);if(className)n.className=className;if(text)n.textContent=text;return n;};
 const button=(id,label,fn)=>{const b=make("button","",label);b.id=id;b.type="button";b.addEventListener("click",fn);return b;};
 const titles={starter:"Farmer’s Handbook",rancher:"Rancher’s Handbook",chef:"Chef’s Handbook",craftsman:"Craftsman’s Handbook"};
 nav.classList.add("farm-handbook");
 const heading=make("h2","handbook-heading");
 const title=()=>{heading.textContent=titles[getWorkspace()]??"Adventure Handbook";};
 nav.prepend(heading);title();
 el("farm-menu-toggle").addEventListener("click",title);
 const resume=button("farm-handbook-resume","Resume adventure",()=>{collapse();doc.querySelector("#world canvas")?.focus();});
 nav.append(resume);
 const dismiss=()=>{collapse();doc.querySelector("#world canvas")?.focus();};
 for(const id of ["village-travel","build-toggle","farmland-menu","workspace-open"]){
  el(id)?.addEventListener("click",dismiss);
 }
 mode.append(button("farm-handbook-bag","Inventory",()=>{if(openBag())collapse();}));

 // Character presentation is read-only. Do not guess a gender or a need value.
 const dialog=make("dialog","village-game-dialog farm-character-sheet");dialog.id="farm-character-sheet";dialog.setAttribute("aria-labelledby","farm-character-title");
 dialog.innerHTML='<header><h2 id="farm-character-title">My Character</h2><form method="dialog"><button type="submit" aria-label="Close character">×</button></form></header><div class="game-dialog-content"><div class="farm-character-overview"><img data-character-portrait hidden alt=""><div><h3 data-character-name>Your character</h3><p data-character-role></p><small data-character-status></small></div></div><div data-character-needs></div><button type="button" class="game-secondary" data-character-wardrobe hidden>Open Wardrobe</button></div>';
 doc.body.append(dialog);
 const q=s=>dialog.querySelector(s);
 function paintCharacter(){
  const s=getSession(),candidate=s?.profile??s?.displayProfile;
  const account=s?.scope?.account??(s?.walletIdentity?.state==="connected"?s.walletIdentity.account:null);
  const profile=account&&(candidate?.account===account||candidate?.character?.owner===account)?candidate:null;
  const character=profile?.character?.owner===account&&account?profile.character:null;
  const portrait=q("[data-character-portrait]");
  portrait.hidden=!["male","female"].includes(character?.gender);
  if(!portrait.hidden)portrait.src="./assets/farmer-"+character.gender+".webp";else portrait.removeAttribute("src");
  q("[data-character-name]").textContent=character?.username??"Your character";
  q("[data-character-role]").textContent=profile?.inventory?.role??"Profession not selected";
  q("[data-character-status]").textContent=!profile?"Character details unavailable.":!s.profile?"Showing last saved details.":"";
  const needs=q("[data-character-needs]");needs.replaceChildren();
  for(const [key,label] of [["satiety","Food"],["hydration","Water"],["energy","Energy"]]){
   const row=make("div","handbook-need"),name=make("span","",label),value=profile?.needs?.[key],known=Number.isFinite(value)&&value>=0&&value<=100;
   row.dataset.need=key;
   row.append(name,make("strong","",known?String(value)+"/100":"—"));
   if(known){const meter=make("meter");meter.min=0;meter.max=100;meter.value=value;meter.setAttribute("aria-label",label);row.append(meter);}
   needs.append(row);
  }
  const wardrobe=el("game-wardrobe-v015");
  q("[data-character-wardrobe]").hidden=!wardrobe||wardrobe.hidden||!s?.profile||!!s.pending||!!s.busy;
 }
 mode.append(button("farm-handbook-character","Character",()=>{collapse();onOpen();paintCharacter();dialog.showModal();}));
 q("[data-character-wardrobe]").onclick=()=>{dialog.close();if(openBag()){const wardrobe=el("game-wardrobe-v015");if(wardrobe&&!wardrobe.hidden){wardrobe.open=true;wardrobe.scrollIntoView({block:"nearest"});}}};
 dialog.addEventListener("close",()=>doc.querySelector("#world canvas")?.focus());

 // Settings use the same graphics and player preferences as the village.
 const graphics=el("graphics-menu"),summary=graphics?.querySelector("summary"),settings=graphics?.querySelector(".graphics-content");
 if(summary&&settings){
  summary.setAttribute("aria-label","Settings");summary.querySelector("span:last-child").textContent="Settings";
  const label=settings.querySelector(".graphics-label");if(label)label.textContent="Graphics quality";
  const preferences=make("section","handbook-preferences");
  preferences.innerHTML='<h3>Game preferences</h3><button type="button" role="switch" aria-checked="false" data-player-setting="music">Music</button><button type="button" role="switch" aria-checked="false" data-player-setting="sound">Sound effects</button><button type="button" role="switch" aria-checked="false" data-player-setting="motion">Reduce UI motion</button><small data-audio-status hidden></small>';
  settings.append(preferences);mountPlayerSettings(preferences);
 }
 return {characterDialog:dialog};
}
