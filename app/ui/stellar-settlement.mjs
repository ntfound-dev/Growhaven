import {settlementView} from '../chain/stellar-settlement-view.mjs';
export function mountStellarSettlement(root,{read,account}){
 const output=root.querySelector('[data-settlement-status]'),button=root.querySelector('button');
 let revision=0,owner=null,busy=false,reading=false;
 function sync(){button.disabled=busy||reading||!owner;}
 function reset(){revision++;output.textContent='Read the current Testnet settlement configuration. No token transactions are enabled.';}
 button.onclick=async()=>{
  if(busy||reading||!owner)return;
  const token=revision,actor=owner;reading=true;sync();output.textContent='Checking contract configuration…';
  try{
   const enabled=await read('conversion_enabled',[]),checkout=await read('paid_checkout_enabled',[]),custody=await read('stake_custody',[]),position=await read('stake_position',[actor]),state=await read('conversion_state',[]),treasury=await read('pack_treasury',[]);
   if(token!==revision||actor!==account())return;
   const view=settlementView({enabled,checkout,custody,position,state,treasury});
   output.textContent=view.status==='disabled'?'Verified disabled configuration: no bound token custody, stake position, paid checkout or funded conversion reserve.':'Settlement configuration is unexpected or could not be verified. Token operations remain locked.';
  }catch{if(token===revision)output.textContent='Could not verify settlement. Token operations remain locked.';}
  finally{reading=false;sync();}
 };
 return {setContext(next){if(next!==owner){owner=next;reset();}sync();},setBusy(value){busy=value;sync();}};
}
