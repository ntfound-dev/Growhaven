import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {createPlayerFeeAccount,prepareFeeAccountRefund,spendablePlayerFeeBalance,PLAYER_FEE_RESERVE_STROOPS} from '../../../packages/wallet/stellar/player-funded-recovery.mjs';
import {ownerJournalKey,readOwnerJournal} from '../../../packages/wallet/stellar/owner-journal.mjs';
import {STELLAR_TESTNET as network} from '../../../packages/wallet/stellar/networks.mjs';
const sdk=createRequire(resolve(process.env.STELLAR_SDK_DIR,'package.json'))('@stellar/stellar-sdk');
const owner=sdk.Keypair.random(),address=owner.publicKey(),source=()=>new sdk.Account(address,'0');
const payer=createPlayerFeeAccount({sdk,owner:address});
assert.notEqual(payer.address,address);
assert.equal(spendablePlayerFeeBalance(0n),0n);
assert.equal(spendablePlayerFeeBalance(PLAYER_FEE_RESERVE_STROOPS-1n),0n);
assert.equal(spendablePlayerFeeBalance(PLAYER_FEE_RESERVE_STROOPS),0n);
assert.equal(spendablePlayerFeeBalance(PLAYER_FEE_RESERVE_STROOPS+1n),1n);
assert.equal(spendablePlayerFeeBalance(50000000n),35000000n);
assert.throws(()=>spendablePlayerFeeBalance(-1n),/balance/);
assert.throws(()=>payer.prepareFunding(source(),{depositStroops:PLAYER_FEE_RESERVE_STROOPS}),/funding/);
assert.throws(()=>payer.prepareFunding(source(),{depositStroops:100000001n}),/funding/);
const funding=payer.prepareFunding(source(),{depositStroops:50000000n});
assert.equal(funding.source,address);assert.equal(funding.operations.length,2);
assert.equal(funding.operations[0].destination,payer.address);
assert.equal(funding.operations[0].startingBalance,'5.0000000');
assert.equal(funding.operations[1].source,payer.address);
assert.equal(funding.operations[1].signer.ed25519PublicKey,address);
assert.equal(funding.signatures.length,1);
assert.ok(sdk.Keypair.fromPublicKey(payer.address).verify(funding.hash(),funding.signatures[0].signature));
funding.sign(owner);assert.equal(funding.signatures.length,2);
const refund=prepareFeeAccountRefund({sdk,source:source(),owner:address,payer:payer.address});
assert.equal(refund.operations[0].source,payer.address);
assert.equal(refund.operations[0].destination,address);
assert.equal(refund.source,address);
assert.throws(()=>payer.signRecoveryEnvelope(refund,'invalid','Rest',null,100n),/outside/);
payer.stop();assert.throws(()=>payer.prepareFunding(source(),{depositStroops:50000000n}),/stopped/);
const smart=sdk.StrKey.encodeContract(new Uint8Array(32).fill(9));
const row={kind:'player-recovery',owner:address,account:smart,payer:payer.address,world:network.contracts.world,action:'Rest',
 hash:'a'.repeat(64),simulatedLedger:100,maxTime:1000,feeStroops:'100'};
const storage={getItem:k=>k===ownerJournalKey(address)?JSON.stringify(row):null};
assert.equal(readOwnerJournal(storage,address,smart).record.kind,'player-recovery');
console.log('PASS isolated player funding, owner refund envelope, fee key disposal and shared receipt journal');

