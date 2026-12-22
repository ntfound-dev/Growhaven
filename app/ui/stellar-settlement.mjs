import {settlementView} from '../chain/stellar-settlement-view.mjs';
export function mountStellarSettlement(root,{read,account}){
 const output=root.querySelector('[data-settlement-status]'),button=root.querySelector('button');
 let revision=0,owner=null,busy=false,reading=false;
 function sync(){button.disabled=busy||reading||!owner;}
 function reset(){revision++;output.textContent='Token features are not available yet.';}
 button.onclick=async()=>{
  if(busy||reading||!owner)return;
  const token=revision,actor=owner;reading=true;sync();output.textContent='Checking availability…';
  try{
   const enabled=await read('conversion_enabled',[]),checkout=await read('paid_checkout_enabled',[]),custody=await read('stake_custody',[]),position=await read('stake_position',[actor]),state=await read('conversion_state',[]),treasury=await read('pack_treasury',[]);
   if(token!==revision||actor!==account())return;
   const view=settlementView({enabled,checkout,custody,position,state,treasury});
   output.textContent=view.status==='disabled'?'Token features are not available yet.':'Token features are temporarily unavailable.';
  }catch{if(token===revision)output.textContent='Unable to check availability. Try again later.';}
  finally{reading=false;sync();}
 };
 return {setContext(next){if(next!==owner){owner=next;reset();}sync();},setBusy(value){busy=value;sync();}};
}
