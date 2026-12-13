// Original procedural sounds. Shared with the preferences menu's AudioContext.
let bus=null;
const voices={
 bake:[490,.17,225],fridge:[260,.24,100],brew:[1800,.37],stock:[320,.14,145],
 eat:[2100,.12],drink:[870,.19,540],clean:[1150,.31],beeFeed:[840,.21,410],
 beeWater:[2800,.23],beeTreat:[1260,.18],smokeHive:[620,.32],treat:[850,.13],
 grass:[950,.09],soil:[480,.11],wood:[156,.12,92],stone:[390,.075,185],door:[330,.28,110],
 plant:[1900,.18],fertilize:[1400,.22],water:[3200,.35],splash:[4700,.095],spray:[4200,.32],harvest:[2350,.24],
 milk:[960,.13,410],eggs:[660,.095,920],feed:[1200,.26],honey:[240,.3,180],beeCare:[170,.24,85],
 cook:[1200,.24],wash:[3000,.38],chop:[245,.085,97],saw:[1500,.27],forge:[870,.16,440],
 hammer:[175,.14,65],assemble:[230,.12,102],serve:[980,.14,760],collect:[460,.14,210],
 rain:[2600,1.9],wind:[440,2.4],sea:[820,2.1],bird:[1650,.27,2490],cricket:[3900,.12,4100],
 cow:[145,.72,93],hen:[450,.17,680],buzz:[215,.37,230],cafe:[850,.4,720]
};
export function connectSceneAudio(ctx,sfx,ambient){
 const buffer=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);
 const samples=buffer.getChannelData(0);
 for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
 const pool=Array.from({length:10},(_,i)=>{
  const gain=ctx.createGain(),filter=ctx.createBiquadFilter(),pan=ctx.createStereoPanner();
  filter.connect(gain);gain.connect(pan);pan.connect(i<7?sfx:ambient);
  return {filter,gain,pan,until:0,ambient:i>=7};
 });
 function play(key,background=false,distance=0,side=0){
  if(ctx.state!=="running"||document.hidden||!voices[key]||distance>18)return;
  const t=ctx.currentTime,v=pool.find(x=>x.ambient===background&&x.until<=t);
  if(!v)return;
  const [hz,length,end]=voices[key],ratio=.91+.18*Math.random();
  const source=end?ctx.createOscillator():ctx.createBufferSource();
  if(end){
   source.type=key==="buzz"?"triangle":"sine";
   source.frequency.setValueAtTime(hz*ratio,t);source.frequency.exponentialRampToValueAtTime(end*ratio,t+length);
  }else source.buffer=buffer;
  v.pan.pan.value=Math.max(-1,Math.min(1,side/8));
  v.filter.frequency.value=end?6000:hz*ratio;
  const g=v.gain.gain;
  g.setValueAtTime(.0001,t);g.linearRampToValueAtTime((background?.065:.26)/(1+.12*distance*distance),t+length*(background?.34:.08));
  g.exponentialRampToValueAtTime(.0001,t+length);
  v.source=source;
  source.connect(v.filter);source.onended=()=>{
   source.disconnect();
   if(v.source===source)v.source=null;
  };
  source.start(t);source.stop(t+length);v.until=t+length;
 }
 // Release the previous area's ambient voices before starting the next bed.
 play.leave=()=>{
  const t=ctx.currentTime;
  for(const v of pool){
   if(!v.ambient||!v.source||v.until<=t)continue;
   const end=Math.min(v.until,t+.18),gain=v.gain.gain;
   if(gain.cancelAndHoldAtTime)gain.cancelAndHoldAtTime(t);
   else{const level=gain.value;gain.cancelScheduledValues(t);gain.setValueAtTime(level,t);}
   gain.linearRampToValueAtTime(0,end);
   v.source.stop(end);v.until=end;
  }
 };
 area="";foot=0;bus=play;
 return ()=>{if(bus===play)bus=null;for(const v of pool){if(v.source&&v.until>ctx.currentTime)v.source.stop();v.filter.disconnect();v.gain.disconnect();v.pan.disconnect();}};
}
export function cue(name){bus?.(name);}
let foot=0,bed=0,detail=0,area="";
export function soundscape(time,phase,sky,region,surface,animal){
 if(!bus)return;
 const step=Math.floor(phase/Math.PI);
 if(step!==foot){foot=step;cue(surface);}
 const location=region==="inside"&&animal===null?"cafe":region;
 if(location!==area){
  if(area){bus.leave();if(region==="inside"||area==="inside"||area==="cafe")cue("door");}
  area=location;bed=time+.2;detail=time+.45;
 }
 if(time>=bed){
  bed=time+1.35;
  if(region!=="inside")bus(sky.weather==="clear"?(region==="Chef"?"sea":"wind"):"rain",true);
 }
 if(time>=detail){
  detail=time+2+Math.random()*4;
  if(animal)bus(animal.name,true,animal.distance,animal.dx);
  else if(region!=="inside")bus(sky.phase==="night"?"cricket":"bird",true);
  else if(surface==="wood"&&region==="inside"&&animal===null)bus("cafe",true);
 }
}
