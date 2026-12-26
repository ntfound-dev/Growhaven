import assert from 'node:assert/strict';
import {groups,groupsFor,disabledCommands,actorReads} from '../../../app/chain/stellar-actions.mjs';
import {commandRoutes} from '../../../packages/wallet/stellar/commands.mjs';
import {encodeRead,encodeCommand} from '../../../packages/wallet/stellar/codec.mjs';
import {createRequire} from 'node:module';
const require=createRequire(new URL('../../../packages/wallet/stellar/package.json',import.meta.url));
const sdk=await import(require.resolve('@stellar/stellar-sdk'));
const actor=sdk.Keypair.random().publicKey(),covered=new Set(['create_character','create_character_ref','start_profession']);
const value=f=>f.type==='Address'?actor:f.type==='u64'||f.type==='i128'?BigInt(f.value):f.type==='Symbol'&&!f.value?'wheat':f.value;
for(const group of groups)for(const row of group.rows){
 const args=row.fields.map(value);
 if(row.read){const call=encodeRead(sdk,row.operation,actorReads.has(row.operation)?[actor,...args]:args);assert.ok(call.method);continue;}
 assert.deepEqual(row.fields.map(f=>f.type),commandRoutes[row.operation].types,row.operation);
 const call=encodeCommand(sdk,actor,row.operation,args);assert.equal(call.method,'execute');covered.add(row.operation);
}
for(const op of disabledCommands){assert.ok(!covered.has(op));assert.throws(()=>encodeCommand(sdk,actor,op,[]),/disabled/);}
assert.deepEqual([...covered].sort(),Object.keys(commandRoutes).filter(k=>!disabledCommands.includes(k)).sort());
for(const role of ['Farmer','Rancher','Chef','Craftsman'])assert.ok(groupsFor(role).some(g=>g.roles?.includes(role)));
console.log('PASS '+covered.size+' enabled World commands, typed read routes and disabled-feature exclusions');
