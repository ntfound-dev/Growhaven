// Keep the game surface within the visible browser viewport, including mobile
// toolbar changes and orientation changes. The browser's zoom remains available.
export function gameViewport(layoutWidth,layoutHeight,visual){
 const valid=(n,fallback)=>Number.isFinite(n)&&n>0?n:fallback;
 const width=Math.max(1,Math.floor(valid(visual?.width,layoutWidth)));
 const height=Math.max(1,Math.floor(valid(visual?.height,layoutHeight)));
 return {width,height,left:Math.max(0,visual?.offsetLeft||0),top:Math.max(0,visual?.offsetTop||0)};
}
export function mountGameViewport(win,body,render){
 const viewport=win.visualViewport;
 let frame=0,last="",timers=[];
 function update(){
  frame=0;
  const v=gameViewport(win.innerWidth,win.innerHeight,viewport);
  const key=[v.width,v.height,v.left,v.top].join(":");if(key===last)return;last=key;
  for(const [k,value] of Object.entries(v))body.style.setProperty("--game-"+k,value+"px");
  render(v.width,v.height);
 }
 function schedule(){if(!frame)frame=win.requestAnimationFrame(update);}
 // Mobile browsers can dispatch orientation before their final visual viewport.
 function settle(){schedule();for(const timer of timers)win.clearTimeout(timer);timers=[100,300,650].map(ms=>win.setTimeout(schedule,ms));}
 body.classList.add("visible-game-viewport");
 win.addEventListener("resize",settle);win.addEventListener("orientationchange",settle);win.screen?.orientation?.addEventListener?.("change",settle);viewport?.addEventListener("resize",schedule);viewport?.addEventListener("scroll",schedule);update();
 return ()=>{win.removeEventListener("resize",settle);win.removeEventListener("orientationchange",settle);win.screen?.orientation?.removeEventListener?.("change",settle);for(const timer of timers)win.clearTimeout(timer);viewport?.removeEventListener("resize",schedule);viewport?.removeEventListener("scroll",schedule);if(frame)win.cancelAnimationFrame(frame);body.classList.remove("visible-game-viewport");};
}
