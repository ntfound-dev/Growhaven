import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {createSessionOwnerLifecycle} from '../../../packages/wallet/stellar/session-owner-lifecycle.mjs';
const sdk=createRequire(resolve(process.env.STELLAR_SDK_DIR,'package.json'))('@stellar/stellar-sdk');
const owner=sdk.Keypair.random().publicKey(),c=n=>sdk.StrKey.encodeContract(new Uint8Array(32).fill(n));
const account=c(1),policy=c(2),verifier=c(3),m=new Map();
const storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
const wallet={signTransaction:async()=>{throw Error('must not sign');},getAddress:async()=>({address:owner}),
getNetworkDetails:async()=>({networkPassphrase:'wrong'})};
const locks={request:async(k,o,fn)=>fn({name:k})};
const server={getNetwork:async()=>({passphrase:'wrong'})};
assert.throws(()=>createSessionOwnerLifecycle({sdk,wallet,owner,account,policy,verifier,server,storage,locks:null}),/dependencies/);
const lifecycle=createSessionOwnerLifecycle({sdk,wallet,owner,account,policy,verifier,server,storage,locks});
await assert.rejects(lifecycle.start(10,1),/limits/);
await assert.rejects(lifecycle.start(20,61),/limits/);
await assert.rejects(lifecycle.start(20,2),/Wallet/);
await assert.rejects(lifecycle.end(),/Wallet/);
await assert.rejects(lifecycle.receipt(),/No pending/);
assert.equal(lifecycle.status().phase,'stopped');
assert.equal(m.size,0);
console.log('Stellar owner lifecycle boundary checks passed');

 
// Real SDK signing against a mutable, isolated RPC/ledger fixture. No network.
const {STELLAR_TESTNET:network}=await import('../../../packages/wallet/stellar/networks.mjs');
const {SESSION_CODE_HASHES}=await import('../../../packages/wallet/stellar/session-grant-reader.mjs');
const x=sdk.xdr,v=x.ScVal,now=Math.floor(Date.now()/1000);
const signer=sdk.Keypair.random(),g=signer.publicKey();
const address=a=>sdk.Address.fromString(a).toScVal(),tag=n=>v.scvVec([v.scvSymbol(n)]);
const kv=(key,val)=>new x.ScMapEntry({key,val});
const map=o=>v.scvMap(Object.entries(o).sort(([a],[b])=>a.localeCompare(b)).map(([k,val])=>kv(v.scvSymbol(k),val)));
const same=(a,b)=>a.toXdr('base64')===b.toXdr('base64');
const aKey=new sdk.Contract(account).getFootprint(),pKey=new sdk.Contract(policy).getFootprint(),vKey=new sdk.Contract(verifier).getFootprint();
const grantKey=x.LedgerKey.contractData(new x.LedgerKeyContractData({contract:sdk.Address.fromString(policy).toScAddress(),
 key:v.scvVec([v.scvSymbol('Grant'),address(account),v.scvU32(1)]),durability:x.ContractDataDurability.persistent}));
