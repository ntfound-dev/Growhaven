import {tradeActions,tradeSummary} from '../chain/stellar-trade-view.mjs';
const make=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
// Bounded lookup by ID; the deployed Commerce ABI does not expose listing pages.
export function mountStellarTrade(root,{read,submit,account}){
 const form=root.querySelector('form'),type=root.querySelector('select'),id=root.querySelector('input'),output=root.querySelector('[data-trade-result]');
 let player=null,busy=false,record=null,generation=0,kind='order';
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
 type.onchange=clear;id.oninput=clear;
 form.onsubmit=async e=>{
  e.preventDefault();if(busy||!form.reportValidity())return;clear();const token=generation;kind=type.value;const n=Number(id.value);
  try{let value;if(kind==='nft'){const asset=await read('asset',[n]);if(asset){const listing=await read('nft_listing',[n]);value={...listing,id:n,asset};}}else value=await read(kind,[n]);
   if(token!==generation)return;if(!value){output.textContent='No record found for this ID.';return;}record=value;render();
  }catch{if(token===generation)output.textContent='Unable to verify this record. Try again.';}
 };
 return {setPlayer(p){player=p;render();},setBusy(v){busy=v;for(const el of root.querySelectorAll('button,input,select'))el.disabled=v;render();},clear};
}
