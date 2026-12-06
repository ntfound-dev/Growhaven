// Presentation only: recovery remains authoritative on chain.
export const HOME_SEAT=Object.freeze({x:2.04,z:1.48,top:.44,approachX:1.02,approachZ:1.48,radius:.92,yaw:Math.PI});
export const SEAT_RIG=Object.freeze({hip:.64,thigh:.27,shin:.24,boot:.14});
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
export function seatPose(amount){
 const blend=smooth(amount);
 return {blend,bodyY:(HOME_SEAT.top-SEAT_RIG.hip)*blend,hipX:-Math.PI/2*blend,kneeX:Math.PI/2*blend,armX:-.32*blend};
}
export function advanceSeat(pose,dt){
 const entering=Math.min(1,pose.entering+dt/.55);
 let hold=pose.hold,leaving=pose.leaving;
 if(pose.settled&&entering===1){hold=Math.max(0,hold-dt);if(hold===0)leaving=Math.min(1,leaving+dt/.45);}
 return {entering,hold,leaving,amount:entering*(1-leaving),done:leaving===1};
}