const instance=(kind,storage=[])=>v.scvContractInstance(new x.ScContractInstance({
 executable:x.ContractExecutable.contractExecutableWasm(new x.Hash(Uint8Array.from(SESSION_CODE_HASHES[kind].match(/../g),s=>parseInt(s,16)))),storage
}));
function fixture(){
 const memory=new Map(),storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k),get length(){return memory.size;},key:i=>[...memory.keys()][i]??null};
 const state={active:false,publicKey:null,minutes:20,remaining:2,mode:'ok',sends:0,prompts:0,receipt:'NOT_FOUND',submitted:null};
 const wallet={requestAccess:async()=>({address:g}),getAddress:async()=>({address:g}),getNetworkDetails:async()=>({networkPassphrase:network.networkPassphrase}),
  signTransaction:async encoded=>{state.prompts++;const tx=sdk.TransactionBuilder.fromXdr(encoded,network.networkPassphrase);
   if(state.mode!=='unsigned')tx.sign(signer);
   return {signedTxXdr:tx.toXdr(),signerAddress:g};}};
 const server={
  getNetwork:async()=>({passphrase:network.networkPassphrase}),
  getLatestLedger:async()=>({sequence:100,closeTime:String(now)}),
  getAccount:async()=>new sdk.Account(g,'0'),
  getLedgerEntries:async(...keys)=>{
   const config=map({owner:address(g),policy:address(policy),verifier:address(verifier)});
   const values=[[aKey,instance('account',[...(state.active?[kv(tag('Active'),v.scvU32(1))]:[]),kv(tag('Config'),config)])],
    [pKey,instance('policy')],[vKey,instance('verifier')]];
   if(state.active)values.push([grantKey,map({expires:sdk.nativeToScVal(BigInt(now+state.minutes*60),{type:'u64'}),remaining:v.scvU32(state.remaining),
    signer:v.scvVec([v.scvSymbol('External'),address(verifier),v.scvBytes(state.publicKey)])})]);
   return {latestLedger:100,entries:values.filter(([k])=>keys.some(w=>same(k,w))).map(([key,val])=>({
    key,liveUntilLedgerSeq:200,val:x.LedgerEntryData.contractData(new x.ContractDataEntry({ext:x.ExtensionPoint.v0(),contract:key.value.contract,key:key.value.key,durability:key.value.durability,val}))
   }))};
  },
  simulateTransaction:async tx=>({_parsed:true,latestLedger:100,events:[],transactionData:new sdk.SorobanDataBuilder().setResourceFee(100),minResourceFee:'100',
   result:{auth:[new x.SorobanAuthorizationEntry({credentials:x.SorobanCredentials.sorobanCredentialsSourceAccount(),
    rootInvocation:new x.SorobanAuthorizedInvocation({function:x.SorobanAuthorizedFunction.sorobanAuthorizedFunctionTypeContractFn(tx.operations[0].func.value),subInvocations:[]})})],retval:v.scvU32(1)}}),
  sendTransaction:async tx=>{
   assert.ok(memory.has(ownerJournalKey(g)),'journal must exist before broadcast');
   assert.equal(tx.source,g);assert.ok(tx.signatures.some(s=>signer.verify(tx.hash(),s.signature)));
   const call=tx.operations[0].func.value;
   assert.ok(same(call.contractAddress,sdk.Address.fromString(account).toScAddress()));
   state.submitted=call;state.sends++;state.receipt='NOT_FOUND';
   if(state.mode==='lost')throw Error('lost response');
   return {hash:Buffer.from(tx.hash()).toString('hex'),status:'PENDING'};
  },
  getTransaction:async hash=>({txHash:hash,status:state.receipt})
 };
 const deps={sdk,wallet,owner:g,account,policy,verifier,server,storage,locks};
 const life=createSessionOwnerLifecycle(deps);
 function confirm(){
  const args=state.submitted.args;
  if(args.length===3){state.publicKey=sdk.scValToNative(args[0]);state.minutes=sdk.scValToNative(args[1]);state.remaining=sdk.scValToNative(args[2]);state.active=true;}
  else{assert.equal(args.length,0);state.active=false;}
  state.receipt='SUCCESS';
 }
 return {life,state,memory,confirm,deps};
}
const approve={confirm:async()=>true,maxFeeStroops:10000n};
{
 const {life,state,memory,confirm}=fixture();
 const submitted=await life.start(30,3,{...approve,confirm:async d=>{assert.equal(d.minutes,30);assert.equal(d.maxOperations,3);assert.equal(d.method,'grant');return true;}});
 assert.equal(submitted.status,'PENDING');assert.equal(life.status().phase,'awaiting-grant');
 assert.equal((await life.receipt()).status,'pending');assert.equal(state.sends,1);
 confirm();assert.equal((await life.receipt()).status,'ACTIVE');assert.equal(life.status().phase,'active');assert.equal(memory.size,0);
 assert.equal((await life.end(approve)).status,'PENDING');assert.equal(life.status().phase,'stopped');
 confirm();assert.equal((await life.receipt()).status,'REVOKED');assert.equal(state.sends,2);assert.equal(memory.size,0);
}
for(const [options,mode,pattern] of [[{...approve,confirm:async()=>false},'ok',/cancelled/],[{...approve,maxFeeStroops:1n},'ok',/fee/],[approve,'unsigned',/unsigned/]]){
 const {life,state,memory}=fixture();state.mode=mode;
 await assert.rejects(life.start(20,2,options),pattern);assert.equal(state.sends,0);assert.equal(memory.size,0);assert.equal(life.status().phase,'stopped');
}
{
 const {life,state,confirm,deps}=fixture();state.mode='lost';
 await assert.rejects(life.start(20,2,approve),/lost response/);assert.ok(life.pending());
 const reopened=createSessionOwnerLifecycle(deps);await assert.rejects(reopened.start(20,2,approve),/previous|existing/);
 confirm();assert.equal((await reopened.receipt()).status,'REQUIRES_REVOKE');assert.equal(state.sends,1);
 state.mode='ok';await reopened.end(approve);confirm();assert.equal((await reopened.receipt()).status,'REVOKED');
}
{
 const {life,state}=fixture();
 await assert.rejects(life.start(20,2,{...approve,confirm:async()=>{life.stop();return true;}}),/stopped/);
 assert.equal(state.prompts,0);assert.equal(state.sends,0);
}
console.log('Stellar signed owner lifecycle fixture passed');

