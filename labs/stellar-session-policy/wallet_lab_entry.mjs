import * as sdk from '@stellar/stellar-sdk';
import {isConnected,requestAccess,getAddress,getNetworkDetails,signTransaction} from '@stellar/varial-sdk';
import {createSessionOwnerLifecycle} from '../../packages/wallet/stellar/session-owner-lifecycle.mjs';
import {createPlayerFeeAccount,createPlayerFundedRecovery,verifyPlayerFeeAccount} from '../../packages/wallet/stellar/player-funded-recovery.mjs';
import {createPlayerFeeLifecycle} from '../../packages/wallet/stellar/player-fee-lifecycle.mjs';
import {readOwnerJournal} from '../../packages/wallet/stellar/owner-journal.mjs';
import {mountStellarAutoSignPanel} from '../../packages/wallet/stellar/session-panel.mjs';
import {STELLAR_TESTNET as network} from '../../packages/wallet/stellar/networks.mjs';

const $=id=>document.getElementById(id),status=m=>{$('lab-status').textContent=m;};
let lifecycle,recovery,panel,timer,feeLifecycle,feeAccount,feeReady=false,feeRpc,feeStorageKey,busy=false,token='',unknownReceipt=false,expectedOwner=null,identityBusy=false,identityOK=false,lastCheck=0;
const dialog=$('village-session-dialog');
const feeSection=document.createElement('section');
feeSection.hidden=true;
feeSection.innerHTML='<h2>Player-funded session</h2><p>Testnet only. All deposited XLM is at risk if the fee key leaks. Save the public fee account address for recovery. No sponsor is used.</p><label>Deposit (test XLM, 2–10)<input id="lab-deposit" type="number" min="2" max="10" step="1" value="5"></label><button id="lab-fund">Fund new fee account</button><button id="lab-fee-receipt">Check funding / refund receipt</button><label>Fee account address<input id="lab-payer" readonly></label><button id="lab-refund">Refund to owner wallet</button>';
$('lab-recovery').before(feeSection);
const feeOptions={maxFeeStroops:10000n,confirm:async d=>window.confirm(d.method+' '+d.payer+'? '+(d.depositStroops?'Deposit '+(Number(d.depositStroops)/1e7)+' test XLM. ':'')+'Fee: '+(Number(d.feeStroops)/1e7)+' test XLM.')};
function ownerPending(){return expectedOwner?readOwnerJournal(localStorage,expectedOwner)?.record:null;}
function stopFee(){feeReady=false;recovery?.stop();feeAccount?.stop();feeAccount=null;}

