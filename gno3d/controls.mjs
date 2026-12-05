// Pure, deterministic input math; shared by the browser and Node tests.
export function stick(dx,dy,radius,dead=.12){
 if(!(radius>0))return {x:0,y:0};
 const length=Math.hypot(dx,dy),m=Math.min(1,length/radius);
 if(m<=dead||length===0)return {x:0,y:0};
 const power=(m-dead)/(1-dead);
 return {x:dx/length*power,y:dy/length*power};
}
export function approach(current,target,rate,dt){return target+(current-target)*Math.exp(-rate*dt)}
export function angleDelta(a,b){return Math.atan2(Math.sin(b-a),Math.cos(b-a))}
export function worldInput(x,y,yaw){
 const len=Math.max(1,Math.hypot(x,y));x/=len;y/=len;
 return {x:x*Math.cos(yaw)+y*Math.sin(yaw),z:-x*Math.sin(yaw)+y*Math.cos(yaw)};
}

// Rendering-only settings and completed-frame measurement; no gameplay state.
export function createRenderBudget(renderer,{mobile=false,dpr=1}={}){
 const ceiling=Math.min(dpr,mobile?1.25:1.8),floor=Math.min(ceiling,mobile?.8:1);
 let mode="auto",ratio=ceiling,last=0,samples=0,total=0,slow=0,fast=0,frames=0,windowStart=null,lowest=Infinity,fps=null,low=null;
 let onQuality=()=>{},onStats=()=>{};
 const canvas=renderer.domElement;
 function apply(next){ratio=next;renderer.setPixelRatio(ratio);canvas.dataset.renderRatio=ratio.toFixed(2);}
 function reset(){last=samples=total=slow=fast=frames=0;windowStart=null;lowest=Infinity;fps=low=null;onStats({fps,low,ratio});}
 function setQuality(value){
  if(!["auto","low","medium","high"].includes(value))return;
  mode=value;
  apply(mode==="low"?Math.min(dpr,.85):mode==="medium"?Math.min(dpr,1.15):mode==="high"?Math.min(dpr,1.8):ceiling);
  canvas.dataset.graphicsQuality=mode;onQuality(mode);reset();
 }
 function frame(now){
  const delta=now-last;last=now;if(delta<=0||delta>250){samples=total=slow=fast=0;return;}
  if(mode!=="auto")return;
  total+=delta;samples++;if(samples<45)return;
  const mean=total/samples;samples=total=0;
  slow=mean>38?slow+1:0;fast=mean<19?fast+1:0;
  let next=ratio;if(slow>=2)next=Math.max(floor,ratio-.15);else if(fast>=4)next=Math.min(ceiling,ratio+.10);
  if(next!==ratio){apply(next);slow=fast=0;}
 }
 // Call only after renderer.render. Include long frames, and reset when hidden.
 function rendered(now){
  if(windowStart===null){windowStart=now;return;}
  frames++;
  const duration=now-windowStart;if(duration<1000)return;
  fps=Math.round(frames*1000/duration);lowest=Math.min(lowest,fps);low=lowest;
  frames=0;windowStart=now;canvas.dataset.fps=String(fps);onStats({fps,low,ratio});
 }
 function bindQuality(fn){onQuality=fn;fn(mode);}
 function bindStats(fn){onStats=fn;fn({fps,low,ratio});}
 apply(ratio);canvas.dataset.graphicsQuality=mode;
 return {frame,reset,rendered,setQuality,bindQuality,bindStats};
}
