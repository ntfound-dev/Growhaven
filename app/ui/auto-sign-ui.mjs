import {AUTO_SIGN_MINUTES,DEFAULT_AUTO_SIGN_MINUTES,checkedAutoSignMinutes} from "../chain/session-duration.mjs";
// Presentation only. The caller owns consent, wallet requests and recovery.
export function autoSignDisplay(gameplay={},now=Date.now()){
 const grant=!!gameplay.address||!!gameplay.active;
 const live=!!gameplay.active&&!gameplay.unresolved&&Number.isFinite(gameplay.expiresAt)&&gameplay.expiresAt*1000>now;
 const seconds=live?Math.max(0,Math.ceil(gameplay.expiresAt-now/1000)):0;
 return {grant,live,seconds,countdown:String(Math.floor(seconds/60)).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0")};
}
export function autoSignProgressMax(gameplay,seconds){return Math.max(seconds,Number.isSafeInteger(gameplay.durationSeconds)&&gameplay.durationSeconds>0?gameplay.durationSeconds:DEFAULT_AUTO_SIGN_MINUTES*60);}
export function mountAutoSignPresentation(dialog,consent,{durations=AUTO_SIGN_MINUTES,defaultMinutes=DEFAULT_AUTO_SIGN_MINUTES}={}){
 const choices=Object.freeze([...durations]);
 if(!choices.length||new Set(choices).size!==choices.length||!choices.includes(defaultMinutes))throw Error("Invalid auto-sign duration choices");
 for(const minutes of choices)checkedAutoSignMinutes(minutes);
 const duration=dialog.querySelector(".session-duration"),select=duration.querySelector("select");
 for(const minutes of choices){const option=dialog.ownerDocument.createElement("option");option.value=String(minutes);option.textContent=minutes===60?"1 hour":minutes+" min";select.append(option);}
 select.value=String(defaultMinutes);
 select.addEventListener("change",()=>{consent.checked=false;consent.dispatchEvent(new Event("change"));});
 const warning=dialog.querySelector(".village-session-warning"),security=dialog.querySelector(".session-security-toggle");
 const summary=dialog.querySelector(".session-active-summary"),countdown=dialog.querySelector(".session-countdown"),progress=dialog.querySelector(".session-progress");
 security.onclick=()=>{if(security.hidden)return;warning.hidden=!warning.hidden;security.setAttribute("aria-expanded",String(!warning.hidden));};
 return {
  minutes:()=>{const minutes=checkedAutoSignMinutes(Number(select.value));if(!choices.includes(minutes))throw Error("Choose a supported network duration");return minutes;},
  update(gameplay,locked=false){
   const display=autoSignDisplay(gameplay);
   duration.hidden=display.grant;select.disabled=locked||display.grant||!!gameplay.unresolved;
   if(dialog.dataset.sessionActive!==String(display.live)){
    dialog.dataset.sessionActive=String(display.live);
    warning.hidden=display.live;security.setAttribute("aria-expanded","false");
    if(!display.live&&display.grant)consent.checked=false;
   }
   summary.hidden=!display.live;security.hidden=!display.live;consent.closest("label").hidden=display.live;
   if(!display.live)warning.hidden=false;
   if(display.live){
    if(countdown.textContent!==display.countdown)countdown.textContent=display.countdown;
    progress.max=autoSignProgressMax(gameplay,display.seconds);
    progress.value=display.seconds;
   }
   return display;
  }
 };
}
