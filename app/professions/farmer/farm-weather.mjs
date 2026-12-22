import {isStarterSceneRealm} from "../../chain/scene-realm.mjs";
import {createRpc,WORLD_V012_REALM} from "../../chain/gno-rpc.mjs";
import {parseWeather} from "./farmer-care.mjs";
export const weatherStyles=Object.freeze({
 sunny:{label:"Sunny",rain:0},
 rain:{label:"Rain",rain:.55},
 drought:{label:"Drought",rain:0},
 heavyRain:{label:"Heavy rain",rain:1}
});
const icons={sunny:"<circle cx='12' cy='12' r='4'/><path d='M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2'/>",rain:"<path d='M5 15h14a4 4 0 0 0 0-8 7 7 0 0 0-13-1 4.5 4.5 0 0 0-1 9Zm3 3-1 3m6-3-1 3'/>",heavyRain:"<path d='M5 14h14a4 4 0 0 0 0-8 7 7 0 0 0-13-1 4.5 4.5 0 0 0-1 9Zm2 3-1 4m5-4-1 4m5-4-1 4m5-4-1 4'/>",drought:"<circle cx='12' cy='9' r='4'/><path d='M12 1v2M3 9h3m12 0h3M5 3l2 2m10 0 2-2M3 20h18m-15-4h12'/>",unknown:"<circle cx='12' cy='12' r='9'/><path d='M12 7v6m0 4h.01'/>"};
export function createWeatherReader({readWeather,rpc=createRpc(),publish=()=>{},realm=WORLD_V012_REALM}={}){
 if(!isStarterSceneRealm(realm))throw Error("Invalid weather scope");
 let current=null,next=0,pending=false;
 async function tick(now){
  if(current&&now>=current.until*1000){current=null;publish(null);}
  if(pending||now<next)return;
  pending=true;next=now+15000;
  try{const value=readWeather?await readWeather():parseWeather(await rpc.queryRealm(realm,"WeatherState"));current=value;publish(value);next=Math.max(now+5000,Math.min(now+30000,value.until*1000));}
  catch{next=now+15000;}
  finally{pending=false;}
 }
 return {tick};
}
// The contract's farming weather is separate from the local visual sky.
export function mountFarmWeather({doc,readWeather,rpc=createRpc(),realm=WORLD_V012_REALM}){
 const badge=doc.createElement("span");badge.id="farm-weather";badge.hidden=true;badge.setAttribute("aria-label","On-chain farm weather");badge.title="On-chain farm weather (affects farming)";doc.getElementById("location").after(badge);
 let weather=null,last=null;
 const reader=createWeatherReader({readWeather,rpc,realm,publish:value=>{weather=value;}});
 function update({enabled,now}){
  badge.hidden=!enabled;
  if(enabled)void reader.tick(now);
  const kind=enabled?weather?.kind??"unknown":"off";
  if(kind===last)return;last=kind;
  if(enabled){badge.dataset.weather=kind;badge.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true">'+icons[kind]+'</svg><span></span>';badge.lastElementChild.textContent="Farm: "+(weatherStyles[kind]?.label??"—");}
 }
 return {update};
}
