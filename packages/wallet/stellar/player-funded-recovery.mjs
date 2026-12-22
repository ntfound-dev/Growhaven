// Isolated Testnet candidate. Player prefunds a dedicated, recoverable G-account.
// The classic fee key is NOT the primary wallet key or the contract session key.
import {STELLAR_TESTNET as network} from './networks.mjs';
import {recoveryArgs} from './session-signer.mjs';
import {ownerJournalKey,readOwnerJournal,positiveInteger,expiredWithoutInclusion} from './owner-journal.mjs';
const fail=m=>{throw Error(m);};
const hex=b=>Array.from(b,v=>v.toString(16).padStart(2,'0')).join('');
const same=(a,b)=>a?.toXdr('base64')===b?.toXdr('base64');
const cap=n=>typeof n==='bigint'&&n>0n&&n<=100000000n;
const xlm=n=>(n/10000000n).toString()+'.'+(n%10000000n).toString().padStart(7,'0');
const sequence=n=>BigInt(n.sequenceNumber());
const canonicalAction=a=>['Rest','Sleep','Drink'].includes(a);
// Testnet candidate: two account reserve units plus one recovery signer.
// This is a configured floor, not a live network reserve quote.
export const PLAYER_FEE_RESERVE_STROOPS=15000000n;
export function spendablePlayerFeeBalance(balance){
 if(typeof balance!=='bigint'||balance<0n)fail('Invalid fee account balance');
 return balance>PLAYER_FEE_RESERVE_STROOPS?balance-PLAYER_FEE_RESERVE_STROOPS:0n;
}

// The owner signs this funding envelope explicitly. The new fee account's
// master key is memory-only; the owner's G key is its independent recovery
// signer. No SetOptions operation targets the primary wallet.
export function createPlayerFeeAccount({sdk,owner}={}){
 if(!sdk?.StrKey.isValidEd25519PublicKey(owner))fail('Invalid fee account owner');
 let key=sdk.Keypair.random();
 const address=key.publicKey();
 function live(){if(!key)fail('Fee key stopped');return key;}
 return Object.freeze({
  address,owner,
  prepareFunding(source,{depositStroops}={}){
   if(source.accountId()!==owner||!cap(depositStroops)||depositStroops<=PLAYER_FEE_RESERVE_STROOPS)fail('Invalid player funding');
   const tx=new sdk.TransactionBuilder(source,{fee:'100',networkPassphrase:network.networkPassphrase})
    .addOperation(sdk.Operation.createAccount({destination:address,startingBalance:xlm(depositStroops)}))
    .addOperation(sdk.Operation.setOptions({source:address,masterWeight:1,lowThreshold:1,medThreshold:1,highThreshold:1,signer:{ed25519PublicKey:owner,weight:1}}))
    .setTimeout(90).build();
   tx.sign(live());return tx;
  },
  signRecoveryEnvelope(tx,account,action,entry,maxFee){
   const k=live(),op=tx.operations[0];
   if(!(tx instanceof sdk.Transaction)||tx.source!==address||tx.networkPassphrase!==network.networkPassphrase||
      tx.operations.length!==1||op.type!=='invokeHostFunction'||op.source||tx.signatures.length||
      !cap(maxFee)||BigInt(tx.fee)<=0n||BigInt(tx.fee)>maxFee||
      !canonicalAction(action)||op.auth.length!==1||!same(op.auth[0],entry)||
      entry.credentials.type!=='sorobanCredentialsAddressV2'||entry.credentials.value.signature.type==='scvVoid'||
      !same(entry.credentials.value.address,sdk.Address.fromString(account).toScAddress())||
      entry.rootInvocation.subInvocations.length||entry.rootInvocation.function.type!=='sorobanAuthorizedFunctionTypeContractFn')
    fail('Fee envelope outside approved recovery scope');
   const expected=new sdk.xdr.InvokeContractArgs({contractAddress:sdk.Address.fromString(network.contracts.world).toScAddress(),
    functionName:'execute',args:recoveryArgs(sdk,account,action)});
   if(op.func.type!=='hostFunctionTypeInvokeContract'||!same(op.func.value,expected)||!same(entry.rootInvocation.function.value,expected))
    fail('Fee envelope invocation mismatch');
   tx.sign(k);return tx;
  },
  stop(){key=null;}
 });
}

