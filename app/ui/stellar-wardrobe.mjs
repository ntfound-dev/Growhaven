import {mountWardrobeV015} from '../player/wardrobe-v015-ui.mjs';
// Same wardrobe renderer as Gno, with confirmed Stellar portfolio and callbacks.
// No Gno metadata reader: Stellar has only class artwork, not on-chain image URIs.
export function mountStellarWardrobe(root,{submit}){
 const notice=document.createElement('p'),body=document.createElement('div');
 root.replaceChildren(notice,body);
 const panel=mountWardrobeV015(body,{
  onEquip:id=>submit('Equip cosmetic #'+id,'equip_cosmetic',[id]),
  onUnequip:slot=>submit('Unequip cosmetic','unequip_cosmetic',[slot]),
  onRestore:()=>submit('Restore default outfit','reset_wardrobe',[])
 });
 let portfolio=null,character=0,busy=false,signature='';
 function render(){
  const key=JSON.stringify([portfolio,character,busy]);if(key===signature)return;signature=key;
  notice.textContent=portfolio?'Character NFT #'+character+' · Non-transferable. Cosmetic purchases and referral rewards are not active. Individual NFT artwork is not available on-chain.':'Wardrobe unavailable. Refresh your character to read confirmed cosmetics.';
  if(!portfolio){panel.destroy();body.hidden=true;return;}
  body.hidden=false;
  panel.render({portfolio,characterId:character,ready:true,busy});
 }
 return {setView(next,id){portfolio=next;character=id??0;render();},setBusy(value){busy=value;render();}};
}
