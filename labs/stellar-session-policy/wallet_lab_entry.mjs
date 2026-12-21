import * as sdk from '@stellar/stellar-sdk';
import {isConnected,requestAccess,getAddress,getNetworkDetails,signTransaction} from '@stellar/varial-sdk';
import {createSessionOwnerLifecycle} from '../../packages/wallet/stellar/session-owner-lifecycle.mjs';
import {createSponsoredRecovery} from '../../packages/wallet/stellar/sponsored-recovery.mjs';
import {mountStellarAutoSignPanel} from '../../packages/wallet/stellar/session-panel.mjs';
import {STELLAR_TESTNET as network} from '../../packages/wallet/stellar/networks.mjs';

const $=id=>document.getElementById(id),status=m=>{$('lab-status').textContent=m;};
let lifecycle,recovery,panel,timer,busy=false,token='',unknownReceipt=false,expectedOwner=null,identityBusy=false,identityOK=false,lastCheck=0;
const dialog=$('village-session-dialog');
async function request(method,body){
 if(!['prepare','submit','receipt'].includes(method)||!token)throw Error('Lab not connected');
 const response=await fetch('/'+method,{method:'POST',credentials:'omit',redirect:'error',cache:'no-store',
  headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify(body)});
 if(!response.ok)throw Error('Request not confirmed; check receipt');
 return response.json();
}
function render(){
 const pending=recovery?.pending(),grant=lifecycle?.status(),active=identityOK&&grant?.phase==='active'&&Number(grant.expires)*1000>Date.now()&&!lifecycle.pending();
 for(const button of document.querySelectorAll('[data-recovery]'))button.disabled=busy||!active||!!pending;
 $('lab-receipt').disabled=busy||!pending;
 panel?.tick();
}
async function verifyIdentity(){
 if(!expectedOwner)return false;
 try{
  const [a,n]=await Promise.all([getAddress(),getNetworkDetails()]);
  if(a?.error||n?.error||a?.address!==expectedOwner||n?.networkPassphrase!==network.networkPassphrase)throw Error('Wallet changed');
  identityOK=true;return true;
 }catch{identityOK=false;panel?.invalidate('Wallet or network changed. Reconnect the original Testnet wallet and verify the grant.');return false;}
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
 recovery=createSponsoredRecovery({sdk,lifecycle,account:config.account,request,storage:localStorage,locks:navigator.locks});
 panel=mountStellarAutoSignPanel(dialog,{lifecycle,consent:$('village-session-consent'),start:$('v012-session-enable'),end:$('v012-session-end'),
  check:$('lab-check-grant'),message:$('village-session-message'),maxOperations:2,maxFeeStroops:100000000n,sponsorReady:true,
  confirm:async d=>window.confirm((d.method==='grant'?'Enable recovery auto-sign':'Revoke session')+'? Maximum fee: '+(Number(d.feeStroops)/1e7).toFixed(7)+' test XLM.')});
 $('lab-open').disabled=false;$('lab-recovery').hidden=false;
 timer=setInterval(()=>{render();void pollIdentity();},1000);status('Connected to enrolled Testnet account.');await panel.refresh();
});
$('lab-open').onclick=()=>run(async()=>{if(!dialog.open)dialog.showModal();if(await verifyIdentity())await panel.refresh();});
dialog.querySelector('[data-close]').onclick=()=>dialog.close();
for(const b of document.querySelectorAll('[data-recovery]'))b.onclick=()=>run(async()=>{
 if(!await verifyIdentity())return;
 const verified=await lifecycle.inspect();
 if(verified.phase!=='active'||verified.expires*1000<=Date.now()||lifecycle.pending()||recovery.pending())throw Error('Verified session unavailable');
 const result=await recovery.recover(b.dataset.recovery);status('Submitted: '+result.hash+'. Check receipt.');
});
$('lab-receipt').onclick=()=>run(async()=>{if(!await verifyIdentity())return;const cancelUnsubmitted=unknownReceipt&&!recovery.pending()?.hash&&window.confirm('Cancel this request only if the sponsor never reserved it? A recorded transaction will remain pending.');
 const r=await recovery.receipt({cancelUnsubmitted:!!cancelUnsubmitted});
 unknownReceipt=r.status==='UNKNOWN';
 status('Recovery receipt: '+r.status+(r.hash?' · '+r.hash:'')+(unknownReceipt?' · Check again to reconcile an unreserved request.':''));await panel.refresh();});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){lastCheck=0;identityOK=false;render();void pollIdentity();}});
window.addEventListener('pagehide',()=>{clearInterval(timer);panel?.dispose();token='';identityOK=false;expectedOwner=null;});
$('lab-connect').disabled=false;status('Connect the allowlisted Testnet wallet.');