// Owner signs and pays this classic transaction; the owner is also the
// recovery signer of the dedicated fee account. No automatic withdrawal.
export function prepareFeeAccountRefund({sdk,source,owner,payer}={}){
 if(!sdk?.StrKey.isValidEd25519PublicKey(owner)||!sdk.StrKey.isValidEd25519PublicKey(payer)||owner===payer||source.accountId()!==owner)
  fail('Invalid refund identities');
 return new sdk.TransactionBuilder(source,{fee:'100',networkPassphrase:network.networkPassphrase})
  .addOperation(sdk.Operation.accountMerge({source:payer,destination:owner})).setTimeout(90).build();
}

export async function verifyPlayerFeeAccount(sdk,rpc,payer,owner){
 const key=sdk.xdr.LedgerKey.account(new sdk.xdr.LedgerKeyAccount({accountId:sdk.Keypair.fromPublicKey(payer).xdrPublicKey()}));
 const snapshot=await rpc.getLedgerEntries(key);
 const rows=snapshot?.entries??[];
 if(rows.length!==1||!same(rows[0].key,key)||rows[0].val?.type!=='account')fail('Fee account missing');
 const a=rows[0].val.value;
 // SDK 17 decodes structs as properties and opaque XDR values as wrappers.
 const thresholds=Array.from(a.thresholds.value);
 const signers=a.signers;
 if(!same(a.accountId,key.value.accountId)||a.numSubEntries!==1||thresholds.length!==4||thresholds.some(x=>x!==1)||
    signers.length!==1||signers[0].weight!==1||signers[0].key.type!=='signerKeyTypeEd25519'||
    hex(signers[0].key.value.value)!==hex(sdk.StrKey.decodeEd25519PublicKey(owner)))
  fail('Fee account is not isolated and owner-recoverable');
 return BigInt(a.balance.toString());
}

