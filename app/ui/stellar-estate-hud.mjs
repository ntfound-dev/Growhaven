import {farmResources,professionResources,renderResourceMetrics} from '../world/profession-resources.mjs';
import {estateRoute,stellarHud} from '../chain/stellar-estate-view.mjs';
const svgNS='http://www.w3.org/2000/svg';
function svg(tag,attrs){const el=document.createElementNS(svgNS,tag);for(const [key,value] of Object.entries(attrs))el.setAttribute(key,String(value));return el;}
function node(tag,text){const el=document.createElement(tag);if(text!==undefined)el.textContent=text;return el;}
// Navigation has no wallet privileges and cannot submit, move, or change the player.
export function mountStellarEstateHud(root,stations,obstacles=[],roads=null){
 const panel=root.querySelector('[data-estate-hud]'),map=root.querySelector('[data-estate-map]');
 const heading=root.querySelector('#stellar-location'),cells=panel.querySelectorAll('.stat');
 // The actual three resource cells are supplied by the same play.html HUD.
 // Replace decorative fallback SVGs with the same item artwork renderer.
 for(const cell of cells){const icon=node('img');icon.className='hud-resource-art';icon.alt='';icon.setAttribute('aria-hidden','true');cell.querySelector('svg')?.replaceWith(icon);}
 function resources(view){
  if(!view)return [];
  const raw=stellarHud(view),value=label=>raw.find(([name])=>name===label)?.[1]??0;
  if(view.role==='Farmer')return farmResources('starter',{claimed:true,coins:view.coin},{seeds:value('Seeds'),crops:value('Harvest')});
  const stock={eggs:0,milk:0,wood:0,...view.stock,coins:view.coin};
  return professionResources(view.role,true,stock).map(row=>({...row,value:row.value==='—'?'0':row.value}));
 }
 const select=node('select');select.setAttribute('aria-label','Navigate to facility');const blank=node('option','Choose destination');blank.value='';select.append(blank);
 for(const station of stations){const option=node('option',station.label);option.value=station.id;select.append(option);}
 const info=node('p','Choose a destination. Walk using the analog or keyboard.');info.className='estate-route-text';info.setAttribute('aria-live','polite');
 const canvas=svg('svg',{viewBox:'-22 -34 44 68',role:'img','aria-label':'Estate map showing facilities and your position'});
 canvas.append(svg('rect',{x:-22,y:-34,width:44,height:68,rx:2,fill:'#637954'}));
 if(roads)for(const r of roads)canvas.append(svg('path',{d:'M'+r.ax+' '+r.az+' L'+r.bx+' '+r.bz,stroke:'#c4a67b','stroke-width':r.w,'stroke-linecap':'round',fill:'none'}));else canvas.append(svg('rect',{x:-2,y:-32,width:4,height:64,fill:'#c4a67b'}));
 const lots=new Map();for(const s of stations){
  if(!roads)canvas.append(svg('path',{d:'M0 '+s.approachZ+' H'+s.approachX,stroke:'#c4a67b','stroke-width':2,fill:'none'}));
  const lot=svg('rect',{x:s.x-s.w/2,y:s.z-s.d/2,width:s.w,height:s.d,rx:.5,fill:'#c4aa84',stroke:'#493329','stroke-width':.35});const title=svg('title',{});title.textContent=s.label;lot.append(title);canvas.append(lot);lots.set(s.id,lot);
 }
 const line=svg('polyline',{fill:'none',stroke:'#f9da82','stroke-width':.7,'stroke-linecap':'round','stroke-linejoin':'round'}),dot=svg('circle',{r:.85,fill:'#fff9ed',stroke:'#3f362d','stroke-width':.3});canvas.append(line,dot);
 map.replaceChildren(select,canvas,info);
 let target='',cache='',lastInfo='',position={x:0,z:0};
 select.onchange=()=>{target=select.value;cache='';update(position);};
 function update(p,near,room){position={x:p.x,z:p.z};dot.setAttribute('cx',String(p.x));dot.setAttribute('cy',String(p.z));for(const [id,lot] of lots)lot.setAttribute('fill',id===near?'#e3b878':id===target?'#f9da82':'#c4aa84');
  const key=target+':'+Math.round(p.x)+':'+Math.round(p.z)+':'+(room??'')+':'+(near??'');if(key===cache)return;cache=key;
  const route=room?[]:estateRoute(stations,p,target,obstacles);line.setAttribute('points',route.map(p=>p.x+','+p.z).join(' '));const station=stations.find(s=>s.id===target);
  const message=room?'Inside '+room+'. Walk through the door to resume outdoor navigation.':!station?'Choose a destination. Walk using the analog or keyboard.':near===target?'You have arrived at '+station.label+'. Select Interact.':route.length?'Follow the highlighted path to '+station.label+'.':'No clear path. Move onto the road.';
  if(message!==lastInfo){lastInfo=message;info.textContent=message;}
 }
 return {update,setView(view){if(heading)heading.textContent=root.dataset.area==='village'?'Public Village':({Farmer:'Your farm',Rancher:'Your ranch',Chef:'Your kitchen',Craftsman:'Your workshop'})[view?.role]??'Your home';renderResourceMetrics(cells,resources(view));},dispose(){select.onchange=null;map.replaceChildren();}};
}
