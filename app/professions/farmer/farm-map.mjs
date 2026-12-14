import {WORLD_LIMIT} from "../../world/rooms.mjs";
import {ranchMapFeatures,ranchGuideDestinations} from "../rancher/ranch-map.mjs";
import {POND} from "../../world/pond.mjs";
import {workspaceRoads} from "./farm-workspaces.mjs";
const S=220,margin=12,span=S-2*margin;
export const mapCoordinate=n=>margin+(Math.max(-WORLD_LIMIT,Math.min(WORLD_LIMIT,n))+WORLD_LIMIT)*span/(2*WORLD_LIMIT);
const size=n=>n*span/(2*WORLD_LIMIT);
export function farmMapModel({workspace,roads,houses,plots,owned,portal,starterOnly=false,activePlots=null,productionStations=false,annexes=[],gateProgress={}}){
 const ranch=workspace==="rancher",features=ranch?ranchMapFeatures({productionStations,annexes,gateProgress}):{places:[],fittings:[],fences:[],gates:[]};
 return {fittings:features.fittings,fences:features.fences,gates:features.gates,title:ranch?"Rancher homestead":"Starter farmland",roads:workspaceRoads(workspace,roads,activePlots),plots:ranch?[]:plots.slice(0,Math.max(0,owned)),places:[
 ...houses.map(h=>({id:h.warehouse?"warehouse":"home",name:h.warehouse?"Warehouse":"Home",x:h.x,z:h.z,w:h.w,d:h.d,kind:"house"})),
 ...(ranch?features.places:[{id:"pond",name:"Pond",x:POND.x,z:POND.z,w:POND.rx*2,d:POND.rz*2,kind:"water"}]),
 {id:"village",name:"Village gate",x:portal.x,z:portal.z,w:5,d:1.8,kind:"gate"}]};
}
const NS="http://www.w3.org/2000/svg";
const css=`
#farm-camera-dock #farm-map-toggle[aria-expanded=true]{border-color:var(--paper-gold)!important}
#farm-map-panel{position:absolute;right:0;top:calc(100% + 6px);z-index:7;box-sizing:border-box;width:min(216px,58vw,39dvh);padding:7px;background:var(--paper-wood);border:2px solid var(--paper-ink);border-radius:10px;color:var(--paper-on-wood);box-shadow:0 4px 0 var(--paper-frame-shadow);pointer-events:auto;touch-action:manipulation}
#farm-map-panel[hidden],#ranch-map-destination[hidden]{display:none!important}#ranch-map-destination{display:block;width:100%;min-height:32px;margin-top:5px;padding:3px 5px;border:1px solid var(--paper-gold);border-radius:5px;background:var(--paper-paper);color:var(--paper-ink);font:650 11px/1.2 var(--paper-body)}#farm-map-panel header{display:flex;justify-content:space-between;align-items:center;gap:4px;padding:0 1px 4px;font:700 12px/1.2 var(--paper-display)}
#farm-map-panel header button{width:30px;min-height:30px;padding:0;border:1px solid #e7d8b96a;border-radius:7px;background:transparent;color:inherit;font:20px/1 system-ui}
#farm-map-panel svg{display:block;width:100%;height:auto;border-radius:8px;background:#e5e8cf}
#farm-map-panel footer{display:flex;align-items:center;justify-content:space-between;gap:4px;padding:5px 1px 0;font:500 10px/1.2 system-ui;color:#e4e1c9}
#farm-map-panel .map-dot{width:7px;height:7px;display:inline-block;border-radius:50%;background:#fff3bb;margin-right:4px;border:1px solid #ad9462}
@media(max-height:480px){#farm-map-panel{width:min(184px,40vw,42dvh);padding:5px}#farm-map-panel header button{min-height:26px;width:26px}}
`;
export function mountFarmMap(doc,read,{onGuide=()=>{}}={}){
 const dock=doc.getElementById("farm-camera-dock"),tools=doc.getElementById("farm-top-tools");
 const style=doc.createElement("style");style.textContent=css;doc.head.append(style);
 const toggle=doc.createElement("button");toggle.id="farm-map-toggle";toggle.type="button";toggle.title="Map";toggle.setAttribute("aria-label","Farm map");toggle.setAttribute("aria-controls","farm-map-panel");toggle.setAttribute("aria-expanded","false");toggle.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15"/></svg>';
 const panel=doc.createElement("section");panel.id="farm-map-panel";panel.hidden=true;panel.setAttribute("aria-label","Farm minimap");panel.innerHTML='<header><span id="farm-map-title">Farm map</span><button type="button" aria-label="Close map">×</button></header><svg viewBox="0 0 220 220" role="img" aria-label="North-up map of your homestead"><g id="farm-map-terrain"></g><g id="farm-map-player"><circle r="5.5" fill="#324b35" stroke="#fff6d3" stroke-width="2.5"/><path d="M0 -9 3 -5 -3 -5Z" fill="#fff6d3"/></g></svg><footer><span><i class="map-dot"></i>You</span><span>North up</span></footer>';
 const guidePicker=doc.createElement("select");guidePicker.id="ranch-map-destination";guidePicker.setAttribute("aria-label","Ranch destination");guidePicker.hidden=true;panel.append(guidePicker);
 dock.prepend(toggle);tools.append(panel);
 const terrain=panel.querySelector("#farm-map-terrain"),marker=panel.querySelector("#farm-map-player"),heading=panel.querySelector("#farm-map-title");
 function node(tag,attrs,parent=terrain){const e=doc.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));parent.append(e);return e;}
 function block(p,fill,stroke){return node("rect",{x:mapCoordinate(p.x)-size(p.w)/2,y:mapCoordinate(p.z)-size(p.d)/2,width:size(p.w),height:size(p.d),rx:2,fill,stroke,"stroke-width":1});}
 let key="",guideKey="",destinations=[],selectedGuide=null,guideScope=null;
 const pin=node("g",{visibility:"hidden"},panel.querySelector("svg"));node("circle",{r:7,fill:"none",stroke:"#9a5e20","stroke-width":2.5},pin);node("circle",{r:2.5,fill:"#e6a532"},pin);
 function clearGuide(){selectedGuide=null;guidePicker.value="";pin.setAttribute("visibility","hidden");onGuide(null);}
 guidePicker.onchange=()=>{selectedGuide=destinations.find(p=>p.id===guidePicker.value)??null;onGuide(selectedGuide);update();};
 function update(){
  const s=read();
  const scope=s.workspace==="rancher"?s.guideScope??null:null;
  if(scope!==guideScope){guideScope=scope;clearGuide();}
  if(panel.hidden)return;
  const model=farmMapModel(s),next=JSON.stringify([s.workspace,model]);
  destinations=s.workspace==="rancher"?ranchGuideDestinations(s):[];
  const signature=JSON.stringify(destinations);
  if(signature!==guideKey){guideKey=signature;guidePicker.replaceChildren();
   const option=doc.createElement("option");option.value="";option.textContent="Find a facility";guidePicker.append(option);
   for(const p of destinations){const o=doc.createElement("option");o.value=p.id;o.textContent=p.name;guidePicker.append(o);}
   if(selectedGuide&&!destinations.some(p=>p.id===selectedGuide.id))clearGuide();
   guidePicker.value=selectedGuide?.id??"";
  }
  guidePicker.hidden=!destinations.length;
  if(selectedGuide){pin.setAttribute("visibility","visible");pin.setAttribute("transform","translate("+mapCoordinate(selectedGuide.x)+" "+mapCoordinate(selectedGuide.z)+")");}
  else pin.setAttribute("visibility","hidden");
  if(next!==key){key=next;terrain.replaceChildren();heading.textContent=model.title;
   panel.dataset.workspace=s.workspace;panel.dataset.plots=String(model.plots.length);
   node("rect",{x:5,y:5,width:210,height:210,rx:9,fill:"#e2e8cc",stroke:"#a5b18b"});
   for(const r of model.roads)block(r,"#d5c29b","none");
   for(const p of model.plots)block({...p,w:3.6,d:3.3},"#ad7954","#f8edcd");
   const colors={house:"#92764f",barn:"#c6ab79",water:"#7da9ac",gate:"#59734b",annex:"#a7b77d",production:"#9c7248"};
   for(const p of model.places){const shape=block(p,colors[p.kind],"#fff5d6");shape.setAttribute("data-map-place",p.id);}
   const fittings={stall:"#9b805c",shed:"#89623f",feed:"#c49d50",water:"#75a9b1",hive:"#e2b35b"};
   for(const p of model.fittings)block(p,fittings[p.kind],"#e6d8b5");
   for(const p of model.fences)block(p,"#85653f","none");
   for(const p of model.gates){const gate=block(p,p.open?"#648250":"#a36d46","none");gate.setAttribute("data-map-gate",p.id);gate.setAttribute("data-open",String(p.open));}
   for(const p of model.places){
    const y=mapCoordinate(p.z)+(p.labelInside?3:p.labelSide==="north"?-size(p.d)/2-3:size(p.d)/2+8),x=Math.max(23,Math.min(197,mapCoordinate(p.x)));
    const label=node("text",{x,y,"text-anchor":"middle","font-size":p.kind==="annex"?7.5:8.4,"font-family":"system-ui","font-weight":650,fill:"#344534",stroke:"#e2e8cc","stroke-width":2,"paint-order":"stroke","data-map-label":p.id});label.textContent=p.name;
   }
   const north=node("text",{x:14,y:18,"font-size":10,"font-weight":700,fill:"#53664b"});north.textContent="N";node("path",{d:"M16 21 11 32 16 29 21 32Z",fill:"#53664b"});
  }
  marker.setAttribute("transform","translate("+mapCoordinate(s.player.x).toFixed(2)+" "+mapCoordinate(s.player.z).toFixed(2)+")");marker.dataset.x=s.player.x.toFixed(2);marker.dataset.z=s.player.z.toFixed(2);
 }
 function setOpen(open){panel.hidden=!open;toggle.setAttribute("aria-expanded",String(open));if(open)update();}
 toggle.onclick=()=>setOpen(panel.hidden);panel.querySelector("header button").onclick=()=>{setOpen(false);toggle.focus();};
 doc.addEventListener("keydown",e=>{if(e.key==="Escape"&&!panel.hidden){setOpen(false);toggle.focus();}});
 doc.getElementById("farm-menu-toggle")?.addEventListener("click",()=>setOpen(false));
 return {update,setOpen,clearGuide};
}
