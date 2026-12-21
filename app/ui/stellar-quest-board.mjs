import {dailyEligibility,rankCategories,rankPeriod,dateDay} from '../chain/stellar-quest-view.mjs';
const make=(tag,text)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;return el;};
const human=s=>String(s).replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,c=>c.toUpperCase());
export function mountStellarQuestBoard(root,{read,submit,account}){
 let player=null,owner=null,active=false,busy=false,working=false,epoch=0;
 let tab='daily',request=null,entry=null,claimDay=null,category='Wealth',rank=null,position=null,offset=0,ref=null,history=null,cursor=0,notice='';
 const current=token=>active&&token===epoch&&owner===account();
 function reset(){epoch++;request=null;entry=null;claimDay=null;rank=null;position=null;offset=0;ref=null;history=null;cursor=0;notice='';}
 function button(parent,label,fn,disabled=false,primary=false){
  const el=make('button',label);el.type='button';el.className=primary?'game-primary':'game-secondary';el.dataset.blocked=String(disabled);el.onclick=()=>{if(!busy&&!working&&!disabled)void task(fn);};parent.append(el);return el;
 }
 function sync(){for(const el of root.querySelectorAll('button,input,select'))el.disabled=busy||working||el.dataset.blocked==='true';}
 async function task(fn){
  if(!active||!owner||owner!==account()||busy||working)return;
  const token=epoch;working=true;notice='';sync();
  try{await fn(token);}catch{if(current(token))notice='Could not verify this information. Refresh and try again.';}
  finally{working=false;render();}
 }
 async function loadRequest(token){const raw=await read('daily_request',[owner]);if(current(token))request=dailyEligibility(raw,player);return request;}
 async function loadClaim(token,d){const value=await read('daily_entry',[owner,BigInt(d)]);if(current(token)){claimDay=d;entry=value;}}
 async function loadRank(token,start){
  let day=request?.day;
  if(!['Wealth','AllTimeReferral'].includes(category)&&!day){await loadRequest(token);if(!current(token))return;day=request?.day;}
  const period=rankPeriod(category,day),rows=await read('leaderboard',[category,period,start,10]);if(!current(token))return;
  if(!Array.isArray(rows))throw Error('Invalid ranking page');
  const own=await read('rank_position',[owner,category,period]);if(!current(token))return;
  rank=rows;position=own;offset=start;
 }
 async function loadReferral(token,start){const r=await read('referral',[owner]);if(!current(token))return;ref=r;history=null;if(!r)return;const page=await read('referral_history',[owner,start,10]);if(current(token)){history=page;cursor=start;}}
 function render(){
  root.hidden=!active;root.replaceChildren();if(!active)return;
  const nav=make('nav');nav.className='stellar-quest-tabs';nav.setAttribute('aria-label','Quest board views');
  for(const [id,label] of [['daily','Daily quest'],['rank','Rankings'],['ref','Referrals']]){
   const btn=make('button',label);btn.type='button';btn.className='game-chip';btn.setAttribute('aria-pressed',String(tab===id));btn.onclick=()=>{if(!busy&&!working){tab=id;notice='';render();}};nav.append(btn);
  }
  root.append(nav);
  if(tab==='daily'){
   root.append(make('h3','Daily village request'),make('p','Complete two production actions and a cross-profession delivery trade. Sell one requested item to register for a deferred Coin reward.'));
   button(root,'Refresh daily quest',loadRequest);
   if(request){
    const card=make('section');card.className='stellar-quest-card';
    card.append(make('strong',human(request.item)+' · '+request.price+' Coin'),make('p','Production: '+Math.min(request.completed,2)+'/2'),make('p','Cross-profession trade: '+(request.traded?'Done':'Required')),make('p','In warehouse: '+request.owned),make('p',request.registered?'Registered today.':'Reward is determined after the UTC day closes.'));
    root.append(card);
    button(card,'Complete daily request',async token=>{
     const previous=request;await loadRequest(token);
     if(!current(token)||!request?.eligible||request.day!==previous.day||request.item!==previous.item||request.price!==previous.price){notice='Quest changed or is not eligible. Review the updated request.';return;}
     await submit('Sell 1 '+human(request.item)+' for '+request.price+' Coin and register daily quest','complete_daily',[BigInt(request.day),request.item]);
     if(current(token)){request=null;entry=null;claimDay=null;notice='Refresh to check confirmed quest state.';}
    },!request.eligible,true);
    const label=make('label','Reward date (UTC)'),date=make('input');date.type='date';date.max=request.day>1?new Date((request.day-2)*86400000).toISOString().slice(0,10):'';date.value=claimDay?new Date((claimDay-1)*86400000).toISOString().slice(0,10):date.max;label.append(date);root.append(label);
    date.onchange=()=>{entry=null;claimDay=null;renderClaimState();};
    const claim=make('section');claim.className='stellar-quest-card';root.append(claim);
    function renderClaimState(){
     claim.replaceChildren();button(claim,'Check reward',async token=>{const d=dateDay(date.value);if(d===null||d>=request.day){notice='Select a completed UTC day.';return;}await loadClaim(token,d);});
     if(claimDay!==null){claim.append(make('p',entry?entry.claimed?'Reward already claimed.':'Registered; reward amount is determined on-chain.':'No registration for this date.'));
      button(claim,'Claim daily reward',async token=>{
       const d=claimDay;await loadRequest(token);if(!current(token)||!request||d>=request.day)return;
       await loadClaim(token,d);if(!current(token)||entry?.claimed!==false)return;
       await submit('Claim daily Coin reward for UTC day '+d,'claim_daily',[BigInt(d)]);if(current(token)){entry=null;claimDay=null;notice='Refresh to verify reward status.';}
      },entry?.claimed!==false,true);}
     sync();
    }
    renderClaimState();
   }
  }else if(tab==='rank'){
   root.append(make('h3','Leaderboard'));
   const label=make('label','Category'),select=make('select');for(const c of rankCategories){const o=make('option',human(c));o.value=c;select.append(o);}select.value=category;label.append(select);root.append(label);
   select.onchange=()=>{category=select.value;rank=null;position=null;offset=0;render();};
   button(root,'Refresh rankings',token=>loadRank(token,0));
   if(rank){
    root.append(make('p',position?'Your rank: '+position.position+' / '+position.participants+' · '+position.points+' points':'No ranked position for this category.'));
    for(const [i,row] of rank.entries()){const card=make('div');card.className='stellar-quest-card';card.append(make('strong','#'+(offset+i+1)+' · Player '+row.player_id+(row.owner===owner?' (you)':'')),make('p',String(row.points)+' points'));root.append(card);}
    if(!rank.length)root.append(make('p','No entries on this page.'));
    button(root,'Previous',token=>loadRank(token,Math.max(0,offset-10)),offset===0);
    button(root,'Next',token=>loadRank(token,offset+10),rank.length<10);
   }
  }else{
   root.append(make('h3','Referral network'),make('p','Registration referrals are permanent. Qualification and cosmetic rewards are disabled on this deployment.'));
   button(root,'Refresh referrals',token=>loadReferral(token,0));
   if(ref){
    const card=make('section');card.className='stellar-quest-card';card.append(make('strong','Your code: '+ref.id),make('p','Invited: '+ref.invited),make('p','Referrer: '+(ref.parent||'None')));root.append(card);
    if(history&&Array.isArray(history.children)){for(const child of history.children)root.append(make('p','Player #'+child.id+(Number(child.qualified_at)>0?' · Qualified':' · Registered')));
     button(root,'Previous',token=>loadReferral(token,Math.max(0,cursor-10)),cursor===0);
     button(root,'Next',token=>loadReferral(token,history.next),!history.next);}
   }
  }
  if(notice){const msg=make('p',notice);msg.setAttribute('role','status');root.append(msg);}sync();
 }
 return {setContext(next,visible){const a=account();if(player!==next||owner!==a||active!==visible){player=next;owner=a;active=visible;reset();render();}},setBusy(value){busy=value;sync();}};
}
