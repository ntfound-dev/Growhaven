// Mount Stellar-specific actions into the existing Growhaven account DOM.
// The Gno controller is never imported for this route. No shared wallet state.
import {menuText} from "../ui/menu-language.mjs";
const $=id=>document.getElementById(id);
let mounted=false;
export async function mountStellarAccount(){
 if(mounted)return;
 const root=$("account-setup"),template=$("stellar-account-extras");
 if(!root||!template)throw Error("Account layout unavailable");
 const fragment=template.content.cloneNode(true),take=id=>{
  const el=fragment.querySelector("#"+id);
  if(!el)throw Error("Account component unavailable: "+id);
  return el;
 };
 const back=root.querySelector(".account-back"),wallet=$("wallet-mode"),progress=$("onboarding-progress"),heading=root.querySelector(".account-heading"),form=$("create"),profession=$("profession"),status=$("status"),connect=$("connect"),safety=$("wallet-safety");
 const connectPanel=take("stellar-connect-panel");
 connect.textContent="Connect wallet";
 connectPanel.replaceChildren(connect,safety);
 connect.classList.remove("flow-primary");
 $("account-title").textContent="Create your character";
 $("account-subtitle").textContent="Choose your name and appearance.";
 $("profession-title").textContent="Choose your profession";
 $("starter-status").textContent="Your free starter includes 20 Coin and equipment for your profession.";
 for(const lock of profession.querySelectorAll(".role-lock"))lock.remove();
 for(const id of ["pack","property"])$(id).remove();
 $("choose-role").hidden=false;
 const name=$("username"),nameHelp=form.querySelector(".character-name-help");
 form.querySelector('label[for="username"]').textContent=menuText("username");
 nameHelp.id="stellar-name-help";name.setAttribute("aria-describedby",nameHelp.id);
 const validateName=()=>{
  const invalid=name.value.length>0&&!/^[A-Za-z0-9_]{3,20}$/.test(name.value);
  name.setAttribute("aria-invalid",String(invalid));nameHelp.classList.toggle("name-invalid",invalid);
  nameHelp.textContent=invalid?(name.value.includes(" ")?"Use an underscore instead of a space.":menuText("nameHelp")):menuText("nameHelp");
 };
 name.addEventListener("input",validateName);name.addEventListener("invalid",validateName);
 nameHelp.setAttribute("aria-live","polite");validateName();
 const referral=$("referral-code"),referralField=$("referral-field");
 referralField.hidden=false;referral.disabled=false;
 const invitation=document.createElement("details"),invitationTitle=document.createElement("summary");
 invitation.className="stellar-invitation";invitationTitle.textContent=menuText("invite");
 invitation.append(invitationTitle);referralField.before(invitation);invitation.append(referralField);
 referral.type="number";referral.min="1";referral.max="4294967295";referral.step="1";
 referral.removeAttribute("pattern");referral.placeholder="Invitation code";
 $("referral-help").removeAttribute("data-menu-text");$("referral-help").textContent="Leave blank if you do not have a code.";
 for(const link of document.querySelectorAll(".account-back,.farm-view .brand"))link.href="./?network=stellar";
 const links=document.querySelector(".farm-entry .secondary-links");
 links.replaceChildren();
 const help=document.createElement("a");help.href="https://lab.stellar.org/account/fund";help.target="_blank";help.rel="noopener noreferrer";help.textContent="Wallet help";links.append(help);
 // The account back link is the only main-menu navigation on this screen.
 $("release-label").textContent="Stellar Testnet";
 const account=take("stellar-account"),funding=take("stellar-funding"),pending=take("stellar-pending"),work=take("stellar-work"),confirmation=take("stellar-confirm");
 const settings=document.createElement("details"),settingsTitle=document.createElement("summary");
 settings.id="stellar-wallet-settings";settings.className="wallet-details";settings.hidden=true;
 settingsTitle.textContent=menuText("walletSettings");settings.append(settingsTitle,account);
 // Reuse existing actions, but never render the account/test dashboard as gameplay.
 const el=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
 const drawer=el("section");drawer.id="stellar-game-menu";drawer.className="village-game-dialog";drawer.hidden=true;drawer.setAttribute("aria-label","Game menu");
 const header=el("header"),title=el("h2","Menu"),close=el("button","×");close.type="button";close.id="stellar-close-menu";close.setAttribute("aria-label","Close menu");header.append(title,close);drawer.append(header);
 const content=el("div");content.className="game-dialog-content";drawer.append(content);
 const nav=el("nav");nav.className="stellar-player-menu-nav";content.append(nav);
 const pane=(id,nodes)=>{const section=el("section");section.dataset.gamePane=id;section.hidden=true;for(const node of nodes)if(node)section.append(node);content.append(section);return section;};
 const by=id=>work.querySelector("#"+id),inventory=by("stellar-inventory");
 const travel=pane("travel",[by("stellar-player-name"),work.querySelector(".player-summary"),by("stellar-needs"),work.querySelector(".small-actions"),by("stellar-exit-estate")]);
 const home=el("a","Main menu");home.href="./?network=stellar";travel.append(home);
 pane("supplies",[inventory.previousElementSibling,inventory]);
 pane("production",[by("stellar-production")]);
 pane("trade",[by("stellar-order").closest("details"),by("stellar-trade")]);
 pane("guide",[by("stellar-guide")]);pane("wardrobe",[by("stellar-wardrobe")]);pane("economy",[by("stellar-settlement")]);pane("facilities",[by("stellar-facilities")]);
 pane("social",[work.querySelector(".stellar-presence")]);pane("wallet",[]);
 for(const [id,label] of [["travel","Travel"],["supplies","Supplies"],["production","Activities"],["facilities","Facilities"],["trade","Marketplace"],["wardrobe","Wardrobe"],["guide","Guide"],["social","Multiplayer"],["economy","Economy"],["wallet","Wallet"]]){
  const button=el("button",label);button.type="button";button.className="game-chip";button.dataset.gameMenu=id;nav.append(button);
 }
 work.append(drawer);
 const recovery=el("section");recovery.id="stellar-world-recovery";recovery.hidden=true;recovery.append(el("h2","Your adventure awaits"),el("p","If the world could not open, try again or use the game menu."));
 const retry=el("button","Enter your home");retry.id="stellar-retry-world";retry.type="button";const recoverMenu=el("button","Game menu");recoverMenu.id="stellar-recovery-menu";recoverMenu.type="button";recovery.append(retry,recoverMenu);work.prepend(recovery);
 // Start with one wallet screen; the controller advances only after a verified read.
 form.hidden=profession.hidden=true;heading.hidden=true;
 root.classList.add("stellar-paper","stellar-shared-account");
 root.replaceChildren(back,wallet,progress,connectPanel,status,funding,pending,heading,form,profession,work,settings);
 document.body.append(confirmation);
 document.body.dataset.stellarShared="true";
 const stylesheet=document.createElement("link");stylesheet.rel="stylesheet";stylesheet.href="./styles/stellar-entry.css?v=shared-account1";
 const overrides=document.createElement("link");overrides.rel="stylesheet";overrides.href="./styles/stellar-shared-account.css?v=world5";
 const loaded=link=>new Promise((resolve,reject)=>{link.onload=resolve;link.onerror=()=>reject(Error("Unable to load account styles"));});
 // Use the same two-column HUD disclosure layout in the shared account route.
 const hud=document.createElement("link");hud.rel="stylesheet";hud.href="./styles/hud-disclosure.css";
 const surface=document.createElement("link");surface.rel="stylesheet";surface.href="./styles/game-hud-surface.css";
 const production=document.createElement("link");production.rel="stylesheet";production.href="./styles/estate-production-ui.css";
 const a=loaded(stylesheet),b=loaded(overrides),c=loaded(hud),d=loaded(surface),e=loaded(production);
 document.head.insertBefore(stylesheet,document.head.querySelector('link[href="./styles/launcher.css"]'));
 document.head.append(hud,overrides,surface,production);
 const syncStyle=()=>{const hidden=document.querySelector(".shell").hidden;stylesheet.disabled=overrides.disabled=hud.disabled=surface.disabled=production.disabled=hidden;};
 document.addEventListener("growhaven-account-view",syncStyle);
 await Promise.all([a,b,c,d,e]);syncStyle();
 const tabs=[...wallet.querySelectorAll("[data-wallet-mode]")];
 for(const button of tabs){
  button.disabled=false;
  button.onclick=()=>{
   for(const tab of tabs)tab.setAttribute("aria-pressed",String(tab===button));
   const register=button.dataset.walletMode==="register";
   $("wallet-mode-title").textContent=menuText(register?"newAdventure":"welcome");
   $("wallet-mode-note").textContent=menuText(register?"registerNote":"signInNote");
  };
 }
 try{await import("./stellar-entry.mjs");mounted=true;}catch(error){throw error;}
}