const {createStellarTransport}=await import('../../../packages/wallet/stellar/transport.mjs');
{
 const {life,state,deps,memory}=fixture();
 const manual=createStellarTransport(deps);await manual.connect();
 await life.start(20,2,approve);
 assert.equal(manual.pending().kind,'session');assert.equal(memory.size,1);
 await assert.rejects(manual.submit('start_profession',['Farmer'],approve),/previous/);
 await assert.rejects(manual.receipt(),/session panel/);
 const second=createSessionOwnerLifecycle({...deps,account:c(4)});
 await assert.rejects(second.start(20,2,approve),/previous|existing/);
 await assert.rejects(second.end(approve),/previous/);
 const row=life.pending();
 assert.ok(row.maxTime>0);assert.equal(row.simulatedLedger,100);
 deps.server.getTransaction=async hash=>({txHash:hash,status:'NOT_FOUND',oldestLedger:101,latestLedger:200,latestLedgerCloseTime:row.maxTime+1});
 assert.equal((await life.receipt()).status,'pending');
 assert.ok(manual.pending());
 deps.server.getTransaction=async hash=>({txHash:hash,status:'NOT_FOUND',oldestLedger:100,latestLedger:200,latestLedgerCloseTime:row.maxTime+1});
 assert.equal((await life.receipt()).status,'EXPIRED');
 assert.equal(manual.pending(),null);assert.equal(life.status().phase,'stopped');assert.equal(state.sends,1);
}
{
 const {deps,memory,life}=fixture();
 const key=ownerJournalKey(deps.owner);
 memory.set(key+':session:'+account,JSON.stringify({method:'grant',hash:'a'.repeat(64),owner:deps.owner,account,rule:null}));
 const manual=createStellarTransport(deps);await manual.connect();
 assert.equal(manual.pending().kind,'session');
 await assert.rejects(manual.submit('start_profession',['Farmer'],approve),/previous/);
 assert.equal((await life.receipt()).status,'pending');
 deps.server.getTransaction=async hash=>({txHash:hash,status:'FAILED'});
 assert.equal((await life.receipt()).status,'FAILED');
 assert.equal(memory.size,0);
 memory.set(key,JSON.stringify({hash:'b'.repeat(64),account:deps.owner,world:network.contracts.world,operation:'start_profession'}));
 await assert.rejects(life.start(20,2,approve),/previous|existing/);
 assert.equal(memory.size,1);
}
console.log('Unified owner journal and bounded expiry checks passed');

{
 const {life,confirm,deps}=fixture();await life.start(20,2,approve);confirm();await life.receipt();
 deps.wallet.getAddress=async()=>({address:sdk.Keypair.random().publicKey()});
 await assert.rejects(life.inspect());assert.equal(life.status().phase,'stopped');
}
console.log('Wallet identity failure stops the local session signer');

