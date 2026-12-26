import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {commandRoutes} from '../../../packages/wallet/stellar/commands.mjs';
import {encodeCommand,encodeRead,encodeValue} from '../../../packages/wallet/stellar/codec.mjs';
import {STELLAR_TESTNET} from '../../../packages/wallet/stellar/networks.mjs';
import {createStellarTransport,expiredWithoutInclusion} from '../../../packages/wallet/stellar/transport.mjs';

const sdk=createRequire(resolve(process.env.STELLAR_SDK_DIR,'package.json'))('@stellar/stellar-sdk');
const signer=sdk.Keypair.random(),actor=signer.publicKey();
const fixtures={u32:1,u64:2n,i128:3n,String:'Test',Symbol:'wheat',Address:actor,bool:false,Gender:'Female',Role:'Farmer',CropAction:'Plant',AnimalAction:'Water',Recovery:'Rest',BeeAction:'Feed'};
let encoded=0,disabled=0;
for(const [name,route] of Object.entries(commandRoutes)){
  const args=route.types.map(type=>fixtures[type]);
  try{
    const result=encodeCommand(sdk,actor,name,args);
    assert.equal(result.parameters[1].type,'scvU32');
    assert.equal(result.parameters[1].u32,route.opcode);
    assert.equal(result.parameters[2].type,'scvVec');
    assert.equal(result.parameters[2].vec.length,args.length);
    for(let i=0;i<args.length;i++)assert.equal(result.parameters[2].vec[i].toXdr('base64'),encodeValue(sdk,route.types[i],args[i]).toXdr('base64'));
    encoded++;
  }catch(e){if(e.message!=='Feature disabled on this Testnet deployment')throw e;disabled++;}
}
assert.equal(encoded+disabled,106);
assert.equal(disabled,3);
assert.deepEqual(sdk.scValToNative(encodeCommand(sdk,actor,'create_character',['Demo','Female']).parameters[2]),['Demo',['Female']]);
assert.throws(()=>encodeValue(sdk,'u32',-1));
assert.throws(()=>encodeValue(sdk,'u64',Number.MAX_SAFE_INTEGER+1));
assert.throws(()=>encodeValue(sdk,'Gender','Unknown'));
assert.throws(()=>encodeCommand(sdk,actor,'unknown',[]));
assert.throws(()=>encodeRead(sdk,'execute',[]));
for(const [op,args] of [['expire_order',[1]],['expire_barter',[2]],['expire_nft',[3,4]]]){const call=encodeCommand(sdk,actor,op,args);assert.equal(call.method,op);assert.deepEqual(call.parameters.map(v=>sdk.scValToNative(v)),args);}
assert.equal(encodeRead(sdk,'coin_issued').parameters[0].u32,1);
const memory=new Map(),storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)};
const wallet={requestAccess:async()=>({address:actor}),getAddress:async()=>({address:actor}),getNetworkDetails:async()=>({networkPassphrase:STELLAR_TESTNET.networkPassphrase}),signTransaction:async(xdr)=>{
  const tx=sdk.TransactionBuilder.fromXdr(xdr,STELLAR_TESTNET.networkPassphrase);tx.sign(signer);return {signedTxXdr:tx.toXdr(),signerAddress:actor};
}};
const server={getNetwork:async()=>({passphrase:STELLAR_TESTNET.networkPassphrase}),getAccount:async()=>new sdk.Account(actor,'0'),
  simulateTransaction:async tx=>({_parsed:true,latestLedger:1,events:[],transactionData:new sdk.SorobanDataBuilder().setResourceFee(100),minResourceFee:'100',result:{auth:[new sdk.xdr.SorobanAuthorizationEntry({credentials:sdk.xdr.SorobanCredentials.sorobanCredentialsSourceAccount(),rootInvocation:new sdk.xdr.SorobanAuthorizedInvocation({function:sdk.xdr.SorobanAuthorizedFunction.sorobanAuthorizedFunctionTypeContractFn(tx.operations[0].func.value),subInvocations:[]})})],retval:sdk.xdr.ScVal.scvVec([sdk.xdr.ScVal.scvSymbol('Done')])}}),
  sendTransaction:async tx=>({hash:Buffer.from(tx.hash()).toString('hex'),status:'PENDING'}),
  getTransaction:async hash=>({txHash:hash,status:'SUCCESS',ledger:1,returnValue:sdk.xdr.ScVal.scvVec([sdk.xdr.ScVal.scvSymbol('Done')])})};
