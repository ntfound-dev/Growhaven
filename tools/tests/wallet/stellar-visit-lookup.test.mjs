import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {canonicalStellarUsername,usernameLedgerKey,visitLedgerKey,readUsernameOwner,readVisitAllowed} from '../../../packages/wallet/stellar/visit-lookup.mjs';
import {STELLAR_TESTNET} from '../../../packages/wallet/stellar/networks.mjs';

const sdk=createRequire(resolve(process.env.STELLAR_SDK_DIR??'packages/wallet/stellar','package.json'))('@stellar/stellar-sdk');
assert.equal(canonicalStellarUsername('Demo_Farmer_02'),'demo_farmer_02');
assert.equal(canonicalStellarUsername('ab'),null);
assert.equal(canonicalStellarUsername('growhaven'),null);
const owner='GDQJXM5LHL3NRACAI44C474XSJ7BYMDR3RRHTAH2P4H4GLUUVIASD3RL';
const nameKey=usernameLedgerKey(sdk,'Demo_Farmer_02');
assert.equal(sdk.Address.fromScAddress(nameKey.contractData.contract).toString(),STELLAR_TESTNET.contracts.world);
assert.deepEqual(sdk.scValToNative(nameKey.contractData.key),['Name','demo_farmer_02']);
const visitKey=visitLedgerKey(sdk,owner);
assert.equal(sdk.Address.fromScAddress(visitKey.contractData.contract).toString(),STELLAR_TESTNET.contracts.commerce);
assert.deepEqual(sdk.scValToNative(visitKey.contractData.key),['Visit',owner]);

const rpc={
 async getLedgerEntries(key){
  const native=sdk.scValToNative(key.contractData.key);
  if(native[0]==='Name'&&native[1]==='demo_farmer_02')return {latestLedger:12,entries:[{key:{type:'contractData'},val:{type:'contractData',value:{contract:key.contractData.contract,key:key.contractData.key,durability:key.contractData.durability,val:new sdk.Address(owner).toScVal()}}}]};
  if(native[0]==='Visit')return {latestLedger:12,entries:[]};
  throw Error('unexpected key');
 }
};
assert.deepEqual(await readUsernameOwner(sdk,rpc,'DEMO_FARMER_02'),{owner,ledger:12});
assert.deepEqual(await readVisitAllowed(sdk,rpc,owner),{allowed:false,ledger:12});
console.log('PASS Stellar username index and visit flag ledger keys');