import {ownerJournalKey} from '../../../packages/wallet/stellar/owner-journal.mjs';
import {createPlayerSession} from '../../../packages/wallet/stellar/player-session.mjs';
for(const minutes of [20,30,60]){
 const {deps,state,confirm}=fixture();
 assert.throws(()=>createPlayerSession({...deps,activePlayer:()=>g}),/Smart Account/);
 const init=()=>createPlayerSession({...deps,activePlayer:()=>account});
 const player=init(),rpc=deps.server;
 const ledger=rpc.getLedgerEntries,send=rpc.sendTransaction;
 let payer;
 const simulate=rpc.simulateTransaction;
 rpc.getAccount=async id=>new sdk.Account(id,'0');
 rpc.simulateTransaction=async(tx,opts,mode)=>{
  const sim=await simulate(tx);
  if(tx.source===payer){
   const entry=sim.result.auth[0];
   sim.result.auth=mode==='enforce'?tx.operations[0].auth:[new x.SorobanAuthorizationEntry({
    credentials:x.SorobanCredentials.sorobanCredentialsAddressV2(new x.SorobanAddressCredentials({
     address:sdk.Address.fromString(account).toScAddress(),nonce:x.Int64('42'),signatureExpirationLedger:0,signature:v.scvVoid()
    })),rootInvocation:entry.rootInvocation})];
  }
  return sim;
 };
 rpc.sendTransaction=async tx=>{
  if(tx.source===payer){
   assert.equal(tx.operations[0].auth[0].credentials.value.signature.type,'scvMap');
   assert.ok(sdk.Keypair.fromPublicKey(payer).verify(tx.hash(),tx.signatures[0].signature));
   state.receipt='SUCCESS';
   return {hash:Buffer.from(tx.hash()).toString('hex'),status:'PENDING'};
  }
  if(tx.operations[0].type==='invokeHostFunction')return send(tx);
  if(tx.operations[0].type==='createAccount')payer=tx.operations[0].destination;
  else{
   assert.equal(tx.operations[0].type,'accountMerge');
   assert.equal(tx.operations[0].destination,g);
   assert.equal(tx.operations[0].source,payer);
  }
  state.receipt='SUCCESS';
  return {hash:Buffer.from(tx.hash()).toString('hex'),status:'PENDING'};
 };
 rpc.getLedgerEntries=async(...keys)=>{
  if(keys[0].type!=='account')return ledger(...keys);
  const entry=new x.AccountEntry({accountId:sdk.Keypair.fromPublicKey(payer).xdrPublicKey(),
   balance:50000000n,seqNum:1n,numSubEntries:1,inflationDest:null,flags:0,homeDomain:'',
   thresholds:Uint8Array.from([1,1,1,1]),signers:[new x.Signer({
    key:x.SignerKey.signerKeyTypeEd25519(signer.rawPublicKey()),weight:1})],ext:x.AccountEntryExt.v0()});
  return {entries:[{key:keys[0],val:x.LedgerEntryData.account(entry)}]};
 };
 await assert.rejects(player.lifecycle.start(minutes,2,approve),/Fund/);
 await player.fund({...approve,depositStroops:50000000n,totalFeeStroops:20000000n});
 assert.equal(player.playerFeeReady(),false);
 await player.feeReceipt();
 assert.equal(player.playerFeeReady(),true);
 await player.lifecycle.start(minutes,2,approve);
 confirm();
 assert.equal((await player.lifecycle.receipt()).status,'ACTIVE');
 assert.equal(state.minutes,minutes);
 const prompts=state.prompts;
 await player.recover(({20:'Rest',30:'Sleep',60:'Drink'})[minutes]);
 assert.equal((await player.feeReceipt()).status,'SUCCESS');
 assert.equal(state.prompts,prompts);
 await assert.rejects(player.recover('Buy'),/Unsupported recovery/);
 player.stop();
 const resumed=init();
 assert.equal(resumed.playerFeeReady(),false);
 assert.equal((await resumed.lifecycle.inspect()).phase,'requires-revoke');
 await assert.rejects(resumed.refund(approve),/grant first/);
 await resumed.lifecycle.end(approve);
 confirm();
 assert.equal((await resumed.lifecycle.receipt()).status,'REVOKED');
 await resumed.refund(approve);
 await resumed.feeReceipt();
 assert.equal(resumed.fundedPayer(),null);
}
console.log('PASS integrated player funding, 20/30/60 grants, reload, revoke and refund (simulated RPC)');
