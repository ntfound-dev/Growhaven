import assert from 'node:assert/strict';
import {createSponsoredRecovery} from '../../../packages/wallet/stellar/sponsored-recovery.mjs';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const sdk=createRequire(resolve(process.env.STELLAR_SDK_DIR,'package.json'))('@stellar/stellar-sdk');
const account=sdk.StrKey.encodeContract(new Uint8Array(32).fill(3));
const x=sdk.xdr;
const entry=new x.SorobanAuthorizationEntry({
 credentials:x.SorobanCredentials.sorobanCredentialsSourceAccount(),
 rootInvocation:new x.SorobanAuthorizedInvocation({function:x.SorobanAuthorizedFunction.sorobanAuthorizedFunctionTypeContractFn(
 new x.InvokeContractArgs({contractAddress:sdk.Address.fromString(account).toScAddress(),functionName:'execute',args:[]})),subInvocations:[]})
});
const memory=new Map(),storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)};
const lifecycle={pending:()=>null,status:()=>({phase:'active'}),signRecovery:async()=>entry};
let sends=0,status='UNKNOWN';
const request=async(method,body)=>{
 if(method==='prepare')return {authorization:entry.toXdr('base64')};
 if(method==='submit'){sends++;throw Error('lost response');}
 return {request_id:body.request_id,status,...status==='UNKNOWN'?{}:{hash:'a'.repeat(64)}};
};
const client=createSponsoredRecovery({sdk,lifecycle,account,request,storage,locks:{request:async(k,o,fn)=>fn({})}});
await assert.rejects(client.recover('Rest'),/lost response/);
assert.ok(client.pending());await assert.rejects(client.recover('Sleep'),/previous/);
assert.equal((await client.receipt()).status,'UNKNOWN');assert.ok(client.pending());
status='SUCCESS';assert.equal((await client.receipt()).status,'SUCCESS');assert.equal(client.pending(),null);assert.equal(sends,1);
console.log('Sponsored recovery pending and receipt fixture passed');

await assert.rejects(client.recover('Rest'),/lost response/);
status='CANCELLED';
const cancelClient=createSponsoredRecovery({sdk,lifecycle,account,storage,locks:{request:async(k,o,fn)=>fn({})},
 request:async(method,body)=>{assert.equal(method,'receipt');assert.equal(body.cancel_unsubmitted,true);return {request_id:body.request_id,status:'CANCELLED'};}});
assert.equal((await cancelClient.receipt({cancelUnsubmitted:true})).status,'CANCELLED');assert.equal(cancelClient.pending(),null);
await assert.rejects(client.recover('Drink'),/lost response/);
status='EXPIRED';assert.equal((await client.receipt()).status,'EXPIRED');assert.equal(client.pending(),null);
console.log('Sponsor cancellation and expiry recovery checks passed');
