import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {createRecoverySession,recoveryArgs} from '../../../packages/wallet/stellar/session-signer.mjs';
import {STELLAR_TESTNET as network} from '../../../packages/wallet/stellar/networks.mjs';
const sdk=createRequire(resolve(process.env.STELLAR_SDK_DIR,'package.json'))('@stellar/stellar-sdk');
const x=sdk.xdr,v=x.ScVal;
const owner=sdk.Keypair.random().publicKey(),account=sdk.StrKey.encodeContract(new Uint8Array(32).fill(7)),verifier=sdk.StrKey.encodeContract(new Uint8Array(32).fill(8));
function entry(action='Rest',target=network.contracts.world,actor=account){
  const call=new x.InvokeContractArgs({contractAddress:sdk.Address.fromString(target).toScAddress(),functionName:'execute',args:recoveryArgs(sdk,actor,action)});
  return new x.SorobanAuthorizationEntry({
    credentials:x.SorobanCredentials.sorobanCredentialsAddressV2(new x.SorobanAddressCredentials({
      address:sdk.Address.fromString(actor).toScAddress(),nonce:x.Int64('42'),signatureExpirationLedger:0,signature:v.scvVoid()
    })),
    rootInvocation:new x.SorobanAuthorizedInvocation({function:x.SorobanAuthorizedFunction.sorobanAuthorizedFunctionTypeContractFn(call),subInvocations:[]})
  });
}
const kitDigest=process.env.STELLAR_TEST_KIT==='1'?(await import('../../../labs/stellar-session-policy/kit_digest.mjs')).loadKitDigest:undefined;
const verifiedKitDigest=kitDigest?await kitDigest(process.env.STELLAR_SDK_DIR):undefined;
function setup(computeAuthDigest=verifiedKitDigest){
  let state={networkPassphrase:network.networkPassphrase,world:network.contracts.world,owner,account,verifier,
    active:true,authFormat:'oz-0.8',rule:1,ledger:100,ledgerTime:1000,expires:2200,remaining:2};
  const session=createRecoverySession({sdk,owner,account,verifier,minutes:20,readVerifiedState:async()=>state,computeAuthDigest});
  state.publicKey=session.request().publicKey;
  return {session,state};
}
{
  const {session}=setup();
  await session.activate();
  const signed=await session.signRecovery(entry(),'Rest');
  const c=signed.credentials.value;
  assert.equal(c.signatureExpirationLedger,120);
  const fields=c.signature.value,ids=fields[0].val,signer=fields[1].val.value[0];
  assert.equal(sdk.scValToNative(fields[0].key),'context_rule_ids');
  assert.equal(sdk.scValToNative(fields[1].key),'signers');
  const preimage=sdk.buildAuthorizationEntryPreimage(signed,120,network.networkPassphrase);
  const payload=sdk.hash(preimage.toXdr()),bytes=new Uint8Array(payload.length+ids.toXdr().length);
  bytes.set(payload);bytes.set(ids.toXdr(),payload.length);
  const digestFor=actor=>sdk.hash(v.scvMap([
    new x.ScMapEntry({key:v.scvSymbol("account"),val:sdk.Address.fromString(actor).toScVal()}),
    new x.ScMapEntry({key:v.scvSymbol("context_rule_ids"),val:ids}),
    new x.ScMapEntry({key:v.scvSymbol("signature_payload"),val:v.scvBytes(payload)})
  ]).toXdr());
  const key=sdk.Keypair.fromPublicKey(session.request().publicKey),sig=sdk.scValToNative(signer.val);
  assert.equal(key.verify(digestFor(account),sig),true);
  assert.equal(key.verify(digestFor(verifier),sig),false);
  assert.equal(key.verify(sdk.hash(bytes),sig),false);
  session.stop();assert.equal(session.status().phase,'stopped');
  await assert.rejects(session.signRecovery(entry(),'Rest'),/unavailable/);
}
for(const change of [{authFormat:undefined},{authFormat:'oz-0.7.3'},{active:false},{remaining:0},{ledgerTime:2200},{rule:2},{networkPassphrase:'wrong'},{owner:sdk.Keypair.random().publicKey()}]){
  const {session,state}=setup();await session.activate();Object.assign(state,change);
  await assert.rejects(session.signRecovery(entry(),'Rest'));assert.equal(session.status().phase,'stopped');
}
{
  const {session}=setup();await session.activate();
  await assert.rejects(session.signRecovery(entry('Sleep'),'Rest'),/arguments/);
}
{
  const {session}=setup();await session.activate();
  await assert.rejects(session.signRecovery(entry('Rest',verifier),'Rest'),/World/);
}
{
  const {session}=setup();await session.activate();
  const pending=session.signRecovery(entry(),'Rest');session.stop();
  await assert.rejects(pending,/stopped/);
}
assert.throws(()=>createRecoverySession({sdk,owner,account,verifier,minutes:10,readVerifiedState:async()=>null}),/configuration/);
console.log('Stellar session signer offline checks passed');

// A bad SDK response must stop the session without producing a signature.
{
  const {session}=setup(()=>new Uint8Array(32));
  await session.activate();
  await assert.rejects(session.signRecovery(entry(),'Rest'),/digest mismatch/);
  assert.equal(session.status().phase,'stopped');
}
if(verifiedKitDigest){
  for(const action of ['Rest','Sleep','Drink']){
    const {session}=setup();await session.activate();
    const signed=await session.signRecovery(entry(action),action);
    assert.equal(signed.credentials.value.signature.type,'scvMap');
    session.stop();
  }
  console.log('PASS Smart Account Kit 0.11.1 preimage-v1 parity for all three recovery operations');
}
{
 const {session}=setup();
 await session.activate();
 await session.signRecovery(entry(),'Rest');
 await assert.rejects(session.signRecovery(entry('Sleep'),'Sleep'),/Repeated nonce/);
 assert.equal(session.status().phase,'stopped');
}
