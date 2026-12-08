// Local visual behavior only; no wallet, storage, inventory or contract writes.
// Hunger/thirst/illness indicators describe sample animals, not real NFT health.
const smooth=x=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t);};
const phases=[["idle",8],["hungry",5],["eat",8],["thirsty",5],["drink",8],["rest",6],["sick",7],["recover",6]];
export const RANCH_LIFE_PERIOD=phases.reduce((n,p)=>n+p[1],0);
export function cowLife(t,i,preview){
 const time=Math.max(0,t)+i*7.3;
 const sequence=preview?phases:[["idle",10],["eat",7],["drink",7],["rest",7]];
 const period=preview?RANCH_LIFE_PERIOD:31;
 let age=time%period,state="idle",duration=1;
 for(const [name,length] of sequence){if(age<length){state=name;duration=length;break;}age-=length;}
 const blend=smooth(Math.min(age,duration-age)/.8),eat=state==="eat"?blend:0,drink=state==="drink"?blend:0,sick=state==="sick"?blend:0;
 const hunger=state==="hungry"?88:state==="eat"?Math.round(88-age/duration*75):state==="idle"?42:15;
 const thirst=state==="thirsty"?91:state==="drink"?Math.round(91-age/duration*78):state==="idle"?38:14;
 return {state,hunger,thirst,sick,blend,x:.72*(drink-eat),z:.46*(eat+drink),pitch:.68*eat+.82*drink+.27*sick,chew:eat*(.5+.5*Math.sin(time*7)),energy:1-.72*sick};
}
export function workerLife(t,stallXs){
 const count=stallXs.length,step=9.5,cycle=step*count*2;
 const age=((Math.max(0,t)%cycle)+cycle)%cycle,index=Math.floor(age/step),local=age%step;
 const slot=index<count?index:2*count-1-index,prev=index===0?0:index===count?count-1:index<count?slot-1:Math.min(count-1,slot+1);
 const walking=local<3.1,dx=stallXs[slot]-stallXs[prev];
 const action=walking?"walk":["feed","water","check"][(index+Math.floor(t/cycle))%3];
 return {action,x:stallXs[prev]+dx*smooth(local/3.1),z:-8.45,yaw:walking&&Math.abs(dx)>.01?Math.sign(dx)*Math.PI/2:Math.PI,phase:local,work:walking?0:smooth((local-3.1)/.45)*smooth((step-local)/.45)};
}
