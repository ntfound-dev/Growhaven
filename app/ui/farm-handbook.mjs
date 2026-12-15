import {mountPlayerSettings} from "./player-settings.mjs";
import {mountAdventureBag} from "../player/adventure-inventory.mjs";
import {marketArt} from "../market/market-art.mjs";
import {renderProfessionTutorial} from "./profession-tutorial.mjs?v=guide-audit5";
import {adventureReferenceRole} from "./adventure-tutorial.mjs?v=guide-audit5";

// The handbook only arranges existing game actions. Wallet and item mutations
// remain in their respective controllers.
export function mountFarmHandbook(doc,{collapse,getWorkspace,getSession,openBag,onOpen,openTutorial=()=>false}){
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


 // Share the Village adventure bag renderer and the same page structure.
 const dialog=make("dialog","village-game-dialog");dialog.id="farm-adventure-menu";dialog.setAttribute("aria-labelledby","farm-adventure-title");
 dialog.innerHTML='<header><h2 id="farm-adventure-title">Inventory</h2><button type="button" data-close aria-label="Close menu">×</button></header><section class="adventure-page" data-farm-page="inventory"><div class="adventure-bag" data-farm-bag></div><button type="button" class="game-secondary" data-open-equipment>Equipment &amp; wardrobe</button></section><section class="adventure-page" data-farm-page="character" hidden><div class="adventure-character"><div class="character-nameplate"><strong data-character-name>Your character</strong><p data-character-role>—</p></div><div class="character-stage"><img data-character-portrait hidden alt=""><span data-character-placeholder>Character unavailable</span></div><small data-character-status></small><div data-character-needs></div><button type="button" class="game-secondary" data-character-wardrobe>Open Wardrobe</button></div></section>';
 doc.body.append(dialog);
 const q=s=>dialog.querySelector(s),bag=mountAdventureBag(q("[data-farm-bag]"));
 const guidePage=make("section","adventure-page");guidePage.dataset.farmPage="guide";guidePage.hidden=true;
 const guideRoot=make("div","profession-guide");guidePage.append(guideRoot);dialog.append(guidePage);
 q("[data-close]").onclick=()=>dialog.close();
 function profileView(){
  const s=getSession(),candidate=s?.profile??s?.displayProfile;
  const account=s?.scope?.account??(s?.walletIdentity?.state==="connected"?s.walletIdentity.account:null);
  const profile=account&&(candidate?.account===account||candidate?.character?.owner===account)?candidate:null;
  return {s,profile,character:profile?.character?.owner===account&&account?profile.character:null};
 }
 function paintCharacter(){
  const {s,profile,character}=profileView(),portrait=q("[data-character-portrait]");
  portrait.hidden=!["male","female"].includes(character?.gender);
  q("[data-character-placeholder]").hidden=!portrait.hidden;
  if(!portrait.hidden)portrait.src="./assets/farmer-"+character.gender+".webp";else portrait.removeAttribute("src");
  q("[data-character-name]").textContent=character?.username??"Your character";
  q("[data-character-role]").textContent=profile?.inventory?.role??"Profession not selected";
  q("[data-character-status]").textContent=!profile?"Character details unavailable.":!s.profile?"Showing last saved details.":"";
  const needs=q("[data-character-needs]");needs.replaceChildren();
  for(const [key,label] of [["energy","Energy"],["satiety","Food"],["hydration","Water"]]){
   const row=make("div","character-need"),name=make("span","need-name",label),value=profile?.needs?.[key],known=Number.isFinite(value)&&value>=0&&value<=100;
   row.dataset.need=key;const meter=make("meter");meter.min=0;meter.max=100;meter.value=known?value:0;meter.hidden=!known;meter.setAttribute("aria-label",label);
   row.append(name,meter,make("strong","",known?String(value)+"/100":"—"));needs.append(row);
  }
  q("[data-character-wardrobe]").disabled=!s?.profile||!!s.pending||!!s.busy;
 }
 function openPage(page){
  collapse();onOpen();el("farm-adventure-title").textContent=({inventory:"Inventory",character:"Character",wallet:"Wallet",settings:"Settings",guide:"Tutorial"})[page];
  for(const p of dialog.querySelectorAll("[data-farm-page]"))p.hidden=p.dataset.farmPage!==page;
  if(page==="inventory"){const {s,profile}=profileView();bag.reset();bag.render(profile,{stale:!s?.profile&&!!profile});}
  else if(page==="character")paintCharacter();
  else if(page==="guide"){const {s,profile}=profileView();renderProfessionTutorial(guideRoot,adventureReferenceRole({scope:s?.scope,profile}),doc);}
  dialog.showModal();dialog.scrollTop=0;
 }
 mode.append(button("farm-handbook-guide","Tutorial",()=>{collapse();onOpen();if(!openTutorial())openPage("guide");}),button("farm-handbook-bag","Inventory",()=>openPage("inventory")),button("farm-handbook-character","Character",()=>openPage("character")));
 function openEquipment(wardrobeOnly=false){
  dialog.close();
  if(openBag()&&wardrobeOnly){const wardrobe=el("game-wardrobe-v015");if(wardrobe&&!wardrobe.hidden){wardrobe.open=true;wardrobe.scrollIntoView({block:"nearest"});}}
 }
 q("[data-open-equipment]").onclick=()=>openEquipment();
 q("[data-character-wardrobe]").onclick=()=>openEquipment(true);
 dialog.addEventListener("close",()=>{if(dialog.open)return;for(const page of dialog.querySelectorAll("[data-farm-page]"))page.hidden=true;if(!doc.querySelector("dialog[open]"))doc.querySelector("#world canvas")?.focus();});

 // Move the original wallet and graphics controls into the same adventure
 // dialog. Their IDs, handlers, validation and signing remain unchanged.
 function addPage(page){
  const section=make("section","adventure-page");section.dataset.farmPage=page;section.hidden=true;dialog.append(section);return section;
 }
 function bindPage(trigger,page){
  trigger.setAttribute("aria-haspopup","dialog");trigger.setAttribute("aria-controls",dialog.id);
  trigger.addEventListener("click",event=>{event.preventDefault();openPage(page);});
 }
 const walletPage=addPage("wallet"),walletBody=el("wallet-popover");
 walletPage.append(walletBody);
 const connection=doc.querySelector("#farm-hud-dock > .rpc-connection-status");
 if(connection){
  const connectionRow=make("div","wallet-connection-row");
  connectionRow.append(make("span","","Game connection"),connection);walletBody.prepend(connectionRow);
 }
 const balance=el("wallet-coin-balance");
 if(balance){const art=make("img","handbook-coin-art");art.src=marketArt("coins");art.alt="";art.width=26;art.height=26;balance.prepend(art);}
 bindPage(el("chain-summary"),"wallet");
 // Opening an existing journal from the wallet must not stack modal dialogs.
 el("world-open-panel")?.addEventListener("click",()=>dialog.close(),true);

 const graphics=el("graphics-menu"),summary=graphics?.querySelector("summary"),settings=graphics?.querySelector(".graphics-content");
 if(summary&&settings){
  const settingsPage=addPage("settings");
  summary.setAttribute("aria-label","Settings");summary.querySelector("span:last-child").textContent="Settings";
  const label=settings.querySelector(".graphics-label");if(label)label.textContent="Graphics quality";
  const preferences=make("div","handbook-preferences");preferences.setAttribute("data-player-preferences","");
  settingsPage.append(settings,preferences);mountPlayerSettings(preferences);bindPage(summary,"settings");
  dialog.addEventListener("close",()=>{const diagnostics=settings.querySelector(".graphics-diagnostics");if(diagnostics)diagnostics.open=false;});
 }
 return {characterDialog:dialog};
}