const {createPlayerFeeLifecycle}=await import('../../../packages/wallet/stellar/player-fee-lifecycle.mjs');
const slots=new Map(),store={getItem:k=>slots.get(k)??null,setItem:(k,v)=>slots.set(k,v),removeItem:k=>slots.delete(k)};
const locks={request:async(k,opts,fn)=>fn({})};
const fresh=createPlayerFeeAccount({sdk,owner:address});
let sends=0;
const wallet={getAddress:async()=>({address}),getNetworkDetails:async()=>({networkPassphrase:network.networkPassphrase}),signTransaction:async xdr=>{
 const tx=sdk.TransactionBuilder.fromXdr(xdr,network.networkPassphrase);tx.sign(owner);
 return {signedTxXdr:tx.toXdr(),signerAddress:address};
}};
const rpc={getNetwork:async()=>({passphrase:network.networkPassphrase}),getLatestLedger:async()=>({sequence:100}),getAccount:async()=>source(),sendTransaction:async tx=>{sends++;return {hash:Array.from(tx.hash(),b=>b.toString(16).padStart(2,'0')).join(''),status:'PENDING'};}};
const lifecycle=createPlayerFeeLifecycle({sdk,wallet,owner:address,server:rpc,storage:store,locks});
const options={depositStroops:50000000n,maxFeeStroops:1000n,confirm:async()=>true};
await assert.rejects(()=>lifecycle.fund(fresh,{...options,confirm:async()=>false}),/cancelled/);
assert.equal(sends,0);
await assert.rejects(()=>lifecycle.fund(fresh,{...options,maxFeeStroops:1n}),/limit/);
const submitted=await lifecycle.fund(fresh,options);
assert.equal(submitted.status,'PENDING');assert.equal(lifecycle.pending().payer,fresh.address);
await assert.rejects(()=>lifecycle.fund(fresh,options),/previous/);
assert.equal(sends,1);
rpc.getTransaction=async hash=>({txHash:hash,status:'FAILED'});
assert.equal((await lifecycle.receipt()).status,'FAILED');assert.equal(lifecycle.pending(),null);
console.log('PASS owner funding lifecycle approval, fee cap, signature, journal and duplicate prevention');

 // A reload loses the ephemeral fee key, but must not lose receipt recovery.
 store.setItem(ownerJournalKey(address),JSON.stringify(row));
 const reopened=createPlayerFeeLifecycle({sdk,wallet,owner:address,server:rpc,storage:store,locks});
 assert.equal(reopened.pending().kind,'player-recovery');
 rpc.getTransaction=async hash=>({txHash:hash,status:'NOT_FOUND',oldestLedger:90,latestLedger:110,latestLedgerCloseTime:999});
 assert.equal((await reopened.receipt()).status,'pending');
 assert.equal(reopened.pending().hash,row.hash);
 rpc.getTransaction=async hash=>({txHash:hash,status:'NOT_FOUND',oldestLedger:101,latestLedger:120,latestLedgerCloseTime:1001});
 assert.equal((await reopened.receipt()).status,'pending');
 rpc.getTransaction=async hash=>({txHash:hash,status:'NOT_FOUND',oldestLedger:90,latestLedger:120,latestLedgerCloseTime:1001});
 assert.equal((await reopened.receipt()).status,'EXPIRED');
 assert.equal(reopened.pending(),null);
 store.setItem(ownerJournalKey(address),JSON.stringify(row));
 rpc.getTransaction=async()=>({txHash:'b'.repeat(64),status:'SUCCESS'});
 await assert.rejects(()=>reopened.receipt(),/Unexpected receipt/);
 assert.equal(reopened.pending().hash,row.hash);
 rpc.getTransaction=async hash=>({txHash:hash,status:'SUCCESS'});
 assert.equal((await reopened.receipt()).status,'SUCCESS');
 assert.equal(reopened.pending(),null);
 assert.equal(sends,1);
 console.log('PASS reload receipt reconciliation without fee key, bounded expiry and mismatched hash rejection');

// Round-trip actual SDK 17 ledger XDR. A successful funding receipt must
// validate the signer and thresholds before clearing the owner's journal.
const {verifyPlayerFeeAccount}=await import('../../../packages/wallet/stellar/player-funded-recovery.mjs');
const x=sdk.xdr;
function accountEntry({key=owner,thresholds=[1,1,1,1]}={}){
 const account=new x.AccountEntry({
  accountId:sdk.Keypair.fromPublicKey(fresh.address).xdrPublicKey(),balance:50000000n,seqNum:1n,
  numSubEntries:1,inflationDest:null,flags:0,homeDomain:'',thresholds:Uint8Array.from(thresholds),
  signers:[new x.Signer({key:x.SignerKey.signerKeyTypeEd25519(key.rawPublicKey()),weight:1})],
  ext:x.AccountEntryExt.v0()
 });
 return x.LedgerEntryData.fromXDR(x.LedgerEntryData.account(account).toXdr('base64'),'base64');
}
let ledgerAccount=accountEntry();
rpc.getLedgerEntries=async key=>({entries:[{key,val:ledgerAccount}]});
assert.equal(await verifyPlayerFeeAccount(sdk,rpc,fresh.address,address),50000000n);
for(const bad of [{key:sdk.Keypair.random()},{thresholds:[1,1,1,2]}]){
 ledgerAccount=accountEntry(bad);
 await assert.rejects(verifyPlayerFeeAccount(sdk,rpc,fresh.address,address),/isolated/);
}
ledgerAccount=accountEntry();
rpc.getTransaction=async hash=>({txHash:hash,status:'SUCCESS'});
await lifecycle.fund(fresh,options);
assert.equal((await lifecycle.receipt()).status,'SUCCESS');
assert.equal(reopened.fundedPayer(),fresh.address);
assert.equal(await reopened.balance(),50000000n);
await assert.rejects(reopened.fund(fresh,options),/Refund existing/);
await reopened.refund(reopened.fundedPayer(),{confirm:async fee=>fee.method==='refund',maxFeeStroops:1000n});
assert.equal((await lifecycle.receipt()).status,'SUCCESS');
assert.equal(reopened.fundedPayer(),null);
console.log('PASS SDK 17 fee ledger validation, owner-funded deposit and refund (simulated RPC)');
