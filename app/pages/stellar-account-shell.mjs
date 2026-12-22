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
 const referral=$("referral-code");
 $("referral-field").hidden=false;referral.disabled=false;
 referral.type="number";referral.min="1";referral.max="4294967295";referral.step="1";
 referral.removeAttribute("pattern");referral.placeholder="Invitation code";
 $("referral-help").removeAttribute("data-menu-text");$("referral-help").textContent="Leave blank if you do not have a code.";
 for(const link of document.querySelectorAll(".account-back,.farm-view .brand"))link.href="./?network=stellar";
 const links=document.querySelector(".farm-entry .secondary-links");
 links.replaceChildren();
 const help=document.createElement("a");help.href="https://lab.stellar.org/account/fund";help.target="_blank";help.rel="noopener noreferrer";help.textContent="Wallet help";links.append(help);
 const guide=document.createElement("a");guide.href="./?network=stellar";guide.textContent="Main menu";links.append(guide);
 $("release-label").textContent="Stellar Testnet";
 const account=take("stellar-account"),funding=take("stellar-funding"),pending=take("stellar-pending"),work=take("stellar-work"),confirmation=take("stellar-confirm");
 // Start with one wallet screen; the controller advances only after a verified read.
 form.hidden=profession.hidden=true;heading.hidden=true;
 root.classList.add("stellar-paper","stellar-shared-account");
 root.replaceChildren(back,wallet,progress,connectPanel,status,account,funding,pending,heading,form,profession,work);
 document.body.append(confirmation);
 document.body.dataset.stellarShared="true";
 const stylesheet=document.createElement("link");stylesheet.rel="stylesheet";stylesheet.href="./styles/stellar-entry.css?v=shared-account1";
 const overrides=document.createElement("link");overrides.rel="stylesheet";overrides.href="./styles/stellar-shared-account.css";
 const loaded=link=>new Promise((resolve,reject)=>{link.onload=resolve;link.onerror=()=>reject(Error("Unable to load account styles"));});
 // Use the same two-column HUD disclosure layout in the shared account route.
 const hud=document.createElement("link");hud.rel="stylesheet";hud.href="./styles/hud-disclosure.css";
 const a=loaded(stylesheet),b=loaded(overrides),c=loaded(hud);
 document.head.insertBefore(stylesheet,document.head.querySelector('link[href="./styles/launcher.css"]'));
 document.head.append(hud,overrides);
 const syncStyle=()=>{const hidden=document.querySelector(".shell").hidden;stylesheet.disabled=overrides.disabled=hud.disabled=hidden;};
 document.addEventListener("growhaven-account-view",syncStyle);
 await Promise.all([a,b,c]);syncStyle();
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