// Direct RPC submission, no sponsor or relayer. Explicit limits apply to this
// in-memory client; the actual prefunded balance is the separate custody cap.
export function createPlayerFundedRecovery({sdk,lifecycle,feeAccount,owner,account,wallet,server,storage,locks,maxFeeStroops,totalFeeStroops}={}){
 if(!sdk?.StrKey.isValidContract(account)||feeAccount?.owner!==owner||feeAccount.address===owner||
    !sdk.StrKey.isValidEd25519PublicKey(feeAccount.address)||!cap(maxFeeStroops)||!cap(totalFeeStroops)||
    maxFeeStroops>totalFeeStroops||!storage||typeof locks?.request!=='function'||typeof lifecycle?.withRecoveryLock!=='function')
  fail('Invalid player-funded recovery dependencies');
 const payer=feeAccount.address,rpc=server??new sdk.rpc.Server(network.rpcUrl),key=ownerJournalKey(owner);
 let remaining=totalFeeStroops,stopped=false;
 const read=()=>readOwnerJournal(storage,owner,account)?.record;
 const pending=()=>{const row=read();return row?.kind==='player-recovery'&&row.account===account?row:null;};
 const lock=fn=>locks.request(key,{mode:'exclusive',ifAvailable:true},l=>{if(!l)fail('Another wallet request in progress');return fn();});
 async function identity(){
  const [a,n,r]=await Promise.all([wallet.getAddress(),wallet.getNetworkDetails(),rpc.getNetwork()]);
  if(a?.error||n?.error||a?.address!==owner||n?.networkPassphrase!==network.networkPassphrase||r?.passphrase!==network.networkPassphrase)
   fail('Wallet owner or network changed');
 }
 function checkActive(){if(stopped||lifecycle.status().phase!=='active'||read())fail('Resolve previous transaction or inactive session');}
 function simulation(sim){if(!sdk.rpc.Api.isSimulationSuccess(sim)||sdk.rpc.Api.isSimulationRestore(sim)||!sim.result||!positiveInteger(sim.latestLedger))fail('Recovery simulation rejected');return sim;}
 return Object.freeze({
  payer,pending,remaining:()=>remaining,
  stop(){stopped=true;feeAccount.stop();},
  recover:action=>lifecycle.withRecoveryLock(async signRecovery=>{
   if(!canonicalAction(action))fail('Unsupported recovery');
   await identity();checkActive();
   const balance=await verifyPlayerFeeAccount(sdk,rpc,payer,owner);
   const source=await rpc.getAccount(payer),seq=sequence(source);
   const build=auth=>new sdk.TransactionBuilder(new sdk.Account(payer,seq.toString()),{fee:'100',networkPassphrase:network.networkPassphrase})
    .addOperation(sdk.Operation.invokeHostFunction({func:sdk.xdr.HostFunction.hostFunctionTypeInvokeContract(new sdk.xdr.InvokeContractArgs({
     contractAddress:sdk.Address.fromString(network.contracts.world).toScAddress(),functionName:'execute',args:recoveryArgs(sdk,account,action)})),auth}))
    .setTimeout(60).build();
   const recording=simulation(await rpc.simulateTransaction(build([]),undefined,'record'));
   if(recording.result.auth?.length!==1)fail('Unexpected recovery authorization');
   // lifecycle owns the same owner lock; use the explicitly locked capability,
   // not a nested Web Lock acquisition.
   const entry=await signRecovery(recording.result.auth[0],action);
   checkActive();
   const tx=build([entry]),enforced=simulation(await rpc.simulateTransaction(tx,undefined,'enforce'));
   const prepared=sdk.rpc.assembleTransaction(tx,enforced).build(),fee=BigInt(prepared.fee);
   if(fee<=0n||fee>maxFeeStroops||fee>remaining||fee>spendablePlayerFeeBalance(balance))fail('Player fee budget exceeded');
   await identity();checkActive();
   if(sequence(await rpc.getAccount(payer))!==seq)fail('Fee source sequence changed');
   const currentBalance=await verifyPlayerFeeAccount(sdk,rpc,payer,owner);
   if(fee>spendablePlayerFeeBalance(currentBalance))fail('Fee account reserve would be consumed');
   checkActive();
   const final=feeAccount.signRecoveryEnvelope(prepared,account,action,entry,maxFeeStroops);
   const row={kind:'player-recovery',owner,account,payer,world:network.contracts.world,action,
    hash:hex(final.hash()),simulatedLedger:positiveInteger(enforced.latestLedger),maxTime:positiveInteger(final.timeBounds?.maxTime),feeStroops:fee.toString()};
   if(!row.maxTime)fail('Missing recovery expiry');
   // Reserve conservatively and persist the hash before sending; no automatic retry.
   storage.setItem(key,JSON.stringify(row));remaining-=fee;
   const response=await rpc.sendTransaction(final);
   if(response.hash!==row.hash)fail('Uncertain recovery submission');
   return {...row,status:response.status};
  }),
  receipt:()=>lock(async()=>{
   await identity();const row=pending();if(!row)fail('No pending player recovery');
   const r=await rpc.getTransaction(row.hash);
   if(r.txHash!==row.hash||!['SUCCESS','FAILED','NOT_FOUND'].includes(r.status))fail('Unexpected recovery receipt');
   if(r.status==='NOT_FOUND'&&!expiredWithoutInclusion(row,r))return {...row,status:'pending'};
   await identity();storage.removeItem(key);
   return {...row,status:r.status==='NOT_FOUND'?'EXPIRED':r.status};
  })
 });
}
