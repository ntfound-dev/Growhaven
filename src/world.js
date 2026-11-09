import { CROPS, getPlotStatus } from './engine.js';

const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function leaves(x,y,color='#4D9F50'){
  return `<path d="M${x} ${y}q-9 -23 -23 -18q0 18 23 18ZM${x} ${y}q9 -22 22 -17q0 19 -22 17Z" fill="${color}" stroke="#367D40" stroke-width="1.6"/>`;
}
function cropSymbol(kind,status,seed){
  if(status==='growing'){
    return `<g class="crop-sway"><path d="M0 13V-6" stroke="#50833D" stroke-width="4" stroke-linecap="round"/>${leaves(0,1)}<circle cy="-9" r="5" fill="#8CC963"/></g>`;
  }
  if(kind===1){
    return `<g class="crop-sway" stroke-linecap="round">
      <path d="M-15 22L-20 -21M0 23L0 -27M17 22L21 -20" stroke="#6F9237" stroke-width="4"/>
      ${[-20,0,21].map((x,i)=>Array.from({length:5},(_,j)=>`<ellipse cx="${x+(j%2?5:-5)}" cy="${-20+j*9-(i===1?6:0)}" rx="5" ry="8" fill="${j%2?'#F2CE61':'#E5B549'}" transform="rotate(${j%2?35:-35},${x},${-20+j*9})"/>`).join('')).join('')}</g>`;
  }
  if(kind===2){
    return `<g class="crop-sway">${leaves(-12,-4,'#539B48')}${leaves(10,-9,'#448A42')}
      <path d="M-16 4Q-14 24 -3 26Q8 24 5 4Z" fill="#E88B42" stroke="#B96837" stroke-width="2"/>
      <path d="M5 4Q8 24 20 24Q30 23 25 3Z" fill="#F3A454" stroke="#B96837" stroke-width="2"/></g>`;
  }
  if(kind===3){
    return `<g class="crop-sway"><path d="M-16 23L-12 -30M13 25L13 -36" stroke="#4B9639" stroke-width="6" stroke-linecap="round"/>
      ${leaves(-15,-2)}${leaves(13,-5)}
      <ellipse cx="-11" cy="0" rx="8" ry="19" fill="#F7CF59" stroke="#C9A341" stroke-width="2" transform="rotate(-20 -11 0)"/>
      <ellipse cx="16" cy="-4" rx="8" ry="19" fill="#F4BE48" stroke="#C9A341" stroke-width="2" transform="rotate(12 16 -4)"/></g>`;
  }
  return '';
}
function onePlot(p,i,selected,now){
  const row=Math.floor(i/4),col=i%4;
  const x=472+(col-row)*109,y=292+(col+row)*49;
  const status=getPlotStatus(p,now);
  const corners=`${x},${y-44} ${x+91},${y} ${x},${y+45} ${x-91},${y}`;
  const top=`${x},${y-38} ${x+83},${y} ${x},${y+38} ${x-83},${y}`;
  let soil=status==='locked'?'url(#lockedSoil)':status==='empty'?'url(#fieldSoil)':'url(#plantedSoil)';
  const flowers=status==='ready' ? `<g opacity=".95"><circle cx="${x-41}" cy="${y+17}" r="4" fill="#FFEB91"/><circle cx="${x+47}" cy="${y+11}" r="4" fill="#E9D48C"/></g>` : '';
  const plants = p.crop ? `<g transform="translate(${x} ${y-5})"><g transform="translate(-38,5) scale(.75)">${cropSymbol(p.crop,status)}</g><g transform="translate(0,-7) scale(.83)">${cropSymbol(p.crop,status)}</g><g transform="translate(39,6) scale(.72)">${cropSymbol(p.crop,status)}</g></g>`:'';
  return `<g class="plot ${status} ${selected?'selected':''}" data-plot="${i}" role="button" tabindex="0" aria-label="Plot ${i+1}, ${p.unlocked?(p.crop?CROPS[p.crop].name+' '+status:'empty'):'locked'}">
    <polygon points="${corners}" fill="#72492B" stroke="${selected?'#FFF2A9':'#785637'}" stroke-width="${selected?7:5}" stroke-linejoin="round"/>
    <polygon points="${top}" fill="${soil}" stroke="${selected?'#FFF1AD':'#B98C5B'}" stroke-width="${selected?4:2}" stroke-linejoin="round"/>
    ${status==='locked'?`<polygon points="${top}" fill="#253F35" opacity=".48"/><g transform="translate(${x} ${y+6})"><rect x="-13" y="-5" width="26" height="21" rx="5" fill="#E6D9AD"/><path d="M-8 -5v-9a8 8 0 0 1 16 0v9" fill="none" stroke="#E6D9AD" stroke-width="5"/></g>`:
      `<path d="M${x-57} ${y+2}q57 -26 114 0 M${x-54} ${y+20}q54 -28 108 0" fill="none" stroke="#6F4B2C" stroke-width="4" opacity=".42"/>${plants}${flowers}`}
    ${status==='ready'?`<g class="ready-spark" transform="translate(${x+59} ${y-35})"><circle r="13" fill="#FFF7C0"/><path d="M0 -9L3 -3L9 0L3 3L0 9L-3 3L-9 0L-3 -3Z" fill="#E4AD32"/></g>`:''}
    ${selected?`<g transform="translate(${x} ${y-59})"><rect x="-45" y="-11" width="90" height="23" rx="11" fill="#FFFAE6"/><text y="5" text-anchor="middle" font-size="13" font-weight="800" fill="#345A3C">PLOT ${String(i+1).padStart(2,'0')}</text></g>`:''}
  </g>`;
}
function tree(x,y,s=1,tint=0){
 const shades=[['#2B6D46','#4E9E57','#76BC62'],['#376C4A','#539B5B','#89C876'],['#2F744B','#5B9F56','#9CC66A']][tint%3];
 return `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cy="22" rx="46" ry="14" fill="#164A35" opacity=".17"/>
 <path d="M-8 5L-7 29L9 29L7 4Z" fill="#89633F"/><circle cx="-18" cy="-10" r="31" fill="${shades[0]}"/>
 <circle cx="12" cy="-20" r="36" fill="${shades[1]}"/><circle cx="-2" cy="-47" r="30" fill="${shades[2]}"/>
 <circle cx="-27" cy="-26" r="9" fill="#B7D978" opacity=".5"/><circle cx="20" cy="-42" r="7" fill="#B7D978" opacity=".5"/></g>`;
}
function farmhouse(){return `<g transform="translate(732,117)">
<ellipse cx="111" cy="145" rx="180" ry="54" fill="#3C7656" opacity=".3"/>
<path d="M15 40L110 -11L195 39L195 128L20 128Z" fill="#F1C486" stroke="#926D41" stroke-width="4"/>
<path d="M-5 49L108 -36L215 49L191 63L108 -8L18 65Z" fill="#B86543" stroke="#6B4938" stroke-width="5"/>
<path d="M18 63L107 0L193 63" fill="none" stroke="#DC8F5C" stroke-width="4"/>
<path d="M52 73H95V129H52Z" fill="#9D6442"/><path d="M118 66H168V106H118Z" fill="#5C9D99" stroke="#FFF3C9" stroke-width="7"/>
<path d="M142 67V104M119 84H168" stroke="#F6E3B5" stroke-width="5"/>
<path d="M8 126H203" stroke="#825A38" stroke-width="9"/>
<path d="M90 128L90 186L148 200L200 135" fill="#C9AE79" opacity=".7"/>
<g transform="translate(18,115)"><rect x="0" y="0" width="45" height="14" rx="5" fill="#E1B86E"/><circle cx="7" cy="11" r="6" fill="#6F583B"/><circle cx="38" cy="11" r="6" fill="#6F583B"/></g>
</g>`;}
export function worldSVG(state,selected,now=Date.now()/1000,mobile=false){
 const plots=(state?.plots||Array.from({length:12},(_,i)=>({unlocked:i<6,crop:0,readyAt:0}))).map((p,i)=>onePlot(p,i,selected===i,now)).join('');
 const v=mobile?'195 112 665 540':'0 0 1000 660';
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${v}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Interactive isometric Growhaven farming landscape" class="world-svg">
 <defs>
   <linearGradient id="grass" x2="0" y2="1"><stop stop-color="#B8D883"/><stop offset="1" stop-color="#8EBB71"/></linearGradient>
   <linearGradient id="fieldSoil" x2="1" y2=".4"><stop stop-color="#B98252"/><stop offset="1" stop-color="#885936"/></linearGradient>
   <linearGradient id="plantedSoil" x2="1" y2="1"><stop stop-color="#B17C49"/><stop offset="1" stop-color="#A16B42"/></linearGradient>
   <linearGradient id="lockedSoil"><stop stop-color="#969777"/><stop offset="1" stop-color="#607F6C"/></linearGradient>
   <linearGradient id="water" x2="1" y2="1"><stop stop-color="#A5E0CF"/><stop offset="1" stop-color="#55A9AF"/></linearGradient>
   <pattern id="grains" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M5 10l3 -2M21 22l3 -3M13 26l-1 -4" stroke="#5B9959" opacity=".25" stroke-width="2"/></pattern>
   <filter id="shadow"><feGaussianBlur stdDeviation="9"/></filter>
 </defs>
 <rect width="1000" height="660" fill="url(#grass)"/>
 <path d="M0 0H1000V143Q862 178 749 136Q616 104 474 156Q257 212 0 119Z" fill="#C6E19D"/>
 <path d="M0 605Q139 526 251 564Q370 604 539 567Q801 511 1000 603V660H0Z" fill="#76AF75"/>
 <rect width="1000" height="660" fill="url(#grains)"/>
 <path d="M-20 382Q120 363 170 479T88 700H-30Z" fill="url(#water)" stroke="#B0DDD0" stroke-width="12"/>
 <path d="M-15 396Q114 402 145 496T79 680" fill="none" stroke="#E7F9E8" opacity=".7" stroke-width="4" stroke-dasharray="25 29"/>
 <path d="M150 120Q282 169 376 183Q495 206 622 179L754 190L835 269" fill="none" stroke="#EED8A2" stroke-width="35" stroke-linecap="round"/>
 <path d="M159 124Q286 168 377 190Q504 210 623 182L756 191L837 274" fill="none" stroke="#C69E70" stroke-width="3" stroke-linecap="round" stroke-dasharray="13 21"/>
 ${tree(86,146,1.06,0)}${tree(192,98,.75,1)}${tree(75,330,.83,2)}${tree(975,323,.93,1)}${tree(981,110,.78,0)}
 ${farmhouse()}
 <g transform="translate(640,157)"><ellipse cx="0" cy="20" rx="38" ry="9" fill="#234C3B" opacity=".2"/><rect x="-18" y="-27" width="39" height="46" rx="4" fill="#A66D4C"/><path d="M-27 -27L2 -56L29 -27Z" fill="#BD654D" stroke="#87533A" stroke-width="3"/><rect x="-2" y="-10" width="14" height="29" fill="#755541"/></g>
 <g stroke="#E9D5A6" fill="none" stroke-width="9" stroke-linecap="round" opacity=".98"><path d="M108 321l83 34 55 -25M105 342l84 33 55 -26M120 315v45M178 347v44M245 319v45"/></g>
 <g transform="translate(220,219)"><ellipse rx="39" ry="20" fill="#5D9869" opacity=".6"/><ellipse ry="10" rx="26" fill="#E8E3B1"/><path d="M-13 -22L0 -38L20 -20L25 5L-7 8Z" fill="#E6B96E"/><circle cx="6" cy="-16" r="6" fill="#D98D41"/></g>
 <ellipse cx="502" cy="480" rx="381" ry="155" fill="#3A7552" opacity=".12" filter="url(#shadow)"/>
 ${plots}
 <g transform="translate(924,526)">${tree(0,0,1.02,2)}</g>
 <g transform="translate(171,540)">${tree(0,0,.80,1)}</g>
 <g transform="translate(745,590)">${tree(0,0,.7,0)}</g>
 <g transform="translate(270,162)"><circle r="5" fill="#FBEBA1"/><path d="M-9 0h18M0 -9v18" stroke="#FBF8D6" stroke-width="2"/></g>
 <g transform="translate(512,119)"><circle r="3" fill="#FFEDB4"/><path d="M-7 0h14M0 -7v14" stroke="#FFFCE0" stroke-width="2"/></g>
 </svg>`;
}
