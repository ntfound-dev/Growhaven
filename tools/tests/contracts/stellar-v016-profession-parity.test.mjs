import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {commandRoutes} from '../../../packages/wallet/stellar/commands.mjs';

const rules=readFileSync(new URL('../../../contracts/stellar/rules/src/lib.rs',import.meta.url),'utf8');
const gnoFarmer=readFileSync(new URL('../../../contracts/gno/world/v01-farmer.gno',import.meta.url),'utf8');
const gnoCafe=readFileSync(new URL('../../../contracts/gno/world/v01-cafe.gno',import.meta.url),'utf8');
const daily=readFileSync(new URL('../../../contracts/stellar/world/src/daily.rs',import.meta.url),'utf8');
const gnoDaily=readFileSync(new URL('../../../contracts/gno/unified/daily-requests.gno',import.meta.url),'utf8');

const crops=['wheat','corn','vegetables','tomato','cabbage','carrot','lettuce','bellPepper','pumpkin','herbal','coffee','grass','flower','fiber'];
for(const crop of crops)assert.match(rules,new RegExp(`sym\\(e,"${crop}"\\)|"${crop}"`));
assert.equal(crops.length,14);

const chef=['bread','breakfast','soup','pancake','omelette','tomatoSoup','cabbageRolls','carrotSoup','gardenSalad','stuffedPepper','pumpkinPie','cornSoup','pizza','sandwich','mineralWater','freshMilk','carrotJuice','tomatoJuice','vegetableSmoothie','pumpkinMilkshake','cornMilk','herbalTea','coffeeDrink','honeyDrink'];
assert.equal(chef.length,24);
for(const meal of chef)assert.match(rules,new RegExp(`"${meal}",Role::Chef`));

const craft=['tool','parts','fence','furniture','plank','ironIngot','cloth','leatherStrap','henTrough','cowTrough','cafeTable'];
for(const item of craft)assert.match(rules,new RegExp(`"${item}",Role::Craftsman`));
for(const tool of ['hammer','saw','anvil'])assert.match(rules,new RegExp(`"${tool}",(60|90)`));
assert.match(rules,/"anvil",90/);
assert.match(rules,/\("tool",0,12\)/);

assert.match(gnoFarmer,/maxWheatBatch|PlantLandCropBatch/);
assert.match(gnoCafe,/func ServeCafeNPC[\s\S]*panic\("use queued Cafe ticket"\)/);
assert.equal(commandRoutes.gather_wood.opcode,2316);
assert.equal(commandRoutes.field_batch.opcode,7937);
assert.equal(commandRoutes.start_job_batch.opcode,7938);
assert.equal(commandRoutes.finish_job_batch.opcode,7939);
assert.equal(commandRoutes.equip_tool.opcode,1556);
assert.equal(commandRoutes.unequip_tool.opcode,1557);
assert.equal(Object.keys(commandRoutes).length,106);
assert.equal(commandRoutes.craft_vehicle.opcode,2319);
assert.equal(commandRoutes.repair_vehicle.opcode,2320);
assert.equal(commandRoutes.create_grow_order.opcode,9729);
assert.equal(commandRoutes.rename_character.opcode,8193);

// Fence remains an NFT on Stellar; daily stock sale cannot silently add it.
assert.match(gnoDaily,/"parts","fence","furniture"/);
assert.match(daily,/\["parts","furniture"\]/);
assert.doesNotMatch(daily,/"parts","fence","furniture"/);

console.log('PASS V016 profession catalog, batch opcodes, ServeCafeNPC rejection and deferred fence daily rotation');
