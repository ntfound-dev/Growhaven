const KEY="growhaven-player-settings-v1";
export function readPlayerSettings(storage){
 try{const p=JSON.parse(storage.getItem(KEY)||"{}");return {music:p?.music===true,sound:p?.sound===true,motion:p?.motion===true};}catch{return {music:false,sound:false,motion:false};}
}
export function applyMotionPreference(doc=document){const p=readPlayerSettings(doc.defaultView?.localStorage);doc.documentElement.dataset.reduceUiMotion=String(p.motion);return p;}

// Original quiet instrumental phrases; no downloads or extra audio dependency.
const melody=[60,64,67,72,67,64,62,65,69,74,69,65,60,64,67,76];
export function mountPlayerSettings(root){
 const doc=root.ownerDocument,win=doc.defaultView,p=applyMotionPreference(doc);
 const controls=[...root.querySelectorAll("[data-player-setting]")],status=root.querySelector("[data-audio-status]");
 const Audio=win.AudioContext||win.webkitAudioContext;
 let ctx=null,musicGain=null,effectGain=null,timer=null,index=0,active=false;
 function stopMusic(){if(timer!==null){win.clearInterval(timer);timer=null;}if(musicGain&&ctx){musicGain.gain.setValueAtTime(0,ctx.currentTime);}}
 function note(midi,start,length,level,dest,type="sine"){
  const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type=type;osc.frequency.value=440*2**((midi-69)/12);
  gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(level,start+.025);gain.gain.exponentialRampToValueAtTime(.0001,start+length);
  osc.connect(gain);gain.connect(dest);osc.onended=()=>{osc.disconnect();gain.disconnect();};osc.start(start);osc.stop(start+length+.01);
 }
 function phrase(){if(!ctx||ctx.state!=="running"||doc.hidden||!p.music)return;const now=ctx.currentTime+.04;for(let i=0;i<4;i++){const n=melody[(index+i)%melody.length];note(n,now+i*.48,.85,.12,musicGain);if(i===0)note(n-12,now,1.5,.055,musicGain);}index=(index+4)%melody.length;}
 function startMusic(){if(!active||!p.music||doc.hidden||ctx?.state!=="running"||timer!==null)return;musicGain.gain.setValueAtTime(.28,ctx.currentTime);phrase();timer=win.setInterval(phrase,1920);}
 async function unlock(){
  if(!Audio||doc.hidden||(!p.music&&!p.sound))return;
  try{if(!ctx){ctx=new Audio();musicGain=ctx.createGain();effectGain=ctx.createGain();musicGain.gain.value=0;effectGain.gain.value=.22;musicGain.connect(ctx.destination);effectGain.connect(ctx.destination);}
   if(ctx.state!=="running")await ctx.resume();active=ctx.state==="running";if(active){status.hidden=true;startMusic();}
  }catch{status.hidden=false;status.textContent="Audio unavailable in this browser.";}
 }
 function render(){for(const b of controls){const k=b.dataset.playerSetting;b.setAttribute("aria-checked",String(p[k]));b.disabled=k!=="motion"&&!Audio;}doc.documentElement.dataset.reduceUiMotion=String(p.motion);}
 function save(){try{win.localStorage.setItem(KEY,JSON.stringify(p));}catch{/* Settings still work for this page. */}}
 for(const b of controls)b.addEventListener("click",()=>{const k=b.dataset.playerSetting;p[k]=!p[k];save();render();if(!p.music)stopMusic();if(!p.sound&&effectGain)effectGain.gain.setValueAtTime(0,ctx.currentTime);else if(effectGain)effectGain.gain.setValueAtTime(.22,ctx.currentTime);if(p.music||p.sound)void unlock();});
 doc.addEventListener("click",e=>{if(!p.music&&!p.sound)return;void unlock().then(()=>{if(p.sound&&active&&!doc.hidden&&ctx?.state==="running"&&e.target.closest?.("#village-game-menu button:not(:disabled)"))note(76,ctx.currentTime+.01,.12,.11,effectGain);});});
 doc.addEventListener("visibilitychange",()=>{if(doc.hidden){stopMusic();active=false;void ctx?.suspend().catch(()=>{});}else if(ctx&&(p.music||p.sound))void unlock();});
 win.addEventListener("pagehide",()=>{stopMusic();active=false;void ctx?.close().catch(()=>{});ctx=null;});
 render();if(!Audio){status.hidden=false;status.textContent="Audio is not supported by this browser.";}
}
