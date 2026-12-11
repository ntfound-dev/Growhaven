// Presentation only. The caller owns consent, wallet requests and recovery.
export function autoSignDisplay(gameplay={},now=Date.now()){
 const grant=!!gameplay.address||!!gameplay.active;
 const live=!!gameplay.active&&!gameplay.unresolved&&Number.isFinite(gameplay.expiresAt)&&gameplay.expiresAt*1000>now;
 const seconds=live?Math.max(0,Math.ceil(gameplay.expiresAt-now/1000)):0;
 return {grant,live,seconds,countdown:String(Math.floor(seconds/60)).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0")};
}
export function mountAutoSignPresentation(dialog,consent){
 const warning=dialog.querySelector(".village-session-warning"),security=dialog.querySelector(".session-security-toggle");
 const summary=dialog.querySelector(".session-active-summary"),countdown=dialog.querySelector(".session-countdown"),progress=dialog.querySelector(".session-progress");
 security.onclick=()=>{if(security.hidden)return;warning.hidden=!warning.hidden;security.setAttribute("aria-expanded",String(!warning.hidden));};
 return {
  update(gameplay){
   const display=autoSignDisplay(gameplay);
   if(dialog.dataset.sessionActive!==String(display.live)){
    dialog.dataset.sessionActive=String(display.live);
    warning.hidden=display.live;security.setAttribute("aria-expanded","false");
    if(!display.live&&display.grant)consent.checked=false;
   }
   summary.hidden=!display.live;security.hidden=!display.live;consent.closest("label").hidden=display.live;
   if(!display.live)warning.hidden=false;
   if(display.live){
    if(countdown.textContent!==display.countdown)countdown.textContent=display.countdown;
    progress.value=Math.min(Number(progress.max),display.seconds);
   }
   return display;
  }
 };
}
