import {mountStellarAutoSignPanel} from "./stellar-session-panel.mjs";
import {confirmStellar,maxFeeStroops} from "./stellar-gameplay.mjs";

// Keep the original dialog and controls. A wallet connection alone does not
// authorize a grant or prove that the fee account is funded.
export function bindStellarSession(doc,session,farm){
 const el=id=>doc.getElementById(id);
 const prefix=farm?"gameplay-session":"village-session";
 const actions=farm?prefix:"v012-session";
 const dialog=el(prefix+"-dialog"),consent=el(prefix+"-consent");
 const start=el(actions+"-enable"),end=el(actions+"-end"),message=el(prefix+(farm?"-error":"-message"));
 const trigger=el(prefix+(farm?"-open":"-toggle"));
 dialog.querySelector(".session-intro").textContent="Only Rest, Sleep and Drink can use auto-sign. Other actions require wallet approval.";
 const limit=dialog.querySelector(".village-session-limits strong");
 limit.previousElementSibling.textContent="Action limit";limit.textContent="60";
 const risks=dialog.querySelectorAll(".game-risk-list li");
 const warnings=["Keep your session key private.","Network fees apply.","Closing the game stops local signing.","Revoke the grant before starting another session."];
 risks.forEach((li,i)=>{li.hidden=!warnings[i];li.textContent=warnings[i]??"";});
 consent.nextElementSibling.textContent="I approve the selected duration and recovery actions.";
 const connect=el("village-session-connect");
 if(connect)connect.textContent="Connect wallet";
 message.hidden=false;
 if(farm){
  trigger.onclick=()=>{el("chain-world-panel").open=false;dialog.showModal();};
  el("gameplay-session-close").onclick=()=>dialog.close();
 }
 const mount=()=>{
  const settings=session.stellarSession?.();
  el(prefix+"-hint").hidden=true;
  const panel=mountStellarAutoSignPanel(dialog,{lifecycle:settings?.lifecycle??null,...settings,consent,start,end,message,maxFeeStroops,maxOperations:60,
   confirm:fee=>confirmStellar(fee.method==="grant"?"Enable auto-sign":"End auto-sign",fee)});
  if(!panel)return;
  const tick=setInterval(()=>{if(dialog.open)panel.tick();},1000);
  window.addEventListener("pagehide",()=>{clearInterval(tick);panel.dispose();},{once:true});
  void panel.refresh();
 };
 mount();
}
