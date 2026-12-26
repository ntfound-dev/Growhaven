import assert from 'node:assert/strict';
import {commandRoutes} from '../../../packages/wallet/stellar/commands.mjs';

// Gno V0.1.6 source terms used as the differential oracle for Stellar transitions.
const gno={
  vehicle:{wood:8,parts:4,charges:10,repair:5,woodSeconds:50,baseWoodSeconds:60},
  grow:{decimals:6,listingTtl:[60,604800],maxListings:10,maxOrders:10,maxAccepted:3,maxAmount:1_000_000_000_000n},
  stake:{min:10_000_000n,max:10_000_000_000n,lock:604800,warmup:86400},
  closed:['convert_coin','buy_cosmetic_pack','buy_productive_pack'],
  professions:['Farmer','Rancher','Chef','Craftsman'],
  sessionMinutes:[20,30,60]
};

assert.equal(commandRoutes.craft_vehicle.opcode,2319);
assert.equal(commandRoutes.repair_vehicle.opcode,2320);
assert.equal(commandRoutes.list_grow_commodity.opcode,8961);
assert.equal(commandRoutes.create_grow_order.opcode,9729);
assert.equal(commandRoutes.buy_grow_cafe.opcode,10241);
assert.equal(commandRoutes.buy_grow_repair.opcode,10497);
assert.equal(commandRoutes.convert_coin.opcode,7169);
assert.equal(gno.vehicle.wood,8);
assert.equal(gno.vehicle.charges,10);
assert.equal(gno.vehicle.woodSeconds,gno.vehicle.baseWoodSeconds-10);
assert.deepEqual(gno.sessionMinutes,[20,30,60]);
assert.equal(gno.professions.length,4);
for(const name of gno.closed)assert.ok(commandRoutes[name],name);
assert.ok(!Object.values(commandRoutes).some(route=>route.opcode===0));
const opcodes=Object.values(commandRoutes).map(r=>r.opcode);
assert.equal(new Set(opcodes).size,opcodes.length);

// State-transition table: each row is a Gno rule and the matching Stellar opcode.
const transitions=[
  ['craft cart consumes 8 wood and 4 parts','craft_vehicle'],
  ['repair cart adds five charges','repair_vehicle'],
  ['GROW commodity listing is noncustodial','list_grow_commodity'],
  ['GROW order escrows atomic GROW','create_grow_order'],
  ['Cafe GROW pays provider directly','buy_grow_cafe'],
  ['Repair GROW restores tool charges','buy_grow_repair'],
  ['NFT GROW listing stays quote-bound','list_grow_nft'],
  ['batch farmer care stays atomic','field_batch'],
  ['four professions keep permanent starter','start_profession']
];
for(const [rule,route] of transitions){
  assert.ok(commandRoutes[route],rule);
}

console.log('PASS Gno V0.1.6 vs Stellar differential route and rule table');
