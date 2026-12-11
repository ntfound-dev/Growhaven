// A single visual handoff for both scene entry points. No wallet or game state changes.
export function revealScene(screen){
 if(!screen?.isConnected)return;
 const body=screen.ownerDocument.body;
 if(!body.classList.contains("entry-loading"))return;
 screen.classList.add("entry-leaving");
 screen.inert=true;
 body.classList.remove("entry-loading");
 let timer;
 const finish=()=>{clearTimeout(timer);screen.removeEventListener("animationend",ended);screen.classList.remove("entry-leaving");screen.hidden=true;};
 const ended=e=>{if(e.target===screen&&e.animationName==="entry-reveal")finish();};
 if(screen.ownerDocument.documentElement.dataset.reduceUiMotion==="true"||globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches){finish();return;}
 screen.addEventListener("animationend",ended);
 // Safety fallback if a mobile browser drops animationend.
 timer=setTimeout(finish,650);
}
