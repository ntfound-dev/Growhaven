// Testnet-only owner-approved funding/refund lifecycle. No private key persistence.
import {STELLAR_TESTNET as network} from './networks.mjs';
import {ownerJournalKey,readOwnerJournal,positiveInteger,expiredWithoutInclusion} from './owner-journal.mjs';
import {prepareFeeAccountRefund,verifyPlayerFeeAccount} from './player-funded-recovery.mjs';
const fail=m=>{throw Error(m);};
const hex=b=>Array.from(b,v=>v.toString(16).padStart(2,'0')).join('');
export function createPlayerFeeLifecycle({sdk,wallet,owner,server,storage=globalThis.localStorage,locks=globalThis.navigator?.locks}={}){
 if(!sdk?.StrKey.isValidEd25519PublicKey(owner)||!storage||typeof locks?.request!=='function'||typeof wallet?.signTransaction!=='function')fail('Fee lifecycle dependencies unavailable');
 const rpc=server??new sdk.rpc.Server(network.rpcUrl),key=ownerJournalKey(owner);
 // Keep only the public refund address once funding is confirmed. The
 // ephemeral fee key is deliberately unavailable after a reload.
 const refundKey=key+':fee-payer';
 function fundedPayer(){
  const payer=storage.getItem(refundKey);
  if(payer!=null&&(!sdk.StrKey.isValidEd25519PublicKey(payer)||payer===owner))fail('Invalid stored fee account');
  return payer??null;
 }
 const read=()=>readOwnerJournal(storage,owner)?.record;
 const pending=()=>{const row=read();return ['player-fee','player-recovery'].includes(row?.kind)?row:null;};
 const lock=fn=>locks.request(key,{mode:'exclusive',ifAvailable:true},l=>{if(!l)fail('Another wallet request in progress');return fn();});
 async function identity(){
  const [a,n,r]=await Promise.all([wallet.getAddress(),wallet.getNetworkDetails(),rpc.getNetwork()]);
  if(a?.error||n?.error||a?.address!==owner||n?.networkPassphrase!==network.networkPassphrase||r?.passphrase!==network.networkPassphrase)fail('Wallet owner or network changed');
 }
 async function submit(method,payer,build,{confirm,maxFeeStroops,depositStroops}={}){
  await identity();
  if(read())fail('Resolve previous transaction first');
  if(!sdk.StrKey.isValidEd25519PublicKey(payer)||payer===owner||typeof confirm!=='function'||typeof maxFeeStroops!=='bigint'||maxFeeStroops<=0n)fail('Explicit owner approval and fee limit required');
  const ledger=positiveInteger((await rpc.getLatestLedger()).sequence);
  if(!ledger)fail('Missing ledger');
  const source=await rpc.getAccount(owner),tx=build(source);
  const fee=BigInt(tx.fee),hash=hex(tx.hash()),maxTime=positiveInteger(tx.timeBounds?.maxTime);
  if(!maxTime||fee<=0n||fee>maxFeeStroops)fail('Owner fee exceeds approved limit');
  if(await confirm(Object.freeze({method,owner,payer,network:'testnet',feeStroops:fee,depositStroops}))!==true)fail('Owner transaction cancelled');
  await identity();
  if(read())fail('Resolve previous transaction first');
  const signed=await wallet.signTransaction(tx.toXdr(),{networkPassphrase:network.networkPassphrase,address:owner});
  if(signed?.error||signed?.signerAddress!==owner||typeof signed.signedTxXdr!=='string')fail('Wallet signature rejected');
  const envelope=sdk.TransactionBuilder.fromXdr(signed.signedTxXdr,network.networkPassphrase);
  const hasSignature=address=>envelope.signatures.some(s=>sdk.Keypair.fromPublicKey(address).verify(tx.hash(),s.signature));
  if(!(envelope instanceof sdk.Transaction)||hex(envelope.hash())!==hash||envelope.source!==owner||!hasSignature(owner)||(method==='fund'&&!hasSignature(payer)))fail('Wallet returned different or incomplete transaction');
  await identity();
  if(read())fail('Resolve previous transaction first');
  if(method==='refund')await verifyPlayerFeeAccount(sdk,rpc,payer,owner);
  const row={kind:'player-fee',method,owner,payer,world:network.contracts.world,hash,simulatedLedger:ledger,maxTime,feeStroops:fee.toString()};
  storage.setItem(key,JSON.stringify(row));
  const response=await rpc.sendTransaction(envelope);
  if(response.hash!==hash)fail('Uncertain submission; resolve receipt');
  return Object.freeze({...row,status:response.status});
 }
 return Object.freeze({
  pending,fundedPayer,
  async balance(){
   await identity();
   const payer=fundedPayer();
   if(!payer)fail('No funded fee account');
   const balance=await verifyPlayerFeeAccount(sdk,rpc,payer,owner);
   await identity();
   if(fundedPayer()!==payer)fail('Fee account changed');
   return balance;
  },
  fund:(feeAccount,options={})=>lock(async()=>{
   if(fundedPayer())fail('Refund existing fee account before funding another');
   if(feeAccount?.owner!==owner||typeof feeAccount?.prepareFunding!=='function')fail('Invalid fee account');
   return submit('fund',feeAccount.address,source=>feeAccount.prepareFunding(source,options),options);
  }),
  refund:(payer,options={})=>lock(async()=>{
   await identity();
   await verifyPlayerFeeAccount(sdk,rpc,payer,owner);
   return submit('refund',payer,source=>prepareFeeAccountRefund({sdk,source,owner,payer}),options);
  }),
  receipt:()=>lock(async()=>{
   await identity();
   const row=pending();if(!row)fail('No pending fee transaction');
   const r=await rpc.getTransaction(row.hash);
   if(r.txHash!==row.hash||!['SUCCESS','FAILED','NOT_FOUND'].includes(r.status))fail('Unexpected receipt');
   if(r.status==='NOT_FOUND'&&!expiredWithoutInclusion(row,r))return {...row,status:'pending'};
   if(r.status==='SUCCESS'&&row.kind==='player-fee'&&row.method==='fund')await verifyPlayerFeeAccount(sdk,rpc,row.payer,owner);
   await identity();
   if(r.status==='SUCCESS'&&row.kind==='player-fee'){
    if(row.method==='fund')storage.setItem(refundKey,row.payer);
    if(row.method==='refund'&&fundedPayer()===row.payer)storage.removeItem(refundKey);
   }
   storage.removeItem(key);
   return Object.freeze({...row,status:r.status==='NOT_FOUND'?'EXPIRED':r.status});
  })
 });
}
