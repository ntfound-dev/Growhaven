import {rect,blocked,PLAYER_RADIUS} from "../../world/rooms.mjs";
export const GATE_X=15,GATE_Z=8.5,GATE_WIDTH=2.6;
export const STALLS=[{x:13.2,z:15.15,feedX:13.2,feedZ:13.55,postX:12.15,postZ:14.05,milkX:14.8,milkZ:15.15},{x:16.8,z:15.15,feedX:16.8,feedZ:13.55,postX:17.85,postZ:14.05,milkX:15.2,milkZ:15.15}];
export function inPen(x,z){return Math.abs(x-15)<4.5&&z>8.5&&z<17.5}
export function gateClear(x,z){return !blocked(x,z,[rect(GATE_X,GATE_Z+.65,GATE_WIDTH+.12,1.55)],PLAYER_RADIUS+.05)}
export function gateState(){return {open:false,progress:0,origin:null,crossed:false}}
export function toggleGate(g,x,z){if(g.open){if(!gateClear(x,z))return g;return {...g,open:false,origin:null,crossed:false}}if(g.progress>.01)return g;return {...g,open:true,origin:inPen(x,z),crossed:false}}
export function updateGate(g,x,z,dt){
 let {open,progress,origin,crossed}=g;
 if(open&&origin!==null){if(inPen(x,z)!==origin)crossed=true;if(crossed&&gateClear(x,z)){open=false;origin=null;crossed=false}}
 // Reopen if the player approaches the moving leaves before closure finishes.
 if(!open&&progress>0&&!gateClear(x,z)){open=true;origin=inPen(x,z);crossed=false}
 progress=Math.max(0,Math.min(1,progress+(open?1:-1)*dt*2.8));
 return {open,progress,origin,crossed}
}
export function gateBlocks(progress){if(progress<.98)return [rect(GATE_X,GATE_Z,GATE_WIDTH,.22)];
 return [-1,1].map(s=>rect(GATE_X+s*GATE_WIDTH/2,GATE_Z+GATE_WIDTH/4,.20,GATE_WIDTH/2))}
export function stallBounds(){return [rect(12.0,15.45,.20,2.8),rect(18,15.45,.20,2.8),...STALLS.flatMap(s=>[rect(s.x,s.feedZ,1.85,.55),rect(s.x,s.z,2.05,2.95)])]}
export function cowPose(i,t,fedAt,now,tied=true){const s=STALLS[i],phase=i*2.7,age=fedAt?now-fedAt:Infinity,eating=age>=0&&age<16000;
 return {x:s.x+Math.sin(t*.68+phase)*(tied?.075:.16),z:s.z+Math.sin(t*.47+phase)*(tied?.06:.19),yaw:Math.PI+Math.sin(t*.55+phase)*(tied?.075:.16),head:eating?.52+.045*Math.sin(t*7+phase):.06*Math.sin(t*1.3+phase),chew:eating?.5+.5*Math.sin(t*8+phase):.1+.1*Math.sin(t*3+phase),breath:1+.018*Math.sin(t*2.1+phase),tail:.33*Math.sin(t*2.8+phase)+.10*Math.sin(t*6+phase),ear:.14*Math.sin(t*2.7+phase),blink:(t+phase)%5.4<.14?.12:1,eating}}

export const MILK_DELAY=20000,MILK_PRICE=10;
export function milkReady(n,i,now){return Number.isInteger(i)&&i>=0&&i<STALLS.length&&n.fedAt[i]>0&&now-n.fedAt[i]>=MILK_DELAY&&n.milkedAt[i]<n.fedAt[i]}
export function nearMilking(i,x,z){const s=STALLS[i];return !!s&&inPen(x,z)&&Math.hypot(x-s.milkX,z-s.milkZ)<.80}
export function nearFeed(i,x,z){const s=STALLS[i];return !!s&&inPen(x,z)&&Math.hypot(x-s.feedX,z-(s.feedZ-.65))<1.35}
