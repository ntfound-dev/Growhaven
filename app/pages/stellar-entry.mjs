import {mountCharacterStage,renderOnboardingPhase,renderProfessionDetail} from '../ui/onboarding-presentation.mjs';
import {mountStellarWardrobe} from '../ui/stellar-wardrobe.mjs';
import {projectStellarWardrobe} from '../chain/stellar-wardrobe-view.mjs';
import {mountStellarTrade} from '../ui/stellar-trade.mjs';
import {mountStellarHandbook} from '../ui/stellar-handbook.mjs';
import {installHudVisibility} from '../ui/hud-visibility.mjs';
import {mountStellarFacilities} from '../chain/stellar-facilities.mjs';
import {repairOffer,ingredientView} from '../chain/stellar-equipment-view.mjs';
import {marketCreation,tradeKind,reviewTrade,npcOffer,cafeOffer} from '../chain/stellar-market-preflight.mjs';
import {mountStellarSettlement} from '../ui/stellar-settlement.mjs';
import {quickProductionActions} from '../chain/stellar-production-view.mjs';
// This entry is intentionally independent of Gno realm/session/cache.
// Every gameplay view is projected from a fresh Stellar Player read.
const shared=document.body.dataset.stellarShared==='true';
const sharedIds={'stellar-create':'create','stellar-connect':'connect','stellar-status':'status','stellar-starter':'profession','stellar-confirm-profession':'choose-role','stellar-referral':'referral-code'};
const $=id=>document.getElementById(shared?sharedIds[id]??id:id);
const characterStage=mountCharacterStage({root:$('character-stage'),form:$('stellar-create')});
let selectedProfession=null,needsFunding=false,autoEnteredAccount=null;
const drawer=$('stellar-game-menu');
function showPlayerMenu(view='travel',fixtureOnly=false){
 if(!shared||!drawer)return;
 drawer.hidden=false;
 for(const pane of drawer.querySelectorAll('[data-game-pane]'))pane.hidden=pane.dataset.gamePane!==view;
 for(const button of drawer.querySelectorAll('[data-game-menu]'))button.setAttribute('aria-pressed',String(button.dataset.gameMenu===view));
 const tabs=$('stellar-facilities').querySelector('.facility-tabs');if(tabs)tabs.hidden=view==='facilities'&&fixtureOnly;
 $('stellar-estate').dataset.menuOpen='true';
 drawer.querySelector('.game-dialog-content').scrollTop=0;
}
function hidePlayerMenu(){if(!shared||!drawer)return;drawer.hidden=true;$('stellar-estate').dataset.menuOpen='false';}
if(shared){
 for(const button of drawer.querySelectorAll('[data-game-menu]'))button.onclick=()=>showPlayerMenu(button.dataset.gameMenu);
 $('stellar-close-menu').onclick=hidePlayerMenu;
 $('stellar-recovery-menu').onclick=()=>showPlayerMenu();
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!drawer.hidden&&!document.querySelector('dialog[open]'))hidePlayerMenu();});
}
let receiptTimer=null,receiptHash=null,receiptChecks=0,confirmedReceipt=null;
const stopReceiptCheck=()=>{clearTimeout(receiptTimer);receiptTimer=null;};
// Poll only the existing receipt; never sign, submit or replay a transaction.
// Pause in the background and leave manual recovery available after bounded checks.
function scheduleReceiptCheck(){
 stopReceiptCheck();
 const pending=api?.pending()??confirmedReceipt?.result;
 if(!pending){receiptHash=null;receiptChecks=0;return;}
 if(receiptHash!==pending.hash){receiptHash=pending.hash;receiptChecks=0;}
 if(busy||document.hidden||receiptChecks>=12||['session','player-recovery','player-fee'].includes(pending.kind))return;
 receiptTimer=setTimeout(()=>{
  receiptTimer=null;
  if(busy||document.hidden||(api?.pending()??confirmedReceipt?.result)?.hash!==receiptHash)return;
  receiptChecks++;void run(receipt);
 },3000);
}
document.addEventListener('visibilitychange',scheduleReceiptCheck);
window.addEventListener('pagehide',stopReceiptCheck);
window.addEventListener('pageshow',scheduleReceiptCheck);
const roles=['Farmer','Rancher','Chef','Craftsman'];
let api=null,player=null,loaded=false,busy=false,available=false,estate=null,estateRole=null,estateArea='estate',submittedMotion=null,cosmetics=null,confirmedAccount=null,estateAccount=null;
const settlement=mountStellarSettlement($('stellar-settlement'),{account:()=>api?.account(),read:readFacility});
const facilities=mountStellarFacilities($('stellar-facilities'),{account:()=>api.account(),read:readFacility,submit:(label,op,args)=>run(()=>submit(label,op,args))});
const trade=mountStellarTrade($('stellar-trade'),{account:()=>api.account(),read:readFacility,discover:discoverTrades,page:marketPage,submit:(label,op,args)=>run(()=>submit(label,op,args))});
const handbook=mountStellarHandbook($('stellar-guide').querySelector('[data-guide-content]'),{open:id=>{if(facilities.open(id)){if(shared)showPlayerMenu('facilities',true);else $('stellar-facilities').scrollIntoView({block:'start'});}}});
const wardrobe=mountStellarWardrobe($('stellar-wardrobe').querySelector('[data-wardrobe-content]'),{submit:(label,op,args)=>run(()=>submit(label,op,args))});
function expandEstate(value){$('stellar-estate').classList.toggle('estate-expanded',value);$('stellar-expand-estate').setAttribute('aria-pressed',String(value));$('stellar-expand-estate').setAttribute('aria-label',value?'Reduce view':'Expand view');$('stellar-expand-estate').querySelector('span').textContent=value?'Reduce':'View';}
$('stellar-expand-estate').onclick=()=>expandEstate(!$('stellar-estate').classList.contains('estate-expanded'));
// Same disclosure controller as Gno; independent Stellar view preferences.
installHudVisibility(document,$('stellar-left-toggle'),{key:'growhaven:stellar:hud:left',targets:[$('stellar-location-readout'),$('stellar-hud-left-actions')],label:'location and menu',defaultOpen:true});
installHudVisibility(document,$('stellar-right-toggle'),{key:'growhaven:stellar:hud:right',targets:[$('estate-resource-hud'),$('stellar-hud-tools')],label:'resources and game tools',defaultOpen:true,onChange:open=>{if(!open)$('stellar-estate').querySelector('.estate-navigation').open=false;}});
$('estate-resource-hud').setAttribute('role','button');
$('estate-resource-hud').tabIndex=0;
$('estate-resource-hud').setAttribute('aria-label','Open shared bag');
$('estate-resource-hud').onclick=()=>showPlayerMenu('supplies');
$('estate-resource-hud').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();showPlayerMenu('supplies');}};
$('stellar-hud-menu').onclick=()=>{if(shared){if(drawer.hidden)showPlayerMenu();else hidePlayerMenu();}else{expandEstate(false);$('stellar-player-name').scrollIntoView({block:'start'});}};
function closeEstate(){estate?.dispose();estate=null;estateRole=null;estateAccount=null;estateArea='estate';expandEstate(false);$('stellar-estate').hidden=true;}
$('stellar-exit-estate').onclick=()=>{hidePlayerMenu();closeEstate();render();};
async function enterArea(area){
 const role=validRole(player);if(!role||!loaded||api.pending())return;
 if(estate&&estateArea===area){hidePlayerMenu();return;}
 hidePlayerMenu();closeEstate();
 try{
  const {mountStellarEstate}=await import('../world/stellar-estate.mjs');
  $('stellar-estate').hidden=false;
  estate=mountStellarEstate($('stellar-estate'),{role,player,cosmetics,area,verifyChat:async presence=>{if(busy||!loaded||api.pending())throw Error('Resolve wallet request first');const account=api.account();busy=true;try{await presence.verifyChat(account,challenge=>api.signChat(challenge));}finally{busy=false;render();}},onLost:()=>{closeEstate();render();status('3D graphics were interrupted. Your confirmed progress is safe.');},gender:player.gender?.[0]==='Female'?'female':'male',onFacility:(id,fixture)=>{
   if(id==='return-estate'||id==='visit-village'){void run(()=>enterArea(id==='return-estate'?'estate':'village'));return;}
   if(facilities.open(id,fixture)){if(shared){if(estateArea==='village'&&id==='orders'){showPlayerMenu('trade');$('stellar-trade').open=true;}else showPlayerMenu('facilities',true);}else{expandEstate(false);$('stellar-facilities').scrollIntoView({block:'start'});}}
  }});estateRole=role;estateAccount=api.account();estateArea=area;render();
 }catch(error){console.warn('Stellar scene initialization failed',error);closeEstate();render();status('Your world could not open. Try again from the game menu.');}
}
$('stellar-enter-estate').onclick=()=>void run(()=>enterArea('estate'));
if(shared)$('stellar-retry-world').onclick=()=>void run(()=>enterArea('estate'));
$('stellar-enter-village').onclick=()=>void run(()=>enterArea('village'));
window.addEventListener('pagehide',closeEstate);
const status=text=>{const el=$('stellar-status');el.textContent=text;el.hidden=false;};
const validRole=p=>p?.role?.[0]==='Selected'&&roles.includes(p.role[1]?.[0])?p.role[1][0]:null;
function render(){
  const account=api?.account(),pending=api?.pending()??confirmedReceipt?.result;
  if(loaded&&confirmedAccount!==account){loaded=false;player=null;cosmetics=null;trade.clear();wardrobe.setView(null,0);}
  const role=validRole(player);
  $('stellar-connect-panel').hidden=!!account;
  $('stellar-account').hidden=!account;
  $('stellar-address').textContent=account?'Wallet: '+account.slice(0,6)+'…'+account.slice(-4):'';
  $('stellar-address').title=account??'';
  $('stellar-pending').hidden=!pending;
  $('stellar-funding').hidden=!account||!needsFunding||!!pending;
  if(pending){
    $('stellar-tx').href='https://stellar.expert/explorer/testnet/tx/'+pending.hash;
    $('stellar-pending-title').textContent=confirmedReceipt?'Opening your adventure':pending.operation==='create_character'||pending.operation==='create_character_ref'?'Creating your character':pending.operation==='start_profession'?'Preparing your workplace':'Saving your progress';
    $('stellar-pending-note').textContent=receiptChecks>=12?'This is taking longer than usual. Check again.':'Please wait. Your progress will appear automatically.';
  }
  $('stellar-create').hidden=!account||!loaded||player!==null||!!pending;
  $('stellar-starter').hidden=!account||!loaded||!player||player.role?.[0]!=='Unselected'||player.starter?.[0]!=='Unclaimed'||!!pending;
  $('stellar-work').hidden=!account||!loaded||!role||player?.starter?.[0]!=='Claimed'||!!pending;
  const creating=!$('stellar-create').hidden;
  if(!shared)document.body.classList.toggle('account-active',creating);
  if(shared){
    $('wallet-mode').hidden=!!account;
    document.querySelector('.account-heading').hidden=!creating;
    $('wallet-safety').hidden=!!account;
    $('stellar-wallet-settings').hidden=!account||!!pending&&receiptChecks<12;
    const ready=!$('stellar-work').hidden,settings=$('stellar-wallet-settings'),walletPane=drawer.querySelector('[data-game-pane=wallet]');
    if(ready&&settings.parentElement!==walletPane)walletPane.append(settings);
    if(!ready&&settings.parentElement===walletPane)$('account-setup').append(settings);
    document.body.dataset.stellarPlaying=String(ready);
    $('stellar-world-recovery').hidden=!!estate||busy;
    drawer.querySelector('[data-game-menu=production]').hidden=estateArea==='village';
    const message=$('stellar-status').textContent;
    const choosing=!$('stellar-starter').hidden;
    document.body.dataset.transactionPending=String(!!pending);
    // Each onboarding stage has a single heading and instruction.
    $('stellar-status').hidden=(ready&&['Your workplace is ready.','Success! Your progress has been saved.','Opening your adventure…'].includes(message))||
      (creating&&message==='Create a character to begin.')||
      (choosing&&['Choose your permanent profession.','Success! Your progress has been saved.','Your character is ready.'].includes(message))||
      (!!pending&&['Still waiting for confirmation. Please do not repeat the action.','Check your pending transaction.','Checking your action…','Opening your adventure…'].includes(message));
  }
  characterStage.sync(creating);
  renderOnboardingPhase(!account?'wallet':pending||!loaded?'loading':creating?'character':!$('stellar-starter').hidden?'profession':'adventure');
  if(estate&&(!account||estateAccount!==account||(!loaded&&!pending&&!busy)||(role&&estateRole!==role)))closeEstate();
  if(!$('stellar-work').hidden){
    facilities.setRole(role,estateArea);
    $('stellar-production').hidden=estateArea==='village';$('stellar-guide').hidden=estateArea==='village';
    $('stellar-exit-estate').textContent=estateArea==='village'?'Leave Public Village':'Leave your home';
    facilities.setPlayer(player);
    handbook.setRole(role);trade.setPlayer(player);
    estate?.setPlayer(player);estate?.setCosmetics(cosmetics);wardrobe.setView(cosmetics,player.character_nft);
    $('stellar-needs').textContent=['energy','satiety','hydration','happiness'].filter(k=>Number.isFinite(player[k])).map(k=>({energy:'Energy',satiety:'Food',hydration:'Water',happiness:'Mood'})[k]+': '+player[k]).join(' · ');
    $('stellar-player-name').textContent=player.username;
    $('stellar-role').textContent=role;
    $('stellar-coin').textContent=player.coin+' Coin';
    $('stellar-property').textContent='Your home';
    const stock=$('stellar-inventory');stock.replaceChildren();
    for(const [item,qty] of Object.entries(player.inventory??{})){
      const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=({seed:'Wheat seed',cornSeed:'Corn seed',tomatoSeed:'Tomato seed'})[item]??item.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,ch=>ch.toUpperCase());dd.textContent=String(qty);stock.append(dt,dd);
    }
    $('stellar-work-title').textContent=({Farmer:'Starter farm',Rancher:'Hen house',Chef:'Kitchen',Craftsman:'Workshop'})[role];
    const job=role==='Farmer'?player.crop?.[1]:role==='Rancher'?player.animals?.['0']:player.jobs?.['0'];
    $('stellar-work-state').textContent=job?.ready!=null?'Ready after '+new Date(Number(job.ready)*1000).toLocaleString():'Choose an activity to begin.';
    const panel=$('stellar-actions');panel.replaceChildren();
    for(const [label,operation,args] of quickProductionActions(role,player)){
      const button=document.createElement('button');button.type='button';button.textContent=label;button.onclick=()=>void run(()=>submit(label,operation,args));panel.append(button);
    }
  }
  for(const control of document.querySelectorAll('.stellar-paper button,.stellar-paper input,.stellar-paper select'))if(!control.closest('.character-preview-actions'))control.disabled=busy||!available;
  if(busy||!available)for(const control of document.querySelectorAll('.character-preview-actions button'))control.disabled=true;
  $('stellar-connect').disabled=busy||!available;
  if(shared)for(const tab of document.querySelectorAll('[data-wallet-mode]'))tab.disabled=busy||!available;
  $('stellar-confirm-profession').disabled=busy||!available||!selectedProfession;
  characterStage.sync(creating);
  if(busy||!available)for(const control of document.querySelectorAll('.character-preview-actions button'))control.disabled=true;
  const interaction=$('stellar-estate').querySelector('[data-interact]');interaction.disabled=busy||!available||!loaded||!!pending||!$('stellar-estate').dataset.near;
  settlement.setContext(account&&loaded&&role&&!pending?account:null);settlement.setBusy(busy||!available||!!pending);
  facilities.setBusy(busy||!available||!!pending);trade.setBusy(busy||!available||!!pending);handbook.setBusy(busy||!available||!!pending);wardrobe.setBusy(busy||!available||!!pending);
  $('stellar-receipt').disabled=busy||!available||!pending;
  scheduleReceiptCheck();
}
function errorMessage(error){
  const m=String(error?.message??'');
  if(/install Varial/i.test(m))return 'Open Varial or a supported wallet browser to connect.';
  if(/Testnet|network changed/i.test(m))return 'Switch your wallet to Stellar Testnet and reconnect.';
  if(/cancelled|rejected/i.test(m))return 'Action cancelled. Nothing else will be submitted.';
  if(/fee limit/i.test(m))return 'The estimated network fee exceeds the 5 test XLM safety limit.';
  if(/simulation failed|restoration/i.test(m))return 'The action is not available yet. Check supplies, readiness or network availability.';
  if(/safe shared wallet locking/i.test(m))return 'This browser cannot safely approve actions. Try another wallet browser.';
  if(/Another tab/i.test(m))return 'Finish the Stellar wallet request in your other tab first.';
  if(/previous|pending/i.test(m))return 'Check the previous transaction before starting another.';
  return 'Could not complete the request. Check your wallet and connection, then try again.';
}
async function run(fn){
  if(busy||!available)return;busy=true;render();
  try{await fn();
    // Both returning players and new professions enter the world automatically.
    if(shared&&loaded&&validRole(player)&&player.starter?.[0]==='Claimed'&&!api.pending()&&!confirmedReceipt&&autoEnteredAccount!==api.account()){
      autoEnteredAccount=api.account();render();await enterArea(new URLSearchParams(location.search).get('entry')==='village'?'village':'estate');
    }
  }
  catch(error){status(errorMessage(error));}
  finally{busy=false;render();}
}
async function marketPage(kind,before){
  if(busy||!available||!loaded||api.pending())throw Error('Resolve current request first');
  busy=true;render();try{return await api.marketPage(kind,before);}finally{busy=false;render();}
}
async function discoverTrades(kind){
  if(busy||!available||!loaded||api.pending())throw Error('Resolve current request first');
  busy=true;render();try{return await api.discoverTrades(kind);}finally{busy=false;render();}
}
async function readFacility(op,args){
  if(busy||!available||!loaded||api.pending())throw Error('Resolve current request first');
  busy=true;render();try{return await api.read(op,args);}finally{busy=false;render();}
}
async function refresh(){
  loaded=false;player=null;cosmetics=null;
  const account=api.account();
  if(!account)throw Error('Connect wallet');
  // A null chain result is distinct from a read failure. Never offer creation after an RPC error.
  needsFunding=false;
  let p;
  try{p=await api.read('player',[account]);}
  catch(error){
    // Distinguish a missing test account from RPC errors; never enable creation on a failed read.
    let response;
    try{response=await fetch('https://horizon-testnet.stellar.org/accounts/'+encodeURIComponent(account),{cache:'no-store',signal:AbortSignal.timeout(8000)});}catch{throw error;}
    if(api.account()!==account)throw Error('Wallet account changed during refresh');
    if(response.status!==404)throw error;
    const problem=await response.json().catch(()=>null);
    if(problem?.status!==404||!String(problem.type??'').endsWith('/not_found'))throw error;
    needsFunding=true;status('Activate your wallet with free test XLM to continue.');return;
  }
  if(p!==null&&(typeof p!=='object'||typeof p.username!=='string'||!Array.isArray(p.role)||!Array.isArray(p.starter)))throw Error('Unexpected player state');
  if(validRole(p)&&p.starter?.[0]==='Claimed'){
    try{cosmetics=projectStellarWardrobe(await api.read('wardrobe',[account]));}catch{cosmetics=null;}
  }
  if(api.account()!==account)throw Error('Wallet account changed during refresh');
  player=p;confirmedAccount=account;loaded=true;
  status(api.pending()?'Check your pending transaction.':p===null?'Create a character to begin.':validRole(p)?'Your workplace is ready.':'Choose your permanent profession.');
}
function confirmAction(label,{feeStroops}){
  $('stellar-confirm-text').textContent=label;
  $('stellar-confirm-fee').textContent='Maximum network fee: '+(Number(feeStroops)/1e7).toFixed(7)+' test XLM. Your wallet will ask for approval.';
  const dialog=$('stellar-confirm');
  return new Promise(resolve=>{
    dialog.returnValue='cancel';
    dialog.addEventListener('close',()=>resolve(dialog.returnValue==='approve'),{once:true});
    dialog.showModal();
  });
}
async function receipt(){
  const account=api.account();
  const result=confirmedReceipt?.result??await api.receipt();
  if(result.status==='pending'){status('Still waiting for confirmation. Please do not repeat the action.');return;}
  // A finalized receipt can clear the transport journal before the next profile
  // read succeeds. Retain the result and retry reads only, not the write.
  if(!confirmedReceipt)confirmedReceipt={account,result};
  if(confirmedReceipt.account!==account)throw Error('Wallet account changed');
  status('Opening your adventure…');
  await refresh();
  const creating=['create_character','create_character_ref'].includes(result.operation),choosing=result.operation==='start_profession';
  if(!loaded||(result.status==='SUCCESS'&&((creating&&!player)||(choosing&&(!validRole(player)||player.starter?.[0]!=='Claimed'))))){
    loaded=false;player=null;status('Opening your adventure…');return;
  }
  confirmedReceipt=null;
  if(result.status==='SUCCESS'){
    const motionArgs=submittedMotion?.hash===result.hash&&submittedMotion.operation===result.operation?submittedMotion.args:[];
    estate?.confirmAction(result.operation,motionArgs);
    if(result.operation==='create_order'&&Number.isSafeInteger(result.result)){
      $('stellar-order-id').value=String(result.result);
      status('Request #'+result.result+' posted.');
    }else if(['create_character','create_character_ref'].includes(result.operation))status('Your character is ready.');
    else status('Success! Your progress has been saved.');
  }else if(result.status==='EXPIRED')status('The previous action expired. You can try again.');
  else status('Action unsuccessful. Your saved progress has been restored.');
  submittedMotion=null;
  if(shared&&['create_character','create_character_ref','start_profession'].includes(result.operation))window.scrollTo(0,0);
}
async function submit(label,operation,args){
  if(!loaded||confirmedAccount!==api.account()||api.pending()||confirmedReceipt)throw Error('Resolve previous pending transaction');
  status('Checking your action…');
  if(operation==='npc_buy'||operation==='npc_sell'){
    const offer=npcOffer(operation,args[0],args[1],await api.read('npc_quote',[args[0]]),player);
    if(!offer){status('NPC trade unavailable. Check stock, Coin, warehouse space and quantity.');return;}
    args=offer.args;label=offer.label;
  }
  if(['cafe_buy','cafe_dine'].includes(operation)){
    const chef=await api.read('player',[args[0]]),offer=cafeOffer(operation,args[0],args[1],chef,api.account(),player);
    if(!offer){status('Meal unavailable. Check the chef’s open menu, stock and your Coin.');return;}
    args=offer.args;label=offer.label;
  }
  if(operation==='buy_repair'){
    const offer=repairOffer(await api.read('repair_quote',args.slice(0,2)),args[0],args[1],player);
    if(!offer||!offer.affordable){status('No affordable repair offer. Check your equipment and the Craftsman’s service.');return;}
    args=offer.args;label='Repair NFT #'+args[1]+' · '+offer.price+' Coin · '+offer.uses+' → '+offer.restored+' uses';
  }
  if(['start_job','craft_equipment'].includes(operation)){
    const terms=ingredientView(await api.read(operation==='craft_equipment'?'equipment_recipe':'recipe_terms',[args[1]]),player);
    if(!terms||!terms.available){status('Recipe unavailable or ingredients missing. Check your warehouse.');return;}
    label+=' · '+args[1]+' · '+terms.items.map(x=>x.quantity+' '+x.item).join(', ');
  }
  if(['create_order','create_barter','list_nft'].includes(operation)){
    const terms=marketCreation(operation,args,player);
    if(!terms){status('Trade unavailable: check stock, Coin, capacity, quantity and duration.');return;}
    label=terms;
    if(operation==='list_nft'){
      const asset=await api.read('asset',[args[0]]),owner=await api.read('owner_of',[args[0]]),listing=await api.read('nft_listing',[args[0]]);
      if(!asset?.transferable||owner!==api.account()||Number(listing?.price??0)>0||BigInt(listing?.grow_price??0)>0n){status('Only your transferable, unlisted NFT can be listed.');return;}
      label+=' · '+asset.kind;
    }
  }
  const kind=tradeKind(operation);
  if(kind){
    const id=args[0];let record;
    if(kind==='nft'){const asset=await api.read('asset',[id]),owner=await api.read('owner_of',[id]),listing=await api.read('nft_listing',[id]);if(listing)record={...listing,id,asset,owner};}
    else record=await api.read(kind,[id]);
    const offer=reviewTrade(operation,args,record,api.account(),player,Date.now()/1000);
    if(!offer){status('Trade changed or is unavailable. Check the latest listing before trying again.');return;}
    args=offer.args;label=offer.label;
  }
  const submitted=await api.submit(operation,args,{confirm:fee=>confirmAction(label,fee),maxFeeStroops:50000000n});
  submittedMotion={hash:submitted.hash,operation,args:[...args]};
  // No optimistic game updates. Even a successful submission is not a confirmation.
  loaded=false;player=null;render();
  await receipt();
}
$('stellar-connect').onclick=()=>void run(async()=>{loaded=false;player=null;needsFunding=false;trade.clear();await api.connect();await refresh();});
$('stellar-refresh').onclick=()=>void run(confirmedReceipt||api?.pending()?receipt:refresh);
$('stellar-fund').onclick=()=>void run(async()=>{
  const account=api.account();
  if(!account||!needsFunding||api.pending()||!/^G[A-Z2-7]{55}$/.test(account))return;
  status('Requesting free test XLM…');
  try{await fetch('https://friendbot.stellar.org/?addr='+encodeURIComponent(account),{cache:'no-store',signal:AbortSignal.timeout(20000)});}
  catch{status('Funding could not be confirmed. Open the funding page or refresh your wallet.');return;}
  if(api.account()!==account)throw Error('Wallet account changed during funding');
  await refresh();
});
$('stellar-disconnect').onclick=()=>void run(async()=>{api.disconnect();autoEnteredAccount=null;hidePlayerMenu();confirmedReceipt=null;needsFunding=false;trade.clear();cosmetics=null;wardrobe.setView(null,0);submittedMotion=null;player=null;loaded=false;status('Connect your wallet to continue.');});
$('stellar-receipt').onclick=()=>void run(receipt);
$('stellar-create').onsubmit=e=>{e.preventDefault();void run(async()=>{
  const name=$('username').value;
  if(!/^[A-Za-z0-9_]{3,20}$/.test(name)){status('Use 3–20 letters, numbers or underscores.');return;}
  if(!await api.read('username_available',[name])){status('Choose another username.');return;}
  const ref=$('stellar-referral').value;
  await submit('Create '+name,ref?'create_character_ref':'create_character',[name,($('stellar-create').elements.gender.value==='female'?'Female':'Male'),...(ref?[Number(ref)]:[])]);
});};
for(const button of document.querySelectorAll('[data-role]'))button.onclick=()=>{
  selectedProfession=button.dataset.role;
  for(const option of document.querySelectorAll('[data-role]'))option.setAttribute('aria-pressed',String(option===button));
  renderProfessionDetail(selectedProfession);render();
};
$('stellar-confirm-profession').onclick=()=>{if(roles.includes(selectedProfession))void run(()=>submit('Choose '+selectedProfession+' permanently','start_profession',[selectedProfession]));};
$('stellar-order').onsubmit=e=>{e.preventDefault();void run(()=>submit('Post request and reserve Coin','create_order',[$('stellar-order-item').value,Number($('stellar-order-qty').value),Number($('stellar-order-reward').value),600n,false]));};
$('stellar-cancel-order').onsubmit=e=>{e.preventDefault();void run(async()=>{
  const id=Number($('stellar-order-id').value);
  const order=await api.read('order',[id]);
  if(!order||order.buyer!==api.account()){status('That request does not belong to your character.');return;}
  await submit('Cancel request #'+id,'cancel_order',[id]);
});};
async function start(){
  if(document.body.dataset.stellarEnabled!=='true'){status('This world is not available right now. Return to the main menu.');return;}
  try{
    const {createStellarBrowserWallet}=await import('../assets/stellar-wallet.mjs');
    api=createStellarBrowserWallet();available=true;status('Connect your wallet to continue.');
  }catch{status('Wallet unavailable. Reload or return to the main menu.');}
  render();
}
void start();
