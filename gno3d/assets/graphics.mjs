// Small in-game performance monitor. Counts completed render calls per second,
// not display refresh rate or an estimate derived from device specs.
export function mountGraphics(budget,renderer,sun,{mobile=false,host=document.body}={}){
 const key="growhaven-graphics-v1";
 const root=document.createElement("details");root.className="graphics-menu";root.id="graphics-menu";
 root.innerHTML='<summary><span id="fps-counter">— FPS</span><span aria-hidden="true"> ⚙</span></summary><div class="graphics-content"><label for="graphics-quality">Graphics quality</label><select id="graphics-quality"><option value="auto">Auto</option><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select><small id="graphics-detail">Measuring…</small><small>FPS is measured in this browser. Lowest is the minimum one-second sample in this session.</small></div>';
 host.append(root);
 const select=root.querySelector("select"),counter=root.querySelector("#fps-counter"),detail=root.querySelector("#graphics-detail");
 const style=document.createElement("style");style.textContent=`
.graphics-menu{position:fixed;right:12px;bottom:calc(174px + env(safe-area-inset-bottom,0px));z-index:5;color:#f5e9d2;background:#273b2cf2;border:1px solid #a7b18c88;border-radius:9px;max-width:210px;font:600 11px system-ui,sans-serif;pointer-events:auto;box-shadow:0 2px 8px #142c2430}
.graphics-menu summary{display:flex;gap:5px;align-items:center;cursor:pointer;list-style:none;min-height:32px;padding:4px 8px;box-sizing:border-box;font-variant-numeric:tabular-nums}.graphics-menu summary::-webkit-details-marker{display:none}
.graphics-menu[open]{z-index:12}.graphics-content{display:grid;gap:7px;padding:8px 10px 10px}.graphics-content select{width:100%;min-height:40px;background:#f5e9d2;color:#273b2c;border:1px solid #b3a782;border-radius:5px;font:inherit;padding:6px}.graphics-content small{font-weight:400;line-height:1.35;color:#e2d9c2}
.graphics-menu:focus-within{outline:1px solid #f5e9d2}.entry-loading .graphics-menu{display:none}
@media(max-height:480px) and (orientation:landscape){.graphics-menu{bottom:calc(116px + env(safe-area-inset-bottom,0px));max-width:180px}.graphics-menu[open]{bottom:8px;max-height:calc(100dvh - 16px);overflow:auto}}
`;document.head.append(style);
 budget.bindQuality(mode=>{
  const size=mode==="low"?512:mode==="medium"?1024:mode==="high"?2048:mobile?1024:1536;
  renderer.shadowMap.enabled=mode!=="low";
  if(sun.shadow.mapSize.x!==size){sun.shadow.mapSize.set(size,size);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}}
  sun.shadow.needsUpdate=true;renderer.shadowMap.needsUpdate=true;
  select.value=mode;
 });
 budget.bindStats(({fps,low,ratio})=>{
  counter.textContent=fps===null?"— FPS":fps+" FPS";
  detail.textContent=fps===null?"Measuring…":"Lowest: "+low+" FPS · render scale "+ratio.toFixed(2)+"×";
 });
 let saved="auto";try{saved=localStorage.getItem(key)||"auto";}catch{}
 budget.setQuality(["auto","low","medium","high"].includes(saved)?saved:"auto");
 select.addEventListener("change",()=>{budget.setQuality(select.value);try{localStorage.setItem(key,select.value);}catch{}});
}
