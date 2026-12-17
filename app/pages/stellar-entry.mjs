// This entry is intentionally independent of Gno realm/session/cache.
// Every gameplay view is projected from a fresh Stellar Player read.
const $=id=>document.getElementById(id);
const roles=['Farmer','Rancher','Chef','Craftsman'];
const actions=Object.freeze({
  Farmer:[['Plant wheat','crop_action',['Plant','wheat']],['Water wheat','crop_action',['Water','wheat']],['Harvest wheat','crop_action',['Harvest','wheat']],['Refill water','refill_water',[]]],
  Rancher:[['Water hen','animal_action',[0,'Water','poultryFeed']],['Feed hen','animal_action',[0,'Feed','poultryFeed']],['Collect eggs','animal_action',[0,'Collect','poultryFeed']]],
  Chef:[['Bake bread','start_job',[0,'bread']],['Collect bread','collect_job',[0]]],
  Craftsman:[['Craft parts','start_job',[0,'parts']],['Collect parts','collect_job',[0]]]
});
let api=null,player=null,loaded=false,busy=false,available=false;
const status=text=>{$('stellar-status').textContent=text;};
const validRole=p=>p?.role?.[0]==='Selected'&&roles.includes(p.role[1]?.[0])?p.role[1][0]:null;
function render(){
  const account=api?.account(),pending=api?.pending(),role=validRole(player);
  $('stellar-connect-panel').hidden=!!account;
  $('stellar-account').hidden=!account;
  $('stellar-address').textContent=account??'';
  $('stellar-pending').hidden=!pending;
  if(pending)$('stellar-tx').href='https://stellar.expert/explorer/testnet/tx/'+pending.hash;
  $('stellar-create').hidden=!account||!loaded||player!==null||!!pending;
  $('stellar-starter').hidden=!account||!loaded||!player||player.role?.[0]!=='Unselected'||player.starter?.[0]!=='Unclaimed'||!!pending;
  $('stellar-work').hidden=!account||!loaded||!role||player?.starter?.[0]!=='Claimed'||!!pending;
  if(!$('stellar-work').hidden){
    $('stellar-player-name').textContent=player.username;
    $('stellar-role').textContent=role;
    $('stellar-coin').textContent=player.coin+' Coin';
    $('stellar-property').textContent='Property #'+player.property_nft;
    const stock=$('stellar-inventory');stock.replaceChildren();
    for(const [item,qty] of Object.entries(player.inventory??{})){
      const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=item;dd.textContent=String(qty);stock.append(dt,dd);
    }
    $('stellar-work-title').textContent=({Farmer:'Starter farm',Rancher:'Hen house',Chef:'Kitchen',Craftsman:'Workshop'})[role];
    const job=role==='Farmer'?player.crop?.[1]:role==='Rancher'?player.animals?.['0']:player.jobs?.['0'];
    $('stellar-work-state').textContent=job?.ready!=null?'Ready after '+new Date(Number(job.ready)*1000).toLocaleString()+'. The network checks readiness.':'Choose an activity to begin.';
    const panel=$('stellar-actions');panel.replaceChildren();
    for(const [label,operation,args] of actions[role]){
      const button=document.createElement('button');button.type='button';button.textContent=label;button.onclick=()=>void run(()=>submit(label,operation,args));panel.append(button);
    }
  }
  for(const control of document.querySelectorAll('.stellar-paper button,.stellar-paper input,.stellar-paper select'))control.disabled=busy||!available;
  $('stellar-connect').disabled=busy||!available;
}
function errorMessage(error){
  const m=String(error?.message??'');
  if(/install Varial/i.test(m))return 'Open Varial or a supported wallet browser to connect.';
  if(/Testnet|network changed/i.test(m))return 'Switch your wallet to Stellar Testnet and reconnect.';
  if(/cancelled|rejected/i.test(m))return 'Action cancelled. Nothing else will be submitted.';
  if(/fee limit/i.test(m))return 'The estimated network fee exceeds the 5 test XLM safety limit.';
  if(/simulation failed|restoration/i.test(m))return 'The action is not available yet. Check supplies, readiness or network availability.';
  if(/previous|pending/i.test(m))return 'Check the previous transaction before starting another.';
  return 'Could not complete the request. Check your wallet and connection, then try again.';
}
async function run(fn){
  if(busy||!available)return;busy=true;render();
  try{await fn();}
  catch(error){status(errorMessage(error));}
  finally{busy=false;render();}
}
async function refresh(){
  loaded=false;player=null;
  const account=api.account();
  if(!account)throw Error('Connect wallet');
  // A null chain result is distinct from a read failure. Never offer creation after an RPC error.
  const p=await api.read('player',[account]);
  if(p!==null&&(typeof p!=='object'||typeof p.username!=='string'||!Array.isArray(p.role)||!Array.isArray(p.starter)))throw Error('Unexpected player state');
  player=p;loaded=true;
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
  const result=await api.receipt();
  if(result.status==='pending'){status('Still waiting for the network. Check confirmation again.');return;}
  await refresh();
  if(result.status==='SUCCESS'){
    if(result.operation==='create_order'&&Number.isSafeInteger(result.result)){
      $('stellar-order-id').value=String(result.result);
      status('Request #'+result.result+' posted.');
    }else status('Action confirmed on Stellar Testnet.');
  }else status('The network rejected this transaction. Your confirmed state has been refreshed.');
}
async function submit(label,operation,args){
  if(!loaded||api.pending())throw Error('Resolve previous pending transaction');
  status('Checking the action with Stellar…');
  await api.submit(operation,args,{confirm:fee=>confirmAction(label,fee),maxFeeStroops:50000000n});
  // No optimistic game updates. Even a successful submission is not a confirmation.
  loaded=false;player=null;render();
  await receipt();
}
$('stellar-connect').onclick=()=>void run(async()=>{loaded=false;player=null;await api.connect();await refresh();});
$('stellar-refresh').onclick=()=>void run(refresh);
$('stellar-disconnect').onclick=()=>void run(async()=>{api.disconnect();player=null;loaded=false;status('Connect Stellar wallet to continue.');});
$('stellar-receipt').onclick=()=>void run(receipt);
$('stellar-create').onsubmit=e=>{e.preventDefault();void run(async()=>{
  const name=$('stellar-name').value.trim();
  if(!await api.read('username_available',[name])){status('Choose another username.');return;}
  await submit('Create '+name,'create_character',[name,$('stellar-gender').value]);
});};
for(const button of document.querySelectorAll('[data-role]'))button.onclick=()=>void run(()=>submit('Choose '+button.dataset.role+' permanently','start_profession',[button.dataset.role]));
$('stellar-order').onsubmit=e=>{e.preventDefault();void run(()=>submit('Post request and reserve Coin','create_order',[$('stellar-order-item').value,Number($('stellar-order-qty').value),Number($('stellar-order-reward').value),600n,false]));};
$('stellar-cancel-order').onsubmit=e=>{e.preventDefault();void run(async()=>{
  const id=Number($('stellar-order-id').value);
  const order=await api.read('order',[id]);
  if(!order||order.buyer!==api.account()){status('That request does not belong to your character.');return;}
  await submit('Cancel request #'+id,'cancel_order',[id]);
});};
async function start(){
  if(document.body.dataset.stellarEnabled!=='true'){status('Stellar is not enabled in this build. Return to Onyx.');return;}
  try{
    const {createStellarBrowserWallet}=await import('../assets/stellar-wallet.mjs');
    api=createStellarBrowserWallet();available=true;status('Connect Stellar wallet to continue.');
  }catch{status('Unable to load Stellar wallet. Return to Onyx or reload.');}
  render();
}
void start();
