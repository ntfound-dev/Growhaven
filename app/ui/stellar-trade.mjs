import {renderStellarNftCard} from './stellar-nft-card.mjs';
import {tradeActions,tradeSummary} from '../chain/stellar-trade-view.mjs';
import {createProductionPanelUI} from './production-panel-ui.mjs';
import {marketArt} from '../market/market-art.mjs';
const make=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
// Bounded lookup by ID; the deployed Commerce ABI does not expose listing pages.
export function mountStellarTrade(root,{read,submit,account,discover,page}){
 const form=root.querySelector('form'),type=root.querySelector('select'),id=root.querySelector('input'),output=root.querySelector('[data-trade-result]');
 const browse=root.querySelector('[data-trade-browse]'),all=root.querySelector('[data-trade-all]'),older=root.querySelector('[data-trade-older]'),results=root.querySelector('[data-trade-list]');
 root.classList.add('village-game-dialog','stellar-trade-panel');
 const artFor=item=>{const image=make('img');image.alt='';image.className='stellar-trade-art';try{image.src=marketArt(item);}catch{image.src='./assets/nft/tool.svg';}return image;};
 const {chefTile}=createProductionPanelUI({doc:root.ownerDocument,body:results,artFor,line:(parent,text)=>parent.append(make('p',text))});
 let player=null,busy=false,record=null,generation=0,kind='order',listGeneration=0,next=null;
 function clearList(){listGeneration++;next=null;older.hidden=true;results.replaceChildren();}
 function showRecords(records){
  for(const r of records){const k=type.value,summary=tradeSummary(k,r).filter(Boolean),item=k==='order'?r.item:k==='barter'?r.give:r.asset?.kind;
   const button=make('button','#'+r.id+' · Inspect');button.type='button';button.className='game-secondary';button.disabled=busy;button.onclick=()=>{if(busy)return;id.value=String(r.id);form.requestSubmit();};
   chefTile(results,item,summary[0]??'Trade',summary.slice(1).join(' · '),button);
  }
 }
 async function scan(before=null){
  if(busy)return;clearList();const stamp=listGeneration,k=type.value;results.textContent='Reading contract storage…';
  try{
   const found=await page(k,before);if(stamp!==listGeneration)return;
   results.replaceChildren(make('p','On-chain '+k+' IDs · highest '+found.total+' · ledger '+found.ledger));
   if(found.missing)results.append(make('p',found.missing+' IDs have no live record in this page. Archived entries may be unavailable; NFTs without listings also have no record.'));
   showRecords(found.records);if(!found.records.length)results.append(make('p','No open listing found in this page.'));
   next=found.next;older.hidden=next===null;older.disabled=busy;
  }catch{if(stamp===listGeneration)results.textContent='Contract storage unavailable. Try recent events or a known ID.';}
 }
 all.onclick=()=>scan();older.onclick=()=>{if(next!==null)void scan(next);};
 browse.onclick=async()=>{
  if(busy||type.value==='nft')return;clearList();const token=listGeneration,k=type.value;results.textContent='Reading recent market events…';
  try{const found=await discover(k);if(token!==listGeneration)return;results.replaceChildren(make('p','Recent '+k+' activity · ledgers '+found.startLedger+'–'+found.latestLedger+(found.truncated?' · limited results':'')+(found.skipped?' · some records unavailable':'')));
   showRecords(found.records);
   if(!found.records.length)results.append(make('p','No active records found in this recent window. Search a known ID below.'));
  }catch{if(token===listGeneration)results.textContent='Recent events unavailable. Search by known ID instead.';}
 };
 function clear(){record=null;generation++;output.replaceChildren();}
 function render(){
  output.replaceChildren();if(!record)return;
  const summary=make('p',tradeSummary(kind,record).filter(Boolean).join(' · '));output.append(summary);
  if(kind==='nft'&&record.asset&&record.owner)renderStellarNftCard(output,record.id,record.asset,record.owner,account());
  if(kind==='nft'&&record.price>0&&record.seller!==record.owner){output.append(make('p','Listing owner does not match current NFT owner. Refresh before trading.'));return;}
  if(record.deadline)output.append(make('p','Deadline: '+new Date(Number(record.deadline)*1000).toLocaleString()));
  for(const a of tradeActions(kind,record,account(),player,Date.now()/1000)){
   const button=make('button',a.label);button.type='button';button.className=/^(cancel_|release_|expire_)/.test(a.op)?'game-secondary':'game-primary';button.disabled=busy||!!a.disabled;
   button.onclick=async()=>{if(busy)return;const captured=record;await submit(a.label,a.op,a.args);if(record===captured)clear();};output.append(button);
  }
 }
 type.onchange=()=>{clear();clearList();browse.disabled=busy||type.value==='nft';};id.oninput=clear;
 form.onsubmit=async e=>{
  e.preventDefault();if(busy||!form.reportValidity())return;clear();const token=generation;kind=type.value;const n=Number(id.value);
  try{let value;if(kind==='nft'){const asset=await read('asset',[n]);if(asset){const owner=await read('owner_of',[n]),listing=await read('nft_listing',[n]);value={...listing,id:n,asset,owner};}}else value=await read(kind,[n]);
   if(token!==generation)return;if(!value){output.textContent='No record found for this ID.';return;}record=value;render();
  }catch{if(token===generation)output.textContent='Unable to verify this record. Try again.';}
 };
 return {setPlayer(p){player=p;render();},setBusy(v){busy=v;for(const el of root.querySelectorAll('button,input,select'))el.disabled=v;browse.disabled=v||type.value==='nft';older.disabled=v||next===null;render();},clear(){clear();clearList();}};
}
