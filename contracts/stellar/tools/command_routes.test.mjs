import assert from 'node:assert/strict';
import { commandRoutes, resolveWorldCommand } from '../../../packages/wallet/stellar/commands.mjs';
import { resolveStellarCall, normalizeStellarResult } from '../../../packages/wallet/stellar/routes.mjs';
const id='C'+'A'.repeat(55),actor='G'+'B'.repeat(55);
const contracts={world:id,rules:id,settlement:id,commerce:id,ranking:id};
assert.equal(Object.keys(commandRoutes).length,106);
const keys=new Set();
for(const [name,r] of Object.entries(commandRoutes)){
  const args=[actor,...Array.from({length:r.arity-1},(_,i)=>i+10)];
  const key=r.opcode;assert(!keys.has(key));keys.add(key);
  assert.deepEqual(resolveStellarCall(contracts,name,args),{contract:id,method:'execute',args:[actor,r.opcode,args.slice(1)]});
  assert.throws(()=>resolveWorldCommand(name,[]),TypeError);
  const raw=r.result==='Done'?['Done']:[r.result,42];
  assert.equal(normalizeStellarResult(name,raw),r.result==='Done'?undefined:42);
  assert.throws(()=>normalizeStellarResult(name,['Invalid']),TypeError);
}
assert.deepEqual(resolveStellarCall(contracts,'expire_order',[9]),{contract:id,method:'expire_order',args:[9]});
assert.equal(resolveStellarCall(contracts,'record_referral_review',[actor,1,'Approved',2]).method,'record_referral_review');
assert.equal(resolveStellarCall(contracts,'npc_quote',['eggs']).method,'quote');
assert.equal(resolveStellarCall(contracts,'transfer',[actor,actor,1]).method,'transfer');
console.log('World command routes: '+keys.size+' valid, unique; direct methods preserved');

for(const [name,kind] of Object.entries({"coin_issued":1,"coin_spent":2,"coin_outstanding":3,"paid_checkout_enabled":4})){assert.deepEqual(resolveStellarCall(contracts,name),{contract:id,method:'stat',args:[kind]});}
for(const [name,kind] of Object.entries({"commerce_contract":1,"rules_contract":2,"ranking_contract":3,"settlement_contract":4})){assert.deepEqual(resolveStellarCall(contracts,name),{contract:id,method:'contract_addr',args:[kind]});}
assert.equal(normalizeStellarResult('paid_checkout_enabled',1n),true);
assert.equal(normalizeStellarResult('paid_checkout_enabled',0n),false);
