import {stellarHome} from "../chain/stellar-gameplay.mjs";
import {villageProfile,stellarVillage,rememberStellarAccount,resumeStellarAccount} from "../chain/stellar-village.mjs";
import {mountCharacterStage,renderOnboardingPhase,renderProfessionDetail} from '../ui/onboarding-presentation.mjs';
// This entry is intentionally independent of Gno realm/session/cache.
// Every gameplay view is projected from a fresh Stellar Player read.
const sharedIds={'stellar-create':'create','stellar-connect':'connect','stellar-status':'status','stellar-starter':'profession','stellar-confirm-profession':'choose-role','stellar-referral':'referral-code'};
const $=id=>document.getElementById(sharedIds[id]??id);
const characterStage=mountCharacterStage({root:$('character-stage'),form:$('stellar-create')});
let selectedProfession=null,needsFunding=false,autoEnteredAccount=null;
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
let api=null,player=null,loaded=false,busy=false,available=false,confirmedAccount=null;
const status=text=>{const el=$('stellar-status');el.textContent=text;el.hidden=false;};
const validRole=p=>p?.role?.[0]==='Selected'&&roles.includes(p.role[1]?.[0])?p.role[1][0]:null;
function render(){
  const account=api?.account(),pending=api?.pending()??confirmedReceipt?.result;
  if(loaded&&confirmedAccount!==account){loaded=false;player=null;}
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
  const ready=account&&loaded&&role&&player.starter?.[0]==='Claimed'&&!pending;
  const creating=!$('stellar-create').hidden;
  {
    $('wallet-mode').hidden=!!account;
    document.querySelector('.account-heading').hidden=!creating;
    $('wallet-safety').hidden=!!account;
    $('stellar-wallet-settings').hidden=!account||!!pending&&receiptChecks<12;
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
  for(const control of document.querySelectorAll('.stellar-paper button,.stellar-paper input,.stellar-paper select'))if(!control.closest('.character-preview-actions'))control.disabled=busy||!available;
  if(busy||!available)for(const control of document.querySelectorAll('.character-preview-actions button'))control.disabled=true;
  $('stellar-connect').disabled=busy||!available;
  for(const tab of document.querySelectorAll('[data-wallet-mode]'))tab.disabled=busy||!available;
  $('stellar-confirm-profession').disabled=busy||!available||!selectedProfession;
  characterStage.sync(creating);
  if(busy||!available)for(const control of document.querySelectorAll('.character-preview-actions button'))control.disabled=true;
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
    if(new URLSearchParams(location.search).get("entry")!=="manage"&&loaded&&validRole(player)&&player.starter?.[0]==='Claimed'&&!api.pending()&&!confirmedReceipt&&autoEnteredAccount!==api.account()){
      const route=stellarHome(villageProfile(api.account(),player));
      if(route){
       autoEnteredAccount=api.account();
       location.replace(new URLSearchParams(location.search).get('entry')==='village'?stellarVillage:route);
      }
    }
  }
  catch(error){status(errorMessage(error));}
  finally{busy=false;render();}
}
async function refresh(){
  loaded=false;player=null;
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
    status('Success! Your progress has been saved.');
  }else if(result.status==='EXPIRED')status('The previous action expired. You can try again.');
  else status('Action unsuccessful. Your saved progress has been restored.');
  if(['create_character','create_character_ref','start_profession'].includes(result.operation))window.scrollTo(0,0);
}
async function submit(label,operation,args){
  if(!loaded||confirmedAccount!==api.account()||api.pending()||confirmedReceipt)throw Error('Resolve previous pending transaction');
  if(operation==="start_profession"&&(player?.role?.[0]!=="Unselected"||player.starter?.[0]!=="Unclaimed"))throw Error("Profession already chosen");
  if(operation.startsWith("create_character")&&player!==null)throw Error("Character already created");
  status('Checking your action…');
  await api.submit(operation,args,{confirm:fee=>confirmAction(label,fee),maxFeeStroops:50000000n});
  // No optimistic game updates. Even a successful submission is not a confirmation.
  loaded=false;player=null;render();
  await receipt();
}
$('stellar-connect').onclick=()=>void run(async()=>{loaded=false;player=null;needsFunding=false;rememberStellarAccount(await api.connect());await refresh();});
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
$('stellar-disconnect').onclick=()=>void run(async()=>{api.disconnect();rememberStellarAccount(null);autoEnteredAccount=null;confirmedReceipt=null;needsFunding=false;player=null;loaded=false;status('Connect your wallet to continue.');});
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
async function start(){
  if(document.body.dataset.stellarEnabled!=='true'){status('This world is not available right now. Return to the main menu.');return;}
  try{
    const {createStellarBrowserWallet}=await import('../assets/stellar-wallet.mjs');
    api=createStellarBrowserWallet();available=true;status('Connect your wallet to continue.');
  }catch{status('Wallet unavailable. Reload or return to the main menu.');}
  render();
  if(available&&new URLSearchParams(location.search).get("entry")!=="retry"){
    try{await resumeStellarAccount(api);}catch{return;}
    await run(refresh);
  }
}
void start();
