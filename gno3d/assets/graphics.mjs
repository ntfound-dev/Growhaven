// Small in-game performance monitor. Counts completed render calls per second,
// not display refresh rate or an estimate derived from device specs.
export function mountGraphics(budget,renderer,sun,{mobile=false,host=document.body}={}){
 const key="growhaven-graphics-v1";
 const root=document.createElement("details");root.className="graphics-menu";root.id="graphics-menu";
 root.innerHTML='<summary aria-label="Graphics settings"><span aria-hidden="true">⚙</span><span>Graphics</span></summary><div class="graphics-content"><span class="graphics-label">Graphics quality</span><div id="graphics-quality" role="group" aria-label="Graphics quality"><button type="button" data-quality="auto">Auto</button><button type="button" data-quality="low">Low</button><button type="button" data-quality="medium">Medium</button><button type="button" data-quality="high">High</button></div><details class="graphics-diagnostics"><summary>Performance details</summary><small id="fps-counter">— FPS</small><small id="graphics-detail">Measuring…</small></details></div>';
 host.prepend(root);
 const choices=[...root.querySelectorAll("[data-quality]")],counter=root.querySelector("#fps-counter"),detail=root.querySelector("#graphics-detail");
 const style=document.createElement("style");style.textContent=`
.graphics-menu{position:fixed;right:12px;bottom:calc(174px + env(safe-area-inset-bottom,0px));z-index:5;color:#f5e9d2;background:#273b2cf2;border:1px solid #a7b18c88;border-radius:9px;max-width:210px;font:600 11px system-ui,sans-serif;pointer-events:auto;box-shadow:0 2px 8px #142c2430}
.graphics-menu summary{display:flex;gap:5px;align-items:center;cursor:pointer;list-style:none;min-height:32px;padding:4px 8px;box-sizing:border-box;font-variant-numeric:tabular-nums}.graphics-menu summary::-webkit-details-marker{display:none}
.graphics-menu[open]{z-index:12}.graphics-content{display:grid;gap:8px;padding:10px 12px 12px}.graphics-label{color:#c5d6bf;font:650 11px/1.3 system-ui,sans-serif}#graphics-quality{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}#graphics-quality button{min-height:44px;padding:6px;border:1px solid #839b79;border-radius:9px;background:#304b3b;color:#f1f4e9;font:650 12px system-ui;touch-action:manipulation}#graphics-quality button[aria-pressed=true]{background:#52784b;border-color:#b6d4a9}#graphics-quality button:focus-visible{outline:2px solid #e8cc8c;outline-offset:2px}.graphics-content small{font-weight:400;line-height:1.35;color:#c5d6bf}
.graphics-diagnostics{display:grid;gap:5px}.graphics-diagnostics small{display:block;padding:3px 0}.graphics-diagnostics summary{justify-content:flex-start!important;padding:7px 0;min-height:32px;border-top:1px solid #839b7944;color:#d6e3cb;font-size:11px}.graphics-menu:focus-within{outline:1px solid #f5e9d2}.entry-loading .graphics-menu{display:none}
.camera-tools>.graphics-menu{position:relative;inset:auto;flex:none;min-width:65px;width:max-content;align-self:flex-end;box-shadow:none}.camera-tools>.graphics-menu summary{min-height:40px;white-space:nowrap;justify-content:center}.camera-tools>.graphics-menu .graphics-content{position:absolute;bottom:calc(100% + 6px);right:0;width:min(200px,calc(100vw - 24px));background:#273b2cfb;border:1px solid #a7b18c88;border-radius:9px;box-shadow:0 4px 16px #142c2460}.camera-tools>.graphics-menu[open]{inset:auto;max-height:none;overflow:visible}.camera-tools:has(.graphics-menu[open]){z-index:12}
.full-world .farm-top-tools .camera-tools>.graphics-menu{position:relative;inset:auto;min-width:0;align-self:center;max-width:none;background:#343b30e8;border:1px solid #d6c6ac55;border-radius:10px}
.full-world .farm-top-tools .camera-tools>.graphics-menu>summary{min-height:38px;padding:4px 9px}
.full-world .farm-top-tools .camera-tools>.graphics-menu .graphics-content{top:calc(100% + 6px);bottom:auto;right:0;max-height:45dvh;overflow:auto}
body:has(#station-panel:not([hidden]))>.graphics-menu{display:none}
@media(max-height:480px) and (orientation:landscape){.graphics-menu{bottom:calc(116px + env(safe-area-inset-bottom,0px));max-width:180px}.graphics-menu[open]{bottom:8px;max-height:calc(100dvh - 16px);overflow:auto}}
`;document.head.append(style);
 budget.bindQuality(mode=>{
  const size=mode==="low"?512:mode==="medium"?1024:mode==="high"?2048:mobile?512:1536;
  renderer.shadowMap.enabled=mode!=="low"&&!(mobile&&mode==="auto");
  if(sun.shadow.mapSize.x!==size){sun.shadow.mapSize.set(size,size);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}}
  sun.shadow.needsUpdate=true;renderer.shadowMap.needsUpdate=true;
  for(const choice of choices)choice.setAttribute("aria-pressed",String(choice.dataset.quality===mode));
 });
 budget.bindStats(({fps,low,ratio})=>{
  counter.textContent=fps===null?"— FPS":fps+" FPS";
  detail.textContent=fps===null?"Measuring…":"Lowest: "+low+" FPS · render scale "+ratio.toFixed(2)+"×";
 });
 let saved="auto";try{saved=localStorage.getItem(key)||"auto";}catch{}
 budget.setQuality(["auto","low","medium","high"].includes(saved)?saved:"auto");
 for(const choice of choices)choice.addEventListener("click",()=>{const mode=choice.dataset.quality;budget.setQuality(mode);try{localStorage.setItem(key,mode);}catch{}});
}
