import {STELLAR_TESTNET as network} from './networks.mjs';

// Read-only adapter for the exact reviewed lab artifacts, not an RPC proof
// verifier or production trust boundary. The pinned RPC is trusted for reads.
export const SESSION_CODE_HASHES=Object.freeze({
  account:'119081bd374e84d8ee378390dd6b682a6587b8f1b8fa980d5b64093edbf41f76',
  policy:'bf388c535b0d534fedf1aa9460787f531d5bae82ab8db89aa8277099c6c3e3c2',
  verifier:'da041d75949b70a2385e05896a45b0eae3fee5a591ac920956435b969133a937'
});
const fail=m=>{throw Error(m);};
const same=(a,b)=>a?.toXdr('base64')===b?.toXdr('base64');
const hex=b=>Array.from(b,v=>v.toString(16).padStart(2,'0')).join('');
const bounded=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const numeric=(v)=>{
  if(typeof v!=='number'&&typeof v!=='bigint'&&!(typeof v==='string'&&/^\d+$/.test(v)))fail('Invalid ledger number');
  const n=Number(v);if(!bounded(n,0,Number.MAX_SAFE_INTEGER))fail('Invalid ledger number');return n;
};

export function createVerifiedGrantReader({sdk,wallet,policy,server}={}){
  if(!sdk?.StrKey.isValidContract(policy)||typeof wallet?.getAddress!=='function'||
     typeof wallet?.getNetworkDetails!=='function')fail('Grant reader dependencies missing');
  const rpc=server??new sdk.rpc.Server(network.rpcUrl),x=sdk.xdr,v=x.ScVal;
  const address=a=>sdk.Address.fromString(a).toScVal();
  const tag=name=>v.scvVec([v.scvSymbol(name)]);
  const entryKey=a=>new sdk.Contract(a).getFootprint();
  const grantKey=(account,rule)=>x.LedgerKey.contractData(new x.LedgerKeyContractData({
    contract:sdk.Address.fromString(policy).toScAddress(),
    key:v.scvVec([v.scvSymbol('Grant'),address(account),v.scvU32(rule)]),
    durability:x.ContractDataDurability.persistent
  }));
  const field=(entries,key)=>{
    const values=(entries??[]).filter(e=>same(e.key,key));
    if(values.length!==1)fail('Missing or ambiguous grant storage field');
    return values[0].val;
  };
  const typed=(value,type)=>{
    if(value?.type!==type)fail('Unexpected grant storage type');
    return value;
  };
  const mapField=(map,name)=>field(typed(map,'scvMap').value,v.scvSymbol(name));
  const uint=(val,type)=>numeric(sdk.scValToNative(typed(val,type)));
  const rowFor=(response,key)=>{
    const rows=response?.entries?.filter(e=>same(e.key,key))??[];
    if(rows.length!==1||!bounded(response.latestLedger,1,0xffffffff))fail('Missing or archived session ledger entry');
    const row=rows[0];
    if(!bounded(row.liveUntilLedgerSeq,response.latestLedger,0xffffffff)||row.val?.type!=='contractData')
      fail('Expired or invalid ledger entry');
    // Compare both response key and embedded data identity, not just array order.
    const data=row.val.value,k=key.value;
    if(!same(data.contract,k.contract)||!same(data.key,k.key)||data.durability!==k.durability)
      fail('Mismatched ledger entry identity');
    return data.val;
  };
  const instance=(response,key,kind)=>{
    const val=typed(rowFor(response,key),'scvContractInstance').value;
    if(val.executable.type!=='contractExecutableWasm'||
       hex(val.executable.value.value)!==SESSION_CODE_HASHES[kind])fail('Unreviewed '+kind+' WASM');
    return val.storage;
  };
  const readActive=(storage)=>uint(field(storage,tag('Active')),'scvU32');
  async function walletCheck(owner){
    const [a,n]=await Promise.all([wallet.getAddress(),wallet.getNetworkDetails()]);
    if(a?.error||n?.error||a?.address!==owner||n?.networkPassphrase!==network.networkPassphrase)
      fail('Wallet owner or network changed');
  }
  const read=async ({owner,account,verifier,publicKey})=>{
    if(!sdk.StrKey.isValidEd25519PublicKey(owner)||!sdk.StrKey.isValidEd25519PublicKey(publicKey)||
       !sdk.StrKey.isValidContract(account)||!sdk.StrKey.isValidContract(verifier)||
       new Set([account,policy,verifier]).size!==3)fail('Invalid grant identity');
    await walletCheck(owner);
    if((await rpc.getNetwork()).passphrase!==network.networkPassphrase)fail('Wrong RPC network');
    const aKey=entryKey(account),pKey=entryKey(policy),vKey=entryKey(verifier);
    // Discover the active rule, then obtain a single consistent snapshot of
    // all three contract instances and the persistent policy grant.
    const first=await rpc.getLedgerEntries(aKey);
    const rule=readActive(instance(first,aKey,'account'));
    if(!bounded(rule,1,0xffffffff))fail('Invalid active rule');
    const gKey=grantKey(account,rule);
    const snapshot=await rpc.getLedgerEntries(aKey,pKey,vKey,gKey);
    if(snapshot.entries?.length!==4||snapshot.latestLedger<first.latestLedger)fail('Incomplete or regressed grant snapshot');
    const storage=instance(snapshot,aKey,'account');
    instance(snapshot,pKey,'policy');instance(snapshot,vKey,'verifier');
    if(readActive(storage)!==rule)fail('Active grant changed');
    const config=field(storage,tag('Config'));
    for(const [name,expected] of [['owner',owner],['policy',policy],['verifier',verifier]]){
      if(!same(mapField(config,name),address(expected)))fail('Account configuration mismatch');
    }
    const grant=rowFor(snapshot,gKey);
    const expectedSigner=v.scvVec([v.scvSymbol('External'),address(verifier),
      v.scvBytes(sdk.StrKey.decodeEd25519PublicKey(publicKey))]);
    if(!same(mapField(grant,'signer'),expectedSigner))fail('Session key mismatch');
    const expires=uint(mapField(grant,'expires'),'scvU64'),remaining=uint(mapField(grant,'remaining'),'scvU32');
    const latest=await rpc.getLatestLedger(),ledgerTime=numeric(latest.closeTime);
    // Fail closed on a ledger boundary rather than mixing state and time.
    // Local wall time is only a stale-RPC guard, not the expiry authority.
    if(latest.sequence!==snapshot.latestLedger||!bounded(ledgerTime,1,Number.MAX_SAFE_INTEGER)||
       Math.abs(Date.now()/1000-ledgerTime)>90)fail('Grant snapshot is stale or ledger advanced');
    if(expires<=ledgerTime||!bounded(remaining,1,60))fail('Grant expired or exhausted');
    await walletCheck(owner);
    return Object.freeze({networkPassphrase:network.networkPassphrase,world:network.contracts.world,
      owner,account,verifier,publicKey,active:true,authFormat:"oz-0.8",rule,ledger:latest.sequence,ledgerTime,expires,remaining});
  };
  // Also validate a reviewed account before grant/revoke, when there may be
  // no active session. An absent Active key is distinct from an absent account.
  read.inspectAccount=async ({owner,account,verifier})=>{
    if(!sdk.StrKey.isValidEd25519PublicKey(owner)||!sdk.StrKey.isValidContract(account)||
       !sdk.StrKey.isValidContract(verifier)||new Set([account,policy,verifier]).size!==3)
      fail('Invalid grant identity');
    await walletCheck(owner);
    if((await rpc.getNetwork()).passphrase!==network.networkPassphrase)fail('Wrong RPC network');
    const aKey=entryKey(account),pKey=entryKey(policy),vKey=entryKey(verifier);
    const snapshot=await rpc.getLedgerEntries(aKey,pKey,vKey);
    if(snapshot.entries?.length!==3)fail('Incomplete account snapshot');
    const storage=instance(snapshot,aKey,'account');
    instance(snapshot,pKey,'policy');instance(snapshot,vKey,'verifier');
    const config=field(storage,tag('Config'));
    for(const [name,expected] of [['owner',owner],['policy',policy],['verifier',verifier]])
      if(!same(mapField(config,name),address(expected)))fail('Account configuration mismatch');
    const active=(storage??[]).filter(e=>same(e.key,tag('Active')));
    if(active.length>1)fail('Ambiguous active rule');
    const rule=active.length?uint(active[0].val,'scvU32'):null;
    if(rule!==null&&!bounded(rule,1,0xffffffff))fail('Invalid active rule');
    const latest=await rpc.getLatestLedger(),ledgerTime=numeric(latest.closeTime);
    if(latest.sequence!==snapshot.latestLedger||Math.abs(Date.now()/1000-ledgerTime)>90)
      fail('Account snapshot is stale or ledger advanced');
    await walletCheck(owner);
    return Object.freeze({rule,ledger:latest.sequence,ledgerTime});
  };
  return Object.freeze(read);
}
