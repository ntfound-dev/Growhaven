import {stellarCosmeticSlots,cosmeticAction} from '../chain/stellar-wardrobe-view.mjs';
const make=(tag,text)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;return el;};
const label=kind=>kind.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,c=>c.toUpperCase());
export function mountStellarWardrobe(root,{submit}){
 let portfolio=null,character=0,busy=false,signature='',selected='top';
 function render(){
  const key=JSON.stringify([portfolio,character,busy,selected]);if(key===signature)return;signature=key;root.replaceChildren();
  root.append(make('p','Character NFT #'+character+' · Non-transferable identity'));
  if(!portfolio){root.append(make('p','Wardrobe unavailable. Refresh your character to read confirmed cosmetics.'));return;}
  const nav=make('div');nav.className='wardrobe-slots';nav.setAttribute('aria-label','Cosmetic slots');
  for(const slot of stellarCosmeticSlots){const button=make('button',label(slot));button.type='button';button.disabled=busy;button.setAttribute('aria-pressed',String(selected===slot));button.onclick=()=>{selected=slot;render();};nav.append(button);}
  root.append(nav);
  const current=portfolio.items.find(item=>item.slot===selected&&item.equipped);
  root.append(make('p','Equipped: '+(current?label(current.kind):'Default outfit')));
  for(const item of portfolio.items.filter(i=>i.slot===selected)){
   const card=make('div');card.className='wardrobe-item';card.append(make('strong',label(item.kind)),make('small','NFT #'+item.id+(item.equipped?' · Equipped':'')));
   const action=cosmeticAction(item),button=make('button',item.equipped?'Unequip':'Equip');button.type='button';button.disabled=busy;button.onclick=()=>submit(button.textContent+' '+label(item.kind),action.op,action.args);card.append(button);root.append(card);
  }
  if(!portfolio.items.some(i=>i.slot===selected))root.append(make('p','No owned cosmetics in this slot.'));
  const reset=make('button','Restore default outfit');reset.type='button';reset.disabled=busy||!portfolio.items.some(i=>i.equipped);reset.onclick=()=>submit(reset.textContent,'reset_wardrobe',[]);root.append(reset,make('p','Cosmetic purchases and referral rewards are not active on this testnet. Equipping changes appearance only.'));
 }
 return {setView(next,id){portfolio=next;character=id??0;render();},setBusy(value){busy=value;render();}};
}
