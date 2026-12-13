// Small in-game performance monitor. Counts completed render calls per second,
// not display refresh rate or an estimate derived from device specs.
export function mountGraphics(budget,renderer,sun,{mobile=false,host=document.body}={}){
 const key="growhaven-graphics-v1";
 const stylesheet=new URL("../styles/graphics-ui.css",import.meta.url).href;
 if(!Array.from(document.styleSheets).some(s=>s.href===stylesheet)&&!document.querySelector("link[data-graphics-ui]")){const link=document.createElement("link");link.rel="stylesheet";link.href=stylesheet;link.dataset.graphicsUi="true";document.head.append(link);}
 const root=document.createElement("details");root.className="graphics-menu";root.id="graphics-menu";
 root.innerHTML='<summary aria-label="Graphics settings"><span aria-hidden="true">⚙</span><span>Graphics</span></summary><div class="graphics-content"><span class="graphics-label">Graphics quality</span><div id="graphics-quality" role="group" aria-label="Graphics quality"><button type="button" data-quality="auto">Auto</button><button type="button" data-quality="low">Low</button><button type="button" data-quality="medium">Medium</button><button type="button" data-quality="high">High</button></div><details class="graphics-diagnostics"><summary>Performance details</summary><small id="fps-counter">— FPS</small><small id="graphics-detail">Measuring…</small></details></div>';
 host.prepend(root);
 if(host.id==="village-graphics-host"){root.open=true;root.querySelector("summary").hidden=true;}
 const choices=[...root.querySelectorAll("[data-quality]")],counter=root.querySelector("#fps-counter"),detail=root.querySelector("#graphics-detail");

 budget.bindQuality((mode,limited=false)=>{
  const size=limited||mode==="low"?512:mode==="medium"?1024:mode==="high"?2048:mobile?512:1536;
  renderer.shadowMap.enabled=!limited&&mode!=="low"&&!(mobile&&mode==="auto");
  if(sun.shadow.mapSize.x!==size){sun.shadow.mapSize.set(size,size);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}}
  sun.shadow.needsUpdate=true;renderer.shadowMap.needsUpdate=true;
  for(const choice of choices)choice.setAttribute("aria-pressed",String(choice.dataset.quality===mode));
 });
 budget.bindStats(({fps,low,ratio})=>{
  counter.textContent=fps===null?"— FPS":fps+" FPS";
  detail.textContent=fps===null?"Measuring…":"Lowest: "+low+" FPS. Render scale "+ratio.toFixed(2)+"×";
 });
 let saved="auto";try{saved=localStorage.getItem(key)||"auto";}catch{}
 budget.setQuality(["auto","low","medium","high"].includes(saved)?saved:"auto");
 for(const choice of choices)choice.addEventListener("click",()=>{const mode=choice.dataset.quality;budget.setQuality(mode);try{localStorage.setItem(key,mode);}catch{}});
}
