import {tradeActions,tradeSummary} from '../chain/stellar-trade-view.mjs';
const make=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
// Bounded lookup by ID; the deployed Commerce ABI does not expose listing pages.
export function mountStellarTrade(root,{read,submit,account,discover}){
 const form=root.querySelector('form'),type=root.querySelector('select'),id=root.querySelector('input'),output=root.querySelector('[data-trade-result]');
 const browse=root.querySelector('[data-trade-browse]'),results=root.querySelector('[data-trade-list]');
 let player=null,busy=false,record=null,generation=0,kind='order',listGeneration=0;
 function clearList(){listGeneration++;results.replaceChildren();}
 browse.onclick=async()=>{
  if(busy||type.value==='nft')return;clearList();const token=listGeneration,k=type.value;results.textContent='Reading recent market events…';
  try{const found=await discover(k);if(token!==listGeneration)return;results.replaceChildren(make('p','Recent '+k+' activity · ledgers '+found.startLedger+'–'+found.latestLedger+(found.truncated?' · limited results':'')+(found.skipped?' · some records unavailable':'')));
   for(const r of found.records){const button=make('button','#'+r.id+' · '+tradeSummary(k,r).filter(Boolean).join(' · '));button.type='button';button.disabled=busy;button.onclick=()=>{if(busy)return;id.value=String(r.id);form.requestSubmit();};results.append(button);}
   if(!found.records.length)results.append(make('p','No active records found in this recent window. Search a known ID below.'));
  }catch{if(token===listGeneration)results.textContent='Recent events unavailable. Search by known ID instead.';}
 };
 function clear(){record=null;generation++;output.replaceChildren();}
 function render(){
  output.replaceChildren();if(!record)return;
  const summary=make('p',tradeSummary(kind,record).filter(Boolean).join(' · '));output.append(summary);
  if(record.deadline)output.append(make('p','Deadline: '+new Date(Number(record.deadline)*1000).toLocaleString()));
  for(const a of tradeActions(kind,record,account(),player,Date.now()/1000)){
   const button=make('button',a.label);button.type='button';button.disabled=busy||!!a.disabled;
   button.onclick=async()=>{if(busy)return;const captured=record;await submit(a.label,a.op,a.args);if(record===captured)clear();};output.append(button);
  }
 }
 type.onchange=()=>{clear();clearList();browse.disabled=busy||type.value==='nft';};id.oninput=clear;
 form.onsubmit=async e=>{
  e.preventDefault();if(busy||!form.reportValidity())return;clear();const token=generation;kind=type.value;const n=Number(id.value);
  try{let value;if(kind==='nft'){const asset=await read('asset',[n]);if(asset){const listing=await read('nft_listing',[n]);value={...listing,id:n,asset};}}else value=await read(kind,[n]);
   if(token!==generation)return;if(!value){output.textContent='No record found for this ID.';return;}record=value;render();
  }catch{if(token===generation)output.textContent='Unable to verify this record. Try again.';}
 };
 return {setPlayer(p){player=p;render();},setBusy(v){busy=v;for(const el of root.querySelectorAll('button,input,select'))el.disabled=v;browse.disabled=v||type.value==='nft';render();},clear(){clear();clearList();}};
}
