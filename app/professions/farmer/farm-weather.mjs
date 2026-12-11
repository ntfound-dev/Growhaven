import {isStarterSceneRealm} from "../../chain/scene-realm.mjs";
import {createRpc,WORLD_V012_REALM} from "../../chain/gno-rpc.mjs";
import {parseWeather} from "./farmer-care.mjs";
export const weatherStyles=Object.freeze({
 sunny:{label:"Sunny",sky:0xdce7ca,sun:2.65,ambient:1.85,rain:0},
 rain:{label:"Rain",sky:0xa5b7b5,sun:1.15,ambient:1.48,rain:.55},
 drought:{label:"Drought",sky:0xf0d5aa,sun:3.05,ambient:1.65,rain:0},
 heavyRain:{label:"Heavy rain",sky:0x899fa8,sun:.7,ambient:1.2,rain:1}
});
const icons={sunny:"<circle cx='12' cy='12' r='4'/><path d='M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2'/>",rain:"<path d='M5 15h14a4 4 0 0 0 0-8 7 7 0 0 0-13-1 4.5 4.5 0 0 0-1 9Zm3 3-1 3m6-3-1 3'/>",heavyRain:"<path d='M5 14h14a4 4 0 0 0 0-8 7 7 0 0 0-13-1 4.5 4.5 0 0 0-1 9Zm2 3-1 4m5-4-1 4m5-4-1 4m5-4-1 4'/>",drought:"<circle cx='12' cy='9' r='4'/><path d='M12 1v2M3 9h3m12 0h3M5 3l2 2m10 0 2-2M3 20h18m-15-4h12'/>",unknown:"<circle cx='12' cy='12' r='9'/><path d='M12 7v6m0 4h.01'/>"};
export function createWeatherReader({rpc=createRpc(),publish=()=>{},realm=WORLD_V012_REALM}={}){
 if(!isStarterSceneRealm(realm))throw Error("Invalid weather scope");
 let current=null,next=0,pending=false;
 async function tick(now){
  if(current&&now>=current.until*1000){current=null;publish(null);}
  if(pending||now<next)return;
  pending=true;next=now+15000;
  try{const value=parseWeather(await rpc.queryRealm(realm,"WeatherState"));current=value;publish(value);next=Math.max(now+5000,Math.min(now+30000,value.until*1000));}
  catch{next=now+15000;}
  finally{pending=false;}
 }
 return {tick};
}
export function mountFarmWeather({doc,T,scene,sun,hemisphere,mobile=false,reduced=false,rpc=createRpc(),realm=WORLD_V012_REALM}){
 const badge=doc.createElement("span");badge.id="farm-weather";badge.hidden=true;badge.setAttribute("aria-label","Onyx weather");doc.getElementById("location").after(badge);
 let weather=null,last=null,wasEnabled=false;
 const base={sky:scene.background.getHex(),sun:sun.intensity,ambient:hemisphere.intensity};
 const reader=createWeatherReader({rpc,realm,publish:value=>{weather=value;}});
 const n=mobile?64:144,positions=new Float32Array(n*6),drops=Array.from({length:n},()=>({x:(Math.random()-.5)*26,y:Math.random()*12,z:(Math.random()-.5)*26}));
 const geometry=new T.BufferGeometry();geometry.setAttribute("position",new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));
 const rain=new T.LineSegments(geometry,new T.LineBasicMaterial({color:0xd3e6f3,transparent:true,opacity:.45,depthWrite:false}));rain.frustumCulled=false;rain.visible=false;scene.add(rain);
 function update({enabled,indoors,player,dt,now}){
  badge.hidden=!enabled;
  if(enabled)void reader.tick(now);
  const kind=enabled?weather?.kind??"unknown":"off";
  if(kind!==last){
   last=kind;const style=weatherStyles[kind]??base;
   scene.background.setHex(style.sky);scene.fog?.color.setHex(style.sky);sun.intensity=style.sun;hemisphere.intensity=style.ambient;
   if(enabled){badge.dataset.weather=kind;badge.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true">'+icons[kind]+'</svg><span></span>';badge.lastElementChild.textContent=weatherStyles[kind]?.label??"Weather —";}
  }
  const strength=enabled?weatherStyles[kind]?.rain??0:0;
  rain.visible=!!strength&&!indoors&&!reduced;
  if(rain.visible){rain.material.opacity=.28+strength*.22;rain.position.set(player.x,0,player.z);
   for(let i=0;i<n;i++){const d=drops[i];d.y-=dt*(9+strength*7);if(d.y<.1){d.y=12;d.x=(Math.random()-.5)*26;d.z=(Math.random()-.5)*26;}const j=i*6;positions.set([d.x,d.y,d.z,d.x+.12,d.y+.55,d.z+.05],j);}geometry.attributes.position.needsUpdate=true;}
 }
 return {update};
}
