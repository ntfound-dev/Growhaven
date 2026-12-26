import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {commandRoutes} from '../../../packages/wallet/stellar/commands.mjs';

const gnoVehicle=readFileSync(new URL('../../../contracts/gno/world/productive-nft.gno',import.meta.url),'utf8');
const gnoWood=readFileSync(new URL('../../../contracts/gno/world/continuation.gno',import.meta.url),'utf8');
const gnoOrders=readFileSync(new URL('../../../contracts/gno/settlement/orders.gno',import.meta.url),'utf8');
const gnoMarket=readFileSync(new URL('../../../contracts/gno/settlement/market.gno',import.meta.url),'utf8');
const gnoServices=readFileSync(new URL('../../../contracts/gno/settlement/services.gno',import.meta.url),'utf8');
const stellarVehicle=readFileSync(new URL('../../../contracts/stellar/commerce/src/vehicle.rs',import.meta.url),'utf8');
const stellarGrow=readFileSync(new URL('../../../contracts/stellar/commerce/src/grow.rs',import.meta.url),'utf8');
const stellarSettle=readFileSync(new URL('../../../contracts/stellar/settlement/src/lib.rs',import.meta.url),'utf8');
const stellarWorld=readFileSync(new URL('../../../contracts/stellar/world/src/assets.rs',import.meta.url),'utf8');
const codec=readFileSync(new URL('../../../packages/wallet/stellar/codec.mjs',import.meta.url),'utf8');

assert.match(gnoVehicle,/const vehicleWood=8/);
assert.match(gnoVehicle,/const vehicleParts=4/);
assert.match(gnoVehicle,/const vehicleCharges=10/);
assert.match(stellarVehicle,/const WOOD:u32=8/);
assert.match(stellarVehicle,/const PARTS:u32=4/);
assert.match(stellarVehicle,/const CHARGES:u32=10/);
assert.match(stellarVehicle,/wait=50/);
assert.match(gnoWood,/woodTripDuration/);
assert.match(gnoVehicle,/RepairVehicle/);
assert.match(stellarVehicle,/v.uses>REPAIR/);
assert.match(stellarWorld,/AssetClass::Vehicle/);

assert.match(gnoMarket,/maxSellerListings=10/);
assert.match(gnoMarket,/maxListingAmount int64=1000000000000/);
assert.match(gnoOrders,/maxOrderLiability int64=100000000000000/);
assert.match(gnoServices,/exact GROW allowance required/);
assert.match(stellarGrow,/commerce_hold/);
assert.match(stellarGrow,/commerce_pay/);
assert.match(stellarGrow,/commerce_payout/);
assert.match(stellarSettle,/commerce_hold/);
assert.match(stellarSettle,/StakeOrders|add_orders/);

assert.equal(commandRoutes.craft_vehicle.opcode,2319);
assert.equal(commandRoutes.list_grow_commodity.opcode,8961);
assert.equal(commandRoutes.buy_grow_commodity.types.join(','),'u32,Address,Symbol,u32,i128,u64');
assert.equal(commandRoutes.create_grow_order.opcode,9729);
assert.equal(commandRoutes.buy_grow_cafe.opcode,10241);
assert.equal(commandRoutes.buy_grow_repair.opcode,10497);
assert.match(codec,/list_grow_commodity/);
assert.match(codec,/convert_coin/);
assert.match(codec,/buy_cosmetic_pack/);

console.log('PASS V016 differential constants, GROW opcodes, vehicle terms and closed conversion/pack paths');
