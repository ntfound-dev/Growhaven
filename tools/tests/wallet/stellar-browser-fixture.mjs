import * as sdk from '@stellar/stellar-sdk';
import {createStellarBrowserWallet,STELLAR_TESTNET} from '../../../packages/wallet/stellar/browser-entry.mjs';
const assert=(condition,label)=>{if(!condition)throw Error(label);};
const expectError=async(fn,label)=>{try{await fn();}catch(e){assert(e.message.includes(label),e.message);return;}throw Error('Expected rejection: '+label);};
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
// Browser-only disposable fixture, no live account or network writes.
const key=sdk.Keypair.random(),actor=key.publicKey();
let installed=true,passphrase=STELLAR_TESTNET.networkPassphrase,signCount=0,sendCount=0,accessCount=0;
let receiptStatus='NOT_FOUND';
const provider={
  isConnected:async()=>({isConnected:installed}),
  requestAccess:async()=>{accessCount++;return {address:actor};},
  getAddress:async()=>({address:actor}),
  getNetworkDetails:async()=>({networkPassphrase:passphrase}),
  signTransaction:async(xdr,options)=>{
    assert(options.address===actor&&options.networkPassphrase===passphrase,'wrong signature scope');
    signCount++;const tx=sdk.TransactionBuilder.fromXdr(xdr,passphrase);tx.sign(key);
    return {signedTxXdr:tx.toXdr(),signerAddress:actor};
  }
};
const server={
  getNetwork:async()=>({passphrase:STELLAR_TESTNET.networkPassphrase}),
  getAccount:async()=>new sdk.Account(actor,'0'),
  simulateTransaction:async tx=>{
    const call=tx.operations[0].func.value;
    const isWrite=call.functionName.toString()==='execute';
    return {_parsed:true,latestLedger:1,events:[],transactionData:new sdk.SorobanDataBuilder().setResourceFee(100),minResourceFee:'100',
      result:{auth:isWrite?[new sdk.xdr.SorobanAuthorizationEntry({
        credentials:sdk.xdr.SorobanCredentials.sorobanCredentialsSourceAccount(),
        rootInvocation:new sdk.xdr.SorobanAuthorizedInvocation({function:sdk.xdr.SorobanAuthorizedFunction.sorobanAuthorizedFunctionTypeContractFn(call),subInvocations:[]})
      })]:[],retval:isWrite?sdk.xdr.ScVal.scvVec([sdk.xdr.ScVal.scvSymbol('Done')]):sdk.xdr.ScVal.scvBool(true)}};
  },
  sendTransaction:async tx=>{sendCount++;return {hash:hex(tx.hash()),status:'PENDING'};},
  getTransaction:async hash=>({txHash:hash,status:receiptStatus,ledger:2,returnValue:sdk.xdr.ScVal.scvVec([sdk.xdr.ScVal.scvSymbol('Done')])})
};
const transport=createStellarBrowserWallet({provider,server});
const $=id=>document.getElementById(id);
const checks=[];
function passed(name){checks.push(name);}
async function run(){
  installed=false;await expectError(()=>transport.connect(),'install Varial');assert(accessCount===0,'missing wallet prompted');passed('missing provider');
  installed=true;passphrase='wrong';await expectError(()=>transport.connect(),'Testnet');passed('wrong network');
  passphrase=STELLAR_TESTNET.networkPassphrase;assert(await transport.connect()===actor,'connect');passed('connect');
  // A real browser reads XDR and builds a signed envelope, with a fixture RPC.
  assert(await transport.read('username_available',['Demo'])===true,'read');assert(signCount===0,'read prompted signature');passed('read without sign');
  await expectError(()=>transport.submit('create_character',['Demo','Female'],{confirm:()=>false,maxFeeStroops:10000n}),'cancelled');assert(signCount===0,'cancel signed');passed('fee consent');
  const result=await transport.submit('create_character',['Demo','Female'],{confirm:({feeStroops})=>feeStroops===200n,maxFeeStroops:10000n});
  assert(/^[0-9a-f]{64}$/.test(result.hash)&&signCount===1&&sendCount===1,'submission');passed('signed envelope');
  const reopened=createStellarBrowserWallet({provider,server});await reopened.connect();
  assert(reopened.pending().hash===result.hash,'journal not persisted');
  await expectError(()=>reopened.submit('create_character',['Demo','Female'],{confirm:()=>true,maxFeeStroops:10000n}),'previous');
  assert((await reopened.receipt()).status==='pending'&&sendCount===1,'duplicate broadcast');passed('pending recovery');
  receiptStatus='SUCCESS';assert((await reopened.receipt()).status==='SUCCESS'&&!reopened.pending(),'receipt');passed('confirmed receipt');
  passphrase='wrong';await expectError(()=>reopened.read('coin_issued'),'Testnet');passed('network changed');
  return checks;
}
$('run').onclick=async()=>{try{const result=await run();$('status').textContent='PASS '+result.length;window.browserResult={checks:result};}catch(e){$('status').textContent='FAIL';window.browserResult={error:e.stack??String(e)};}};
// Signal only after the module and click handler are initialized.
$('run').disabled=false;
