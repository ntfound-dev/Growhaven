import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {createVerifiedGrantReader,SESSION_CODE_HASHES} from '../../../packages/wallet/stellar/session-grant-reader.mjs';
import {STELLAR_TESTNET as network} from '../../../packages/wallet/stellar/networks.mjs';
const sdk=createRequire(resolve(process.env.STELLAR_SDK_DIR,'package.json'))('@stellar/stellar-sdk');
const x=sdk.xdr,v=x.ScVal,now=Math.floor(Date.now()/1000);
const c=n=>sdk.StrKey.encodeContract(new Uint8Array(32).fill(n));
const owner=sdk.Keypair.random().publicKey(),publicKey=sdk.Keypair.random().publicKey(),account=c(1),policy=c(2),verifier=c(3);
const address=a=>sdk.Address.fromString(a).toScVal(),tag=n=>v.scvVec([v.scvSymbol(n)]);
const map=o=>v.scvMap(Object.entries(o).sort(([a],[b])=>a.localeCompare(b)).map(([k,val])=>new x.ScMapEntry({key:v.scvSymbol(k),val})));
const kv=(key,val)=>new x.ScMapEntry({key,val});
const aKey=new sdk.Contract(account).getFootprint(),pKey=new sdk.Contract(policy).getFootprint(),vKey=new sdk.Contract(verifier).getFootprint();
const grantKey=x.LedgerKey.contractData(new x.LedgerKeyContractData({contract:sdk.Address.fromString(policy).toScAddress(),
 key:v.scvVec([v.scvSymbol('Grant'),address(account),v.scvU32(1)]),durability:x.ContractDataDurability.persistent}));
const same=(a,b)=>a.toXdr('base64')===b.toXdr('base64');
function setup(change={}){
  const config=map({owner:address(change.owner??owner),policy:address(policy),verifier:address(verifier)});
  const instance=(kind,storage=[])=>v.scvContractInstance(new x.ScContractInstance({
    executable:x.ContractExecutable.contractExecutableWasm(new x.Hash(Uint8Array.from((change.badHash===kind?'00'.repeat(32):SESSION_CODE_HASHES[kind]).match(/../g),s=>parseInt(s,16)))),
    storage
  }));
  const grant=map({expires:sdk.nativeToScVal(BigInt(change.expires??now+600),{type:'u64'}),remaining:v.scvU32(change.remaining??2),
    signer:v.scvVec([v.scvSymbol('External'),address(verifier),v.scvBytes(sdk.StrKey.decodeEd25519PublicKey(change.publicKey??publicKey))])});
  const values=[[aKey,instance('account',[...(change.inactive?[]:[kv(tag('Active'),v.scvU32(change.rule??1))]),kv(tag('Config'),config)])],
    [pKey,instance('policy')],[vKey,instance('verifier')],[grantKey,grant]];
  const wallet={getAddress:async()=>({address:change.wallet??owner}),getNetworkDetails:async()=>({networkPassphrase:network.networkPassphrase})};
  const server={getNetwork:async()=>({passphrase:change.network??network.networkPassphrase}),
    getLatestLedger:async()=>({sequence:change.ledger??100,closeTime:String(change.time??now)}),
    getLedgerEntries:async(...keys)=>({latestLedger:100,entries:values.filter(([k])=>keys.some(w=>same(k,w))&&!(change.missing&&same(k,grantKey))).map(([key,val])=>({
      key,liveUntilLedgerSeq:change.archived?99:200,
      val:x.LedgerEntryData.contractData(new x.ContractDataEntry({ext:x.ExtensionPoint.v0(),contract:key.value.contract,key:key.value.key,durability:key.value.durability,val}))
    }))})};
  return createVerifiedGrantReader({sdk,wallet,policy,server});
}
const request={owner,account,verifier,publicKey};
const state=await setup()(request);
assert.equal(state.rule,1);assert.equal(state.remaining,2);assert.equal(state.expires,now+600);assert.equal(state.ledgerTime,now);
for(const [change,pattern] of [
 [{badHash:'account'},/WASM/],[{badHash:'policy'},/WASM/],[{badHash:'verifier'},/WASM/],
 [{missing:true},/snapshot/],[{archived:true},/Expired/],[{owner:sdk.Keypair.random().publicKey()},/configuration/],
 [{publicKey:sdk.Keypair.random().publicKey()},/key mismatch/],[{remaining:0},/exhausted/],
 [{expires:now},/expired/],[{ledger:101},/ledger advanced/],[{time:now-120},/stale/],
 [{wallet:sdk.Keypair.random().publicKey()},/Wallet/],[{network:'wrong'},/network/]
])await assert.rejects(setup(change)(request),pattern);
console.log('Stellar verified grant reader: 14 cases passed');

assert.equal((await setup().inspectAccount(request)).rule,1);
assert.equal((await setup({inactive:true}).inspectAccount(request)).rule,null);
await assert.rejects(setup({badHash:'account'}).inspectAccount(request),/WASM/);
await assert.rejects(setup({owner:sdk.Keypair.random().publicKey()}).inspectAccount(request),/configuration/);
console.log('Stellar owner account inspection: 4 cases passed');
