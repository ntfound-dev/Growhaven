import {createSessionOwnerLifecycle} from './session-owner-lifecycle.mjs';
import {createPlayerFeeLifecycle} from './player-fee-lifecycle.mjs';
import {createPlayerFeeAccount,createPlayerFundedRecovery,spendablePlayerFeeBalance} from './player-funded-recovery.mjs';

// Only an existing C player can grant permission over that player's state.
// A connected G wallet is the owner, never an alias for the World actor.
export function createPlayerSession({activePlayer,account,owner,sdk,storage=globalThis.localStorage,
 locks=globalThis.navigator?.locks,...options}={}){
 const wallet=options.wallet;
 const deps={...options,account,owner,sdk,storage,locks,wallet:{
  getAddress:async()=>{const result=await wallet.getAddress();check();return result;},
  getNetworkDetails:()=>wallet.getNetworkDetails(),
  signTransaction:(...args)=>{check();return wallet.signTransaction(...args);}
 }};
 const grants=createSessionOwnerLifecycle(deps),fees=createPlayerFeeLifecycle(deps);
 let payer=null,recovery=null,revision=0;
 function stop(){
  revision++;
  grants.stop();
  recovery?.stop();
  payer?.stop();
  recovery=payer=null;
 }
 function check(token=revision){
  if(token!==revision||typeof activePlayer!=='function'||activePlayer()!==account||!sdk.StrKey.isValidContract(account)){
   stop();throw Error('Verified Smart Account player required');
  }
 }
 check();
 const ready=()=>!!recovery&&activePlayer()===account&&fees.fundedPayer()===payer.address&&!fees.pending()&&recovery.remaining()>0n;
 async function inactive(token){
  check(token);
  if((await grants.inspect()).rule!==null)throw Error('End the previous grant first');
  check(token);
 }
 const lifecycle=Object.freeze({
  pending:grants.pending,status:grants.status,stop,
  async inspect(){check();return grants.inspect();},
  async start(minutes,count,approval){
   const token=revision;
   check(token);
   if(!ready()||spendablePlayerFeeBalance(await fees.balance())===0n)throw Error('Fund a fee account first');
   check(token);
   return grants.start(minutes,count,approval);
  },
  async receipt(){check();return grants.receipt();},
  end(approval){stop();return grants.end(approval);}
 });
 return Object.freeze({
  lifecycle,playerFeeReady:ready,stop,
  fundedPayer:fees.fundedPayer,balance:fees.balance,pendingFee:fees.pending,
  async fund({depositStroops,maxFeeStroops,totalFeeStroops,confirm}){
   const token=revision;
   await inactive(token);
   if(payer||fees.pending()||fees.fundedPayer())throw Error('Resolve previous funding first');
   if(typeof totalFeeStroops!=='bigint'||totalFeeStroops>spendablePlayerFeeBalance(depositStroops))
    throw Error('Funding must cover the fee limit and reserve');
   const next=createPlayerFeeAccount({sdk,owner});
   const transport=createPlayerFundedRecovery({...deps,lifecycle:grants,feeAccount:next,maxFeeStroops,totalFeeStroops});
   payer=next;
   try{
    const result=await fees.fund(next,{depositStroops,maxFeeStroops,confirm:async info=>{
     check(token);
     const approved=await confirm({...info,maxFeeStroops,totalFeeStroops,account});
     check(token);
     return approved;
    }});
    check(token);
    recovery=transport;
    return result;
   }catch(error){stop();throw error;}
  },
  async feeReceipt(){
   const row=await fees.receipt();
   if(row.method==='fund'&&row.status!=='pending'&&row.status!=='SUCCESS')stop();
   return row;
  },
  async recover(action){
   check();
   if(!ready())throw Error('Player fee account unavailable');
   return recovery.recover(action);
  },
  async refund(approval){
   stop();
   await inactive(revision);
   return fees.refund(fees.fundedPayer(),approval);
  }
 });
}
