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
 let severe=0,recover=0,limited=false;
 let onQuality=()=>{},onStats=()=>{};
 const canvas=renderer.domElement;
 function apply(next){ratio=next;renderer.setPixelRatio(ratio);canvas.dataset.renderRatio=ratio.toFixed(2);}
 function reset(){severe=recover=0;last=samples=total=slow=fast=frames=0;windowStart=null;lowest=Infinity;fps=low=null;onStats({fps,low,ratio});}
 function setQuality(value){
  if(!["auto","low","medium","high"].includes(value))return;
  limited=false;mode=value;
  apply(mode==="low"?Math.min(dpr,.85):mode==="medium"?Math.min(dpr,1.15):mode==="high"?Math.min(dpr,1.8):ceiling);
  canvas.dataset.graphicsQuality=mode;onQuality(mode);reset();
 }
 function frame(now){
  const delta=now-last,first=!last;last=now;
  if(mode!=="auto"||first||delta<=0)return;
  // A tab resume resets the clock. Repeated long visible frames still
  // count, even if software WebGL takes more than 250 ms per frame.
  severe=delta>100?severe+1:0;
  recover=delta<18?recover+1:0;
  if(!limited&&severe>=5){
   limited=true;apply(Math.min(floor,.8));onQuality(mode,limited);
   samples=total=slow=fast=0;
  }
  if(limited){
   if(recover<180)return;
   limited=false;apply(floor);onQuality(mode,limited);
  }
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
 function bindQuality(fn){onQuality=fn;fn(mode,limited);}
 function bindStats(fn){onStats=fn;fn({fps,low,ratio});}
 apply(ratio);canvas.dataset.graphicsQuality=mode;
 return {frame,reset,rendered,setQuality,bindQuality,bindStats};
}

// Shared pointer lifecycle for both game routes. Only input, never chain state.
export function mountAnalog(pad,knob,{enabled=()=>true}={}){
 let id=null,value={x:0,y:0};
 function reset(){
  const old=id;id=null;value={x:0,y:0};
  knob.style.transform="translate(0px,0px)";pad.classList.remove("held");
  if(old!==null&&pad.hasPointerCapture(old))pad.releasePointerCapture(old);
 }
 function move(e){
  const b=pad.getBoundingClientRect(),radius=b.width*.33;
  const dx=e.clientX-b.left-b.width/2,dy=e.clientY-b.top-b.height/2;
  value=stick(dx,dy,radius);
  const d=Math.hypot(dx,dy),scale=d>radius?radius/d:1;
  knob.style.transform="translate("+dx*scale+"px,"+dy*scale+"px)";
 }
 function down(e){if(id!==null||e.button!==0||!enabled())return;e.preventDefault();id=e.pointerId;pad.setPointerCapture(id);pad.classList.add("held");move(e);}
 function drag(e){if(e.pointerId!==id)return;if(!enabled()){reset();return;}move(e);}
 function end(e){if(e.pointerId===id)reset();}
 pad.addEventListener("pointerdown",down);pad.addEventListener("pointermove",drag);
 const events=["pointerup","pointercancel","lostpointercapture"];
 for(const event of events)pad.addEventListener(event,end);
 return {value(){if(id!==null&&!enabled())reset();return value;},active:()=>id!==null,reset,dispose(){reset();pad.removeEventListener("pointerdown",down);pad.removeEventListener("pointermove",drag);for(const event of events)pad.removeEventListener(event,end);}};
}
