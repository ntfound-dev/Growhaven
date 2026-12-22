// Orbit elevation is bounded so the camera cannot pass under the ground.
export function clampCameraPitch(value){return Math.max(-.42,Math.min(.52,value));}
export function farmCameraOrbit({portrait=false,indoors=false,zoom=1,pitch=0}={}){
 return orbitHeight((indoors?6.0:portrait?9.8:8.8)*zoom,(indoors?6.8:portrait?7.6:6.2)*zoom,pitch,indoors);
}
export function orbitHeight(distance,height,pitch=0,indoors=false){
 if(pitch===0)return {distance,height};
 const radius=Math.hypot(distance,height),base=Math.atan2(height,distance);
 const elevation=Math.max(.24,Math.min(1.27,base+(indoors?Math.max(-.18,Math.min(.22,pitch)):clampCameraPitch(pitch))));
 return {distance:Math.cos(elevation)*radius,height:Math.sin(elevation)*radius};
}
// Raise the aim near the upward drag limit, without moving the camera closer to the ground.
export function skyLookLift(distance,pitch,indoors=false){
 if(indoors)return 0;
 const t=Math.max(0,Math.min(1,(-clampCameraPitch(pitch)-.20)/.22));
 return distance*.38*t*t*(3-2*t);
}
// Camera input only. A drag or pinch is never dispatched as a facility tap.
export const CAMERA_ZOOMS=Object.freeze([.75,1,1.65]);
export function clampCameraZoom(value,indoors=false){return Math.max(.75,Math.min(indoors?1.35:1.65,value));}
export function nextCameraZoom(value){return value<.95?1:value<1.6?1.65:.75;}
export function mountCameraGestures(surface,{enabled,rotate,zoomBy,onTap}){
 const pointers=new Map();let moved=false,origin=null;
 const distance=()=>{const [a,b]=pointers.values();return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0;};
 function clear(){for(const id of pointers.keys())if(surface.hasPointerCapture(id))surface.releasePointerCapture(id);pointers.clear();origin=null;moved=false;}
 surface.addEventListener("pointerdown",e=>{
  if(!enabled()||e.button!==0||pointers.size>=2)return;
  if(!pointers.size){origin={x:e.clientX,y:e.clientY};moved=false;}else moved=true;
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});surface.setPointerCapture(e.pointerId);
 });
 surface.addEventListener("pointermove",e=>{
  const previous=pointers.get(e.pointerId);if(!previous)return;
  if(!enabled()){clear();return;}
  const before=distance();pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pointers.size===2){moved=true;const after=distance();if(before>8&&after>8)zoomBy(after/before);return;}
  if(!moved&&origin&&Math.hypot(e.clientX-origin.x,e.clientY-origin.y)>10){moved=true;rotate(e.clientX-origin.x,e.clientY-origin.y);}
  else if(moved)rotate(e.clientX-previous.x,e.clientY-previous.y);
 });
 surface.addEventListener("pointerup",e=>{
  if(!pointers.has(e.pointerId))return;
  const isTap=!moved&&pointers.size===1&&origin&&Math.hypot(e.clientX-origin.x,e.clientY-origin.y)<=10&&enabled();
  pointers.delete(e.pointerId);if(surface.hasPointerCapture(e.pointerId))surface.releasePointerCapture(e.pointerId);
  if(!pointers.size){origin=null;moved=false;}if(isTap)onTap(e);
 });
 for(const event of ["pointercancel","lostpointercapture"])surface.addEventListener(event,e=>{if(pointers.delete(e.pointerId)){moved=true;if(!pointers.size)origin=null;}});
 surface.addEventListener("wheel",e=>{if(!enabled())return;e.preventDefault();zoomBy(Math.exp(-e.deltaY*.001));},{passive:false});
 const win=surface.ownerDocument.defaultView;win.addEventListener("blur",clear);win.addEventListener("pagehide",clear);surface.ownerDocument.addEventListener("visibilitychange",()=>{if(surface.ownerDocument.hidden)clear();});
 return {clear};
}
