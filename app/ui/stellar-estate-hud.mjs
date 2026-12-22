import {renderResourceMetrics} from '../world/profession-resources.mjs';
import {estateRoute,stellarHud} from '../chain/stellar-estate-view.mjs';
const svgNS='http://www.w3.org/2000/svg';
function svg(tag,attrs){const el=document.createElementNS(svgNS,tag);for(const [key,value] of Object.entries(attrs))el.setAttribute(key,String(value));return el;}
function node(tag,text){const el=document.createElement(tag);if(text!==undefined)el.textContent=text;return el;}
// Navigation has no wallet privileges and cannot submit, move, or change the player.
export function mountStellarEstateHud(root,stations,obstacles=[]){
 const panel=root.querySelector('[data-estate-hud]'),map=root.querySelector('[data-estate-map]');
 const heading=node('strong'),metrics=node('div');metrics.className='estate-metrics';panel.replaceChildren(heading,metrics);
 const select=node('select');select.setAttribute('aria-label','Navigate to facility');const blank=node('option','Choose destination');blank.value='';select.append(blank);
 for(const station of stations){const option=node('option',station.label);option.value=station.id;select.append(option);}
 const info=node('p','Choose a destination. Walk using the analog or keyboard.');info.className='estate-route-text';info.setAttribute('aria-live','polite');
 const canvas=svg('svg',{viewBox:'-22 -34 44 68',role:'img','aria-label':'Estate map showing facilities and your position'});
 canvas.append(svg('rect',{x:-22,y:-34,width:44,height:68,rx:2,fill:'#637954'}),svg('rect',{x:-2,y:-32,width:4,height:64,fill:'#c4a67b'}));
 const lots=new Map();for(const s of stations){
  canvas.append(svg('path',{d:'M0 '+s.approachZ+' H'+s.approachX,stroke:'#c4a67b','stroke-width':2,fill:'none'}));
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
 return {update,setView(view){heading.textContent=view?view.username+' · '+view.role:'';const rows=stellarHud(view).map(([label,value])=>({label,value:String(value),art:({Coin:'coins',Seeds:'seed',Harvest:'wheat',Eggs:'eggs',Milk:'milk',Meals:'bread',Materials:'wood'})[label]}));const signature=rows.map(row=>row.label).join('|');if(metrics.dataset.signature!==signature){metrics.dataset.signature=signature;metrics.replaceChildren();for(const row of rows){const item=node('span');if(row.art){const img=node('img');img.className='hud-resource-art';img.alt='';img.setAttribute('aria-hidden','true');item.append(img);}item.append(node('small'),node('b'));metrics.append(item);}}renderResourceMetrics(metrics.children,rows);},dispose(){select.onchange=null;panel.replaceChildren();map.replaceChildren();}};
}
