import {PLAZA_RADIUS,villageMapCoordinate} from "./village-layout.mjs?v=ranchgate1";
import {outdoorMapMarkers} from "../world/estate-landscape.mjs";

export function renderVillageMinimap({doc,layout,estate,edge:EDGE,worldScale:WORLD_SCALE},outdoor=[]){
 const el=id=>doc.getElementById(id);
 const ns="http://www.w3.org/2000/svg",node=(tag,attrs)=>{const e=doc.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));return e;};
 const project=n=>estate?50+n/EDGE*43:villageMapCoordinate(n,WORLD_SCALE),mapScale=43/EDGE,f=layout.fountain;
 for(const id of ["map-plaza","map-fountain"])el(id).setAttribute("visibility",f?"visible":"hidden");
 if(f){
 el("map-plaza").setAttribute("r",String((PLAZA_RADIUS)*mapScale));el("map-plaza").setAttribute("cx",String(project(f.x)));el("map-plaza").setAttribute("cy",String(project(f.z)));
 el("map-fountain").setAttribute("cx",String(project(f.x)));el("map-fountain").setAttribute("cy",String(project(f.z)));el("map-fountain").setAttribute("r",String(f.r*mapScale));
 }
 el("map-roads").setAttribute("d",layout.roads.map(r=>`M${project(r.ax)} ${project(r.az)}L${project(r.bx)} ${project(r.bz)}`).join(" "));
 const shapes=el("map-stations"),labels=el("map-station-labels");shapes.replaceChildren();labels.replaceChildren();
 for(const s of layout.map){
  const g=node("g",{"data-map-station":s.id}),id=s.id==="ranks"?"map-civic-hall":s.id==="assets"?"map-livestock":"map-station-"+s.id;
  if(s.id==="well"&&!s.room&&!s.portal)g.append(node("circle",{id,cx:s.x,cy:s.y,r:s.w/2,fill:s.color,stroke:"#fff5df","stroke-width":1.1}));
  else{
   g.append(node("rect",{id,x:s.x-s.w/2,y:s.y-s.d/2,width:s.w,height:s.d,rx:1.35,fill:s.color,stroke:"#fff5df","stroke-width":1.1}));
   if(s.room)g.append(node("path",{d:`M${s.x-s.w/2+.7} ${s.y}H${s.x+s.w/2-.7}M${s.x-1.5} ${s.y+s.d/2}h3`,fill:"none",stroke:"#fff5df","stroke-width":.65,opacity:.8}));
  }
  shapes.append(g);const x=s.x<18?8:s.x>82?92:s.x;const label=node("text",{x,y:s.y+s.d/2+4.1,"data-map-station-label":s.id});if(s.x<18)label.style.textAnchor="start";else if(s.x>82)label.style.textAnchor="end";label.textContent=s.label;labels.append(label);
 }
 for(const marker of outdoorMapMarkers(outdoor)){
  const x=project(marker.x),y=project(marker.z);
  const g=node("g",{"data-map-outdoor":marker.id});
  g.append(node("circle",{cx:x,cy:y,r:1.65,fill:marker.color,stroke:"#fff5df","stroke-width":.65}));
  const title=node("title",{});title.textContent=marker.name;g.append(title);shapes.append(g);
  const label=node("text",{x:Math.max(8,Math.min(92,x)),y:y+4.2});label.textContent=marker.label;
  if(x<18)label.style.textAnchor="start";else if(x>82)label.style.textAnchor="end";
  labels.append(label);
 }
}
