import { resolveWorldCommand, normalizeWorldResult } from './commands.mjs';
// Stellar ABI routing, no dependency on the Gno adapter or wallet provider.
// Read selectors share identical return shapes; logical API stays stable for clients.
const READ_SELECTORS=Object.freeze({"coin_issued":{"method":"stat","kind":1},"coin_spent":{"method":"stat","kind":2},"coin_outstanding":{"method":"stat","kind":3},"paid_checkout_enabled":{"method":"stat","kind":4},"commerce_contract":{"method":"contract_addr","kind":1},"rules_contract":{"method":"contract_addr","kind":2},"ranking_contract":{"method":"contract_addr","kind":3},"settlement_contract":{"method":"contract_addr","kind":4}});
const ROUTES = {
  ...Object.fromEntries(['crop','meal','tool_role','tool_uses'].map(method=>[method,{domain:'rules',method}])),
  "initial_coin": {"domain":"rules","method":"initial_coin"},
  "npc_remaining": {"domain":"rules","method":"npc_remaining"},
  "fertilizer_limit": {"domain":"rules","method":"fertilizer_limit"},
  "emergency_food": {"domain":"rules","method":"emergency_food"},
  "stake_policy": {"domain":"rules","method":"stake_policy"},
  "stake_eligible": {"domain":"rules","method":"stake_eligible"},
  "weather": {"domain":"rules","method":"weather"},
  "npc_quote": {
    "domain": "rules",
    "method": "quote"
  },
  "starter_terms": {
    "domain": "rules",
    "method": "starter"
  },
  "recipe_terms": {
    "domain": "rules",
    "method": "recipe"
  },
  "equipment_recipe": {
    "domain": "rules",
    "method": "equipment"
  },
  "cafe_price_cap": {
    "domain": "rules",
    "method": "cafe_cap"
  },
  "cosmetic_slot": {
    "domain": "rules",
    "method": "cosmetic_slot"
  },
  "cosmetic_pack": {
    "domain": "rules",
    "method": "cosmetic_pack"
  },
  "order": {
    "domain": "commerce",
    "method": "order"
  },
  "barter": {
    "domain": "commerce",
    "method": "barter"
  },
  "leaderboard": {
    "domain": "ranking",
    "method": "page"
  },
  "finalize_rank": {
    "domain": "ranking",
    "method": "finalize"
  },
  "rank_wins": {
    "domain": "ranking",
    "method": "wins"
  },
  "stake_position": {
    "domain": "settlement",
    "method": "position"
  },
  "stake_custody": {
    "domain": "settlement",
    "method": "custody"
  },
  "conversion_state": {
    "domain": "settlement",
    "method": "state"
  },
  "conversion_enabled": {
    "domain": "settlement",
    "method": "conversion_enabled"
  },
  "pack_treasury": {
    "domain": "settlement",
    "method": "treasury"
  },
  "fund_conversion": {
    "domain": "settlement",
    "method": "fund"
  },
  "unstake_grow": {
    "domain": "settlement",
    "method": "unstake"
  },
  "wood_ready": {"domain":"commerce","method":"wood_ready"},
  "vehicle": {"domain":"commerce","method":"vehicle"},
  "grow_listing": {"domain":"commerce","method":"grow_listing"},
  "grow_order": {"domain":"commerce","method":"grow_order"},
  "grow_offer": {"domain":"commerce","method":"grow_offer"}
};
for (const route of Object.values(ROUTES)) Object.freeze(route);
export const stellarRoutes = Object.freeze(ROUTES);

// Transport must handle Soroban simulation, encoding, authorization, signing
// and submission. IDs come from a verified deployment manifest.
export function resolveStellarCall(contracts, operation, args = []) {
  if (typeof operation !== 'string' || !/^[a-z][a-z0-9_]*$/.test(operation)) throw new TypeError('Invalid operation');
  if (!Array.isArray(args)) throw new TypeError('Invalid args');
  const route = Object.hasOwn(stellarRoutes, operation) ? stellarRoutes[operation] : {domain:'world',method:operation};
  const contract = contracts?.[route.domain];
  if (typeof contract !== 'string' || !/^C[A-Z2-7]{55}$/.test(contract)) throw new TypeError('Missing contract ID: ' + route.domain);
  const selector=Object.hasOwn(READ_SELECTORS,operation)?READ_SELECTORS[operation]:null;
  if(selector){if(args.length!==0)throw new TypeError('Invalid argument count: '+operation);return {contract,method:selector.method,args:[selector.kind]};}
  const command = route.domain === 'world' ? resolveWorldCommand(operation,args) : null;
  return command ? {contract,...command} : {contract, method:route.method, args:[...args]};
}

// Raw cosmetic_pack returns [mask, price, items], not the old World struct.
export function normalizeStellarResult(operation, value) {
  if (operation === 'cosmetic_pack' && value != null) {
    if (!Array.isArray(value) || value.length !== 3) throw new TypeError('Invalid cosmetic pack');
    return {price:value[1],items:value[2]};
  }
  if(operation==='paid_checkout_enabled')return value===1||value===1n;
  return normalizeWorldResult(operation,value);
}