async function request(method,body){
 if(!['prepare','submit','receipt'].includes(method)||!token)throw Error('Lab not connected');
 const response=await fetch('/'+method,{method:'POST',credentials:'omit',redirect:'error',cache:'no-store',
  headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify(body)});
 if(!response.ok)throw Error('Request not confirmed; check receipt');
 return response.json();
}
function render(){
 const pending=ownerPending(),grant=lifecycle?.status(),active=feeReady&&identityOK&&grant?.phase==='active'&&Number(grant.expires)*1000>Date.now()&&!lifecycle.pending();
 for(const button of document.querySelectorAll('[data-recovery]'))button.disabled=busy||!active||!!pending;
 $('lab-receipt').disabled=busy||pending?.kind!=='player-recovery';
 $('lab-fund').disabled=busy||!identityOK||!!pending||!!$('lab-payer').value||grant?.phase==='active';
 $('lab-fee-receipt').disabled=busy||pending?.kind!=='player-fee';
 $('lab-refund').disabled=busy||!identityOK||!!pending||!$('lab-payer').value||grant?.phase==='active';
 panel?.tick();
}
async function verifyIdentity(){
 if(!expectedOwner)return false;
 try{
  const [a,n]=await Promise.all([getAddress(),getNetworkDetails()]);
  if(a?.error||n?.error||a?.address!==expectedOwner||n?.networkPassphrase!==network.networkPassphrase)throw Error('Wallet changed');
  identityOK=true;return true;
 }catch{identityOK=false;stopFee();panel?.invalidate('Wallet or network changed. Reconnect the original Testnet wallet and verify the grant.');return false;}
}
async function pollIdentity(){
 if(identityBusy||busy||!lifecycle||Date.now()-lastCheck<10000)return;
 identityBusy=true;lastCheck=Date.now();try{await verifyIdentity();}finally{identityBusy=false;render();}
}
async function run(fn){
 if(busy)return;busy=true;render();
 try{await fn();}catch{status('Could not verify the request. Check the session or receipt before continuing.');}
 finally{busy=false;render();}
}
$('lab-connect').onclick=()=>run(async()=>{
 if(lifecycle)return;
 const configResponse=await fetch('/config',{cache:'no-store',redirect:'error'});
 if(!configResponse.ok)throw Error('Lab configuration unavailable');
 const config=await configResponse.json();
 const access=$('lab-token').value;
 if(!/^[A-Za-z0-9_-]{43,128}$/.test(access))throw Error('Invalid token');
 if((await isConnected()).isConnected!==true)throw Error('Install Varial');
 const owner=(await requestAccess()).address;
 if(owner!==config.owner||(await getNetworkDetails()).networkPassphrase!==network.networkPassphrase)throw Error('Wrong owner or network');
 const wallet={getAddress,getNetworkDetails,signTransaction};
 lifecycle=createSessionOwnerLifecycle({sdk,wallet,owner,account:config.account,policy:config.policy,verifier:config.verifier});
 expectedOwner=owner;identityOK=true;lastCheck=Date.now();token=access;$('lab-token').value='';$('lab-token').disabled=true;$('lab-connect').disabled=true;
 feeRpc=new sdk.rpc.Server(network.rpcUrl);
 feeLifecycle=createPlayerFeeLifecycle({sdk,wallet,owner,server:feeRpc});
 feeStorageKey='growhaven:stellar:lab:payer:'+owner;
 $('lab-payer').value=localStorage.getItem(feeStorageKey)||ownerPending()?.payer||'';
 feeSection.hidden=false;
 $('lab-fund').onclick=()=>run(async()=>{
  if(!await verifyIdentity()||$('lab-payer').value||ownerPending())return;
  const deposit=Number($('lab-deposit').value);
  if(!Number.isInteger(deposit)||deposit<2||deposit>10)throw Error('Invalid deposit');
  feeAccount=createPlayerFeeAccount({sdk,owner});
  $('lab-payer').value=feeAccount.address;
  localStorage.setItem(feeStorageKey,feeAccount.address);
  try{const r=await feeLifecycle.fund(feeAccount,{...feeOptions,depositStroops:BigInt(deposit)*10000000n});status('Funding submitted: '+r.hash);}
  catch(e){if(!ownerPending()){stopFee();localStorage.removeItem(feeStorageKey);$('lab-payer').value='';}throw e;}
 });
 $('lab-fee-receipt').onclick=()=>run(async()=>{
  const r=await feeLifecycle.receipt();
  if(r.status==='SUCCESS'&&r.method==='fund'&&feeAccount?.address===r.payer){
   recovery=createPlayerFundedRecovery({sdk,lifecycle,feeAccount,owner,account:config.account,wallet,server:feeRpc,storage:localStorage,locks:navigator.locks,maxFeeStroops:1000000n,totalFeeStroops:5000000n});
   feeReady=true;
  }
  if((r.method==='refund'&&r.status==='SUCCESS')||(r.method==='fund'&&['FAILED','EXPIRED'].includes(r.status))){stopFee();localStorage.removeItem(feeStorageKey);$('lab-payer').value='';}
  status('Fee receipt: '+r.status);await panel.refresh();
 });
 $('lab-refund').onclick=()=>run(async()=>{
  if(ownerPending()||lifecycle.status().phase==='active')return;
  stopFee();
  await verifyPlayerFeeAccount(sdk,feeRpc,$('lab-payer').value,owner);
  const r=await feeLifecycle.refund($('lab-payer').value,feeOptions);status('Refund submitted: '+r.hash);
 });
 panel=mountStellarAutoSignPanel(dialog,{lifecycle,consent:$('village-session-consent'),start:$('v012-session-enable'),end:$('v012-session-end'),
  check:$('lab-check-grant'),message:$('village-session-message'),maxOperations:2,maxFeeStroops:100000000n,playerFeeReady:()=>feeReady&&!ownerPending(),
  confirm:async d=>window.confirm((d.method==='grant'?'Enable recovery auto-sign':'Revoke session')+'? Maximum fee: '+(Number(d.feeStroops)/1e7).toFixed(7)+' test XLM.')});
 $('lab-open').disabled=false;$('lab-recovery').hidden=false;
 timer=setInterval(()=>{render();void pollIdentity();},1000);status('Connected to enrolled Testnet account.');await panel.refresh();
});
$('lab-open').onclick=()=>run(async()=>{if(!dialog.open)dialog.showModal();if(await verifyIdentity())await panel.refresh();});
dialog.querySelector('[data-close]').onclick=()=>dialog.close();
for(const b of document.querySelectorAll('[data-recovery]'))b.onclick=()=>run(async()=>{
 if(!await verifyIdentity())return;
 const verified=await lifecycle.inspect();
 if(!feeReady||!recovery||verified.phase!=='active'||verified.expires*1000<=Date.now()||lifecycle.pending()||ownerPending())throw Error('Verified session unavailable');
 const result=await recovery.recover(b.dataset.recovery);status('Submitted: '+result.hash+'. Check receipt.');
});
$('lab-receipt').onclick=()=>run(async()=>{if(!await verifyIdentity())return;const r=await recovery.receipt();
 status('Recovery receipt: '+r.status+(r.hash?' · '+r.hash:''));await panel.refresh();});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){lastCheck=0;identityOK=false;render();void pollIdentity();}});
window.addEventListener('pagehide',()=>{clearInterval(timer);stopFee();panel?.dispose();token='';identityOK=false;expectedOwner=null;});
$('lab-connect').disabled=false;status('Connect the allowlisted Testnet wallet.');