// Inject the same non-blocking lock manager into independent tab transports.
const held=new Set(),locks={async request(key,options,fn){assert.equal(options.ifAvailable,true);if(held.has(key))return fn(null);held.add(key);try{return await fn({name:key});}finally{held.delete(key);}}};
const transport=createStellarTransport({sdk,wallet,storage,server,locks});
await assert.rejects(transport.resume(sdk.Keypair.random().publicKey()),/account changed/);
assert.equal(transport.account(),null);
assert.equal(await transport.resume(actor),actor);
transport.disconnect();
assert.equal(await transport.connect(),actor);
const other=createStellarTransport({sdk,wallet,storage,server,locks});await other.connect();
let entered,release;const enteredPromise=new Promise(r=>entered=r),approve=new Promise(r=>release=r);
const first=transport.submit('start_profession',['Farmer'],{confirm:()=>{entered();return approve;},maxFeeStroops:10000n});
await enteredPromise;
await assert.rejects(other.submit('start_profession',['Farmer'],{confirm:()=>true,maxFeeStroops:10000n}),/Another tab/);
release(false);await assert.rejects(first,/cancelled/);assert.equal(held.size,0);
const unsupported=createStellarTransport({sdk,wallet,storage,server,requireSharedLock:true});await unsupported.connect();
await assert.rejects(unsupported.submit('start_profession',['Farmer'],{confirm:()=>true,maxFeeStroops:10000n}),/safe shared wallet locking/);
assert.equal(storage.getItem('growhaven:stellar:testnet:'+STELLAR_TESTNET.contracts.world+':'+actor),null);
await assert.rejects(transport.submit('start_profession',['Farmer'],{confirm:()=>false,maxFeeStroops:10000n}),/cancelled/);
assert.equal(transport.pending(),null);
await assert.rejects(transport.submit('start_profession',['Farmer'],{confirm:()=>true,maxFeeStroops:1n}),/fee limit/);
const receipt=await transport.submit('start_profession',['Farmer'],{confirm:()=>true,maxFeeStroops:10000n});
assert.equal(receipt.status,'PENDING');assert.match(receipt.hash,/^[a-f0-9]{64}$/);assert.equal(transport.pending().hash,receipt.hash);
await assert.rejects(transport.submit('start_profession',['Farmer'],{confirm:()=>true,maxFeeStroops:10000n}),/previous/);
const confirmedReceipt=server.getTransaction;
server.getTransaction=async hash=>({txHash:hash,status:'NOT_FOUND'});
assert.equal((await transport.receipt()).status,'pending');assert.ok(transport.pending());
server.getTransaction=confirmedReceipt;
assert.equal((await transport.receipt()).status,'SUCCESS');assert.equal(transport.pending(),null);
const sign=wallet.signTransaction;
wallet.signTransaction=async xdr=>({signedTxXdr:xdr,signerAddress:actor});
await assert.rejects(transport.submit('start_profession',['Farmer'],{confirm:()=>true,maxFeeStroops:10000n}),/unsigned/);
assert.equal(transport.pending(),null);wallet.signTransaction=sign;
server.sendTransaction=async()=>{throw Error('lost response');};
await assert.rejects(transport.submit('start_profession',['Farmer'],{confirm:()=>true,maxFeeStroops:10000n}),/lost response/);
assert.ok(transport.pending());
const uncertain=transport.pending();assert.ok(uncertain.maxTime>0);assert.equal(uncertain.simulatedLedger,1);
const history={status:'NOT_FOUND',txHash:uncertain.hash,oldestLedger:1,latestLedger:100,latestLedgerCloseTime:String(uncertain.maxTime+1)};
assert.equal(expiredWithoutInclusion(uncertain,history),true);
assert.equal(expiredWithoutInclusion({...uncertain,simulatedLedger:null},history),false);
assert.equal(expiredWithoutInclusion(uncertain,{...history,oldestLedger:2}),false);
assert.equal(expiredWithoutInclusion(uncertain,{...history,latestLedgerCloseTime:String(uncertain.maxTime)}),false);
assert.equal(expiredWithoutInclusion(uncertain,{...history,txHash:'b'.repeat(64)}),false);
server.getTransaction=async()=>({...history,oldestLedger:2});
assert.equal((await transport.receipt()).status,'pending');assert.ok(transport.pending());
server.getTransaction=async()=>history;
assert.equal((await transport.receipt()).status,'EXPIRED');assert.equal(transport.pending(),null);
server.getTransaction=confirmedReceipt;
// Real ScVal topics, exact Commerce scope, dedupe and live-state verification.
const event=(id,k='order',contract=STELLAR_TESTNET.contracts.commerce)=>({contractId:new sdk.Contract(contract),topic:[sdk.xdr.ScVal.scvSymbol('market_changed'),sdk.xdr.ScVal.scvU32(id),sdk.xdr.ScVal.scvSymbol(k)]});
server.getLatestLedger=async()=>({sequence:1000});
server.getEvents=async request=>{assert.equal(request.startLedger,280);assert.deepEqual(request.filters[0].contractIds,[STELLAR_TESTNET.contracts.commerce]);return {events:[event(4),event(4),event(5),event(6,'barter'),event(7,'order',STELLAR_TESTNET.contracts.world)]};};
const originalSim=server.simulateTransaction;
// Explicit XDR map avoids inference of the u32 record ID.
server.simulateTransaction=async tx=>{const sim=await originalSim(tx),id=sdk.scValToNative(tx.operations[0].func.value.args[0]);sim.result.retval=sdk.xdr.ScVal.scvMap([new sdk.xdr.ScMapEntry({key:sdk.xdr.ScVal.scvSymbol('id'),val:sdk.xdr.ScVal.scvU32(id)}),new sdk.xdr.ScMapEntry({key:sdk.xdr.ScVal.scvSymbol('status'),val:sdk.xdr.ScVal.scvVec([sdk.xdr.ScVal.scvSymbol(id===4?'Open':'Completed')])})]);return sim;};
const discovered=await transport.discoverTrades('order');assert.deepEqual(discovered.records.map(r=>r.id),[4]);assert.equal(discovered.truncated,false);assert.equal(discovered.skipped,0);
await assert.rejects(transport.discoverTrades('nft'),/Unsupported/);server.simulateTransaction=originalSim;
// Real SDK XDR keys and bounded pages, independent of event retention.
const {marketLedgerKey,marketPageIds,readMarketPage}=await import('../../../packages/wallet/stellar/market-page.mjs');
assert.deepEqual(marketPageIds(25).ids,[25,24,23,22,21,20,19,18,17,16,15,14]);assert.equal(marketPageIds(25).next,14);assert.deepEqual(marketPageIds(25,14).ids,[13,12,11,10,9,8,7,6,5,4,3,2]);assert.equal(marketPageIds(25,2).next,null);
assert.deepEqual(sdk.scValToNative(marketLedgerKey(sdk,'nft',7).value.key),['AssetListing',7]);assert.deepEqual(sdk.scValToNative(marketLedgerKey(sdk,'order').value.key),['MarketOrderCount']);
const map=(pairs)=>sdk.xdr.ScVal.scvMap(pairs.map(([key,val])=>new sdk.xdr.ScMapEntry({key:sdk.xdr.ScVal.scvSymbol(key),val})));
function entry(key,val){const k=key.value;return {key,val:sdk.xdr.LedgerEntryData.contractData(new sdk.xdr.ContractDataEntry({ext:sdk.xdr.ExtensionPoint.v0(),contract:k.contract,key:k.key,durability:k.durability,val}))};}
const pageRpc={getLedgerEntries:async(...keys)=>({latestLedger:123,entries:keys.flatMap(key=>{const [name,id]=sdk.scValToNative(key.value.key);if(name==='AssetSequence')return [entry(key,sdk.xdr.ScVal.scvU32(14))];if(id===14)return [entry(key,map([['deadline',sdk.nativeToScVal(1000n,{type:'u64'})],['nonce',sdk.xdr.ScVal.scvU32(1)],['price',sdk.xdr.ScVal.scvU32(5)],['seller',new sdk.Address(actor).toScVal()]]))];return [];})})};
// Round-trip the actual wire representation so mock entries use the same SDK classes as RPC.
const rawPageRpc={getLedgerEntries:async(...keys)=>{const result=await pageRpc.getLedgerEntries(...keys);return {...result,entries:result.entries.map(e=>({key:sdk.xdr.LedgerKey.fromXdr(e.key.toXdr('base64'),'base64'),val:sdk.xdr.LedgerEntryData.fromXdr(e.val.toXdr('base64'),'base64')}))};}};
const listed=await readMarketPage(sdk,rawPageRpc,'nft');assert.equal(listed.total,14);assert.equal(listed.records[0].id,14);assert.equal(listed.missing,11);assert.equal(listed.next,3);
await assert.rejects(readMarketPage(sdk,{getLedgerEntries:async()=>({latestLedger:123,entries:[]})},'order'),/counter unavailable/);
wallet.getNetworkDetails=async()=>({networkPassphrase:'wrong'});
await assert.rejects(transport.read('coin_issued'),/Testnet/);
console.log('Stellar codec: '+encoded+' enabled and '+disabled+' disabled routes; transport guards passed');

for(const [op,method] of [['conversion_state','state'],['stake_custody','custody'],['pack_treasury','treasury']])assert.equal(encodeRead(sdk,op).method,method);
assert.equal(encodeRead(sdk,'stake_position',[sdk.Keypair.random().publicKey()]).method,'position');
