import {connectSceneAudio} from "./scene-audio.mjs";
const KEY="growhaven-player-settings-v1";
export function readPlayerSettings(storage){
 try{const p=JSON.parse(storage.getItem(KEY)||"{}");return {music:p?.music===true,sound:p?.sound===true,motion:p?.motion===true};}catch{return {music:false,sound:false,motion:false};}
}
export function applyMotionPreference(doc=document){const p=readPlayerSettings(doc.defaultView?.localStorage);doc.documentElement.dataset.reduceUiMotion=String(p.motion);return p;}

// Original quiet instrumental phrases; no downloads or extra audio dependency.
const melody=[60,64,67,72,67,64,62,65,69,74,69,65,60,64,67,76];
export function mountPlayerSettings(root){
 const shared=root.matches("[data-player-preferences]")?root:root.querySelector("[data-player-preferences]");
 if(shared&&!shared.querySelector("[data-player-setting]"))shared.innerHTML="<section class=\"settings-section\" aria-labelledby=\"settings-audio-title\"><h3 id=\"settings-audio-title\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M4 9v6h4l5 4V5L8 9zM17 8a6 6 0 0 1 0 8M20 5a10 10 0 0 1 0 14\"/></svg>Audio</h3><button type=\"button\" role=\"switch\" aria-checked=\"false\" class=\"settings-switch-row\" data-player-setting=\"music\" aria-label=\"Music\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M9 18V5l12-2v13M9 18a3 2 0 1 1-6 0 3 2 0 1 1 6 0M21 16a3 2 0 1 1-6 0 3 2 0 1 1 6 0\"/></svg><span class=\"settings-switch-copy\"><strong>Music</strong><small>Quiet village melody</small></span><span class=\"settings-switch-track\" aria-hidden=\"true\"><i></i></span></button><button type=\"button\" role=\"switch\" aria-checked=\"false\" class=\"settings-switch-row\" data-player-setting=\"sound\" aria-label=\"Sound effects\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M4 9v6h4l5 4V5L8 9zM17 9a5 5 0 0 1 0 6\"/></svg><span class=\"settings-switch-copy\"><strong>Sound effects</strong><small>Gameplay and menu sounds</small></span><span class=\"settings-switch-track\" aria-hidden=\"true\"><i></i></span></button><p data-audio-status role=\"status\" hidden></p></section><section class=\"settings-section\" aria-labelledby=\"settings-access-title\"><h3 id=\"settings-access-title\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M12 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4M4 9l8 2 8-2M12 11v4m0 0-4 7m4-7 4 7\"/></svg>Accessibility</h3><button type=\"button\" role=\"switch\" aria-checked=\"false\" class=\"settings-switch-row\" data-player-setting=\"motion\" aria-label=\"Reduce UI motion\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M3 12h13m-4-4 4 4-4 4M20 5v14\"/></svg><span class=\"settings-switch-copy\"><strong>Reduce UI motion</strong><small>Simpler panel transitions</small></span><span class=\"settings-switch-track\" aria-hidden=\"true\"><i></i></span></button></section>";
 const doc=root.ownerDocument,win=doc.defaultView,p=applyMotionPreference(doc);
 const controls=[...root.querySelectorAll("[data-player-setting]")],status=root.querySelector("[data-audio-status]");
 const Audio=win.AudioContext||win.webkitAudioContext;
 const levels={master:80,music:75,sfx:75,ambient:60,mute:false};
 try{const saved=JSON.parse(win.localStorage.getItem("growhaven-mix-v1"));for(const k of Object.keys(levels))if(k==="mute"?saved?.mute===true:Number.isFinite(saved?.[k]))levels[k]=k==="mute"?true:Math.max(0,Math.min(100,saved[k]));}catch{}
 let master,ambient,disconnect;
 function mix(){
  if(!ctx)return;
  for(const [node,level] of [[master,levels.mute?0:levels.master],[musicGain,p.music?levels.music*.28:0],[effectGain,p.sound?levels.sfx*.22:0],[ambient,p.sound?levels.ambient*.32:0]])node.gain.setTargetAtTime(level/100,ctx.currentTime,.035);
 }
 for(const key of Object.keys(levels)){
  const row=doc.createElement("label"),input=doc.createElement("input");
  row.className="settings-switch-row";row.textContent=key==="sfx"?"SFX":key[0].toUpperCase()+key.slice(1);
  input.type=key==="mute"?"checkbox":"range";input.checked=levels.mute;input.value=String(levels[key]);
  input.addEventListener("input",()=>{levels[key]=key==="mute"?input.checked:input.valueAsNumber;mix();try{win.localStorage.setItem("growhaven-mix-v1",JSON.stringify(levels));}catch{}});
  row.append(input);status.before(row);
 }
 let ctx=null,musicGain=null,effectGain=null,timer=null,index=0,active=false;
 function stopMusic(){if(timer!==null){win.clearInterval(timer);timer=null;}if(musicGain&&ctx){musicGain.gain.setValueAtTime(0,ctx.currentTime);}}
 function note(midi,start,length,level,dest,type="sine"){
  const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type=type;osc.frequency.value=440*2**((midi-69)/12);
  gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(level,start+.025);gain.gain.exponentialRampToValueAtTime(.0001,start+length);
  osc.connect(gain);gain.connect(dest);osc.onended=()=>{osc.disconnect();gain.disconnect();};osc.start(start);osc.stop(start+length+.01);
 }
 function phrase(){if(!ctx||ctx.state!=="running"||doc.hidden||!p.music)return;const now=ctx.currentTime+.04;for(let i=0;i<4;i++){const n=melody[(index+i)%melody.length];note(n,now+i*.48,.85,.12,musicGain);if(i===0)note(n-12,now,1.5,.055,musicGain);}index=(index+4)%melody.length;}
 function startMusic(){if(!active||!p.music||doc.hidden||ctx?.state!=="running"||timer!==null)return;mix();phrase();timer=win.setInterval(phrase,1920);}
 async function unlock(){
  if(!Audio||doc.hidden||(!p.music&&!p.sound))return;
  try{if(!ctx){ctx=new Audio();musicGain=ctx.createGain();effectGain=ctx.createGain();musicGain.gain.value=0;effectGain.gain.value=.22;master=ctx.createGain();ambient=ctx.createGain();master.connect(ctx.destination);for(const channel of [musicGain,effectGain,ambient])channel.connect(master);mix();if(ctx.createStereoPanner)disconnect=connectSceneAudio(ctx,effectGain,ambient);}
   if(ctx.state!=="running")await ctx.resume();active=ctx.state==="running";if(active){status.hidden=true;startMusic();}
  }catch{status.hidden=false;status.textContent="Audio unavailable in this browser.";}
 }
 function render(){for(const b of controls){const k=b.dataset.playerSetting;b.setAttribute("aria-checked",String(p[k]));b.disabled=k!=="motion"&&!Audio;}doc.documentElement.dataset.reduceUiMotion=String(p.motion);}
 function save(){try{win.localStorage.setItem(KEY,JSON.stringify(p));}catch{/* Settings still work for this page. */}}
 for(const b of controls)b.addEventListener("click",()=>{const k=b.dataset.playerSetting;p[k]=!p[k];save();render();if(!p.music)stopMusic();mix();if(p.music||p.sound)void unlock();});
 doc.addEventListener("keydown",()=>{if(!active)void unlock();});
 doc.addEventListener("click",e=>{if(!p.music&&!p.sound)return;void unlock().then(()=>{if(p.sound&&active&&!doc.hidden&&ctx?.state==="running"&&e.target.closest?.(":is(#village-game-menu,#farm-adventure-menu,#farm-top-navigation) button:not(:disabled)"))note(76,ctx.currentTime+.01,.12,.11,effectGain);});});
 doc.addEventListener("visibilitychange",()=>{if(doc.hidden){stopMusic();active=false;void ctx?.suspend().catch(()=>{});}else if(ctx&&(p.music||p.sound))void unlock();});
 win.addEventListener("pagehide",()=>{stopMusic();active=false;disconnect?.();void ctx?.close().catch(()=>{});ctx=null;});
 render();if(!Audio){status.hidden=false;status.textContent="Audio is not supported by this browser.";}
}
