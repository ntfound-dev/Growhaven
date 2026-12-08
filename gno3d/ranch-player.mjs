// Pure player animation and ephemeral sample-animal care; never changes wallet balances.
export const RANCH_ACTIONS=Object.freeze({
 feed:Object.freeze({label:"Give feed",duration:2.6,prop:"feed"}),
 water:Object.freeze({label:"Fill water",duration:3,prop:"water"}),
 milk:Object.freeze({label:"Milk cow",duration:3.4,prop:"milk"}),
 clean:Object.freeze({label:"Collect manure",duration:2.8,prop:"shovel"}),
 treat:Object.freeze({label:"Treat illness",duration:3,prop:"medicine"}),
 eggs:Object.freeze({label:"Collect eggs",duration:2.2,prop:null}),
 beeCare:Object.freeze({label:"Care for hive",duration:2.6,prop:"beeTool"}),
 smokeHive:Object.freeze({label:"Calm bees",duration:2.8,prop:"smoker"}),
 honey:Object.freeze({label:"Collect honey",duration:3.8,prop:"honey"}),
 beeFeed:Object.freeze({label:"Refill syrup feeder",duration:2.8,prop:"syrup"}),
 beeWater:Object.freeze({label:"Refill bee water",duration:3,prop:"water"}),
 beeTreat:Object.freeze({label:"Treat colony",duration:3,prop:"medicine"})
});
const clamp=(v,min=0,max=100)=>Math.min(max,Math.max(min,v));
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
export function ranchWorkPose(action,t){
 const spec=RANCH_ACTIONS[action];if(!spec)return null;
 const blend=smooth(Math.min(t,spec.duration-t)/.28),wave=Math.sin(t*9);
 const poses={
  feed:[.28,-.88-.10*wave,-.93+.10*wave,.22,.17,.08],
  water:[.32,-.45,-1.18,.18,.22,.06],
  milk:[.58,-.85-.18*wave,-.85+.18*wave,.38,.43,.23],
  clean:[.56,-.72-.25*wave,-1.12+.35*wave,.27,.32,.17],
  treat:[.34,-.8,-1.12+.10*wave,.25,.30,.09],
  eggs:[.55,-.6,-1.05+.15*wave,.33,.40,.20],
  beeCare:[.22,-.65,-1.02+.12*wave,.26,.16,.08],
  smokeHive:[.12,-.60,-1.05+.18*wave,.20,.12,.04],
  honey:[.25,-.82-.10*wave,-1.08+.13*wave,.30,.19,.09],
  beeFeed:[.30,-.45,-1.14,.19,.22,.08],
  beeWater:[.35,-.45,-1.18,.18,.24,.08],
  beeTreat:[.24,-.72,-1.02+.10*wave,.24,.18,.07]
 };
 const [lean,left,right,elbow,knee,lower]=poses[action];
 return {lean:lean*blend,left:left*blend,right:right*blend,elbow:-elbow*blend,knee:knee*blend,lower:-lower*blend,prop:spec.prop,tilt:["water","beeFeed","beeWater"].includes(action)?.8*blend:0};
}
export function createSampleCow(i,t=0){
 return {hunger:[84,36,64,45,77,20][i%6],thirst:[30,90,49,80,25,42][i%6],sick:i%6===2,action:null,until:0,last:t,milkReady:true,manureReady:true,manureAt:0};
}
export function tickSampleCow(c,t){
 const dt=Math.max(0,t-c.last);
 if(dt){c.hunger=clamp(c.hunger+dt*.65);c.thirst=clamp(c.thirst+dt*.8);if(c.hunger>=98&&c.thirst>=98)c.sick=true;c.last=t;}
 if(c.action&&t>=c.until)c.action=null;
 if(!c.manureReady&&t>=c.manureAt)c.manureReady=true;
 return c;
}
export function sampleCowStatus(c,t){
 tickSampleCow(c,t);
 const state=c.action??(c.sick?"sick":c.thirst>=72?"thirsty":c.hunger>=72?"hungry":"idle");
 return {state,hunger:Math.round(c.hunger),thirst:Math.round(c.thirst),sick:c.sick,milkReady:c.milkReady,manureReady:c.manureReady};
}
export function applySampleCare(c,action,t){
 tickSampleCow(c,t);
 if(action==="feed"){c.hunger=12;c.action="eat";c.until=t+6;c.milkReady=true;}
 else if(action==="water"){c.thirst=8;c.action="drink";c.until=t+6;}
 else if(action==="treat"){if(!c.sick)return false;c.sick=false;c.action="recover";c.until=t+6;}
 else if(action==="milk"){if(c.sick||!c.milkReady)return false;c.milkReady=false;}
 else if(action==="clean"){if(!c.manureReady)return false;c.manureReady=false;c.manureAt=t+60;}
 else return false;
 return true;
}
export function sampleCowPose(c,t,i){
 const status=sampleCowStatus(c,t),state=status.state,b=state==="eat"||state==="drink"?smooth(Math.min(1,(c.until-t)/.65,(t-(c.until-6))/.65)):1;
 const eat=state==="eat"?b:0,drink=state==="drink"?b:0,sick=c.sick?1:0;
 return {...status,sick,blend:b,x:.72*(drink-eat),z:.46*(eat+drink),pitch:.68*eat+.82*drink+.27*sick,chew:eat*(.5+.5*Math.sin((t+i)*7)),energy:1-.72*sick};
}
export function ranchCollectionSteps(command){return command==="CollectCow"?["milk","clean"]:[];}
export function ranchCommandAction(command){return ({FeedCow:"feed",CollectCow:"milk",FeedHen:"feed",CollectHen:"eggs"})[command]??null;}
