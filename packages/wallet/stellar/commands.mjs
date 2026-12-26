// Stable numeric World command ABI (version 2). High byte = shape; low byte = action.
export const commandRoutes = Object.freeze(Object.fromEntries(Object.entries({
  "list_nft": {
    "opcode": 257,
    "arity": 4,
    "types": [
      "u32",
      "u32",
      "u64"
    ],
    "result": "Number",
    "group": 1
  },
  "buy_nft": {
    "opcode": 513,
    "arity": 4,
    "types": [
      "u32",
      "u32",
      "u32"
    ],
    "result": "Done",
    "group": 2
  },
  "cancel_nft": {
    "opcode": 769,
    "arity": 3,
    "types": [
      "u32",
      "u32"
    ],
    "result": "Done",
    "group": 3
  },
  "create_character": {
    "opcode": 1025,
    "arity": 3,
    "types": [
      "String",
      "Gender"
    ],
    "result": "Done",
    "group": 4
  },
  "start_profession": {
    "opcode": 1281,
    "arity": 2,
    "types": [
      "Role"
    ],
    "result": "Done",
    "group": 5
  },
  "buy_seed": {
    "opcode": 1537,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Done",
    "group": 6
  },
  "npc_buy": {
    "opcode": 1793,
    "arity": 4,
    "types": [
      "Symbol",
      "u32",
      "u32"
    ],
    "result": "Done",
    "group": 7
  },
  "npc_sell": {
    "opcode": 1794,
    "arity": 4,
    "types": [
      "Symbol",
      "u32",
      "u32"
    ],
    "result": "Done",
    "group": 7
  },
  "crop_action": {
    "opcode": 2049,
    "arity": 3,
    "types": [
      "CropAction",
      "Symbol"
    ],
    "result": "Done",
    "group": 8
  },
  "refill_water": {
    "opcode": 2305,
    "arity": 1,
    "types": [],
    "result": "Done",
    "group": 9
  },
  "start_job": {
    "opcode": 2561,
    "arity": 3,
    "types": [
      "u32",
      "Symbol"
    ],
    "result": "Done",
    "group": 10
  },
  "collect_job": {
    "opcode": 1538,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Done",
    "group": 6
  },
  "animal_action": {
    "opcode": 2817,
    "arity": 4,
    "types": [
      "u32",
      "AnimalAction",
      "Symbol"
    ],
    "result": "Done",
    "group": 11
  },
  "recover": {
    "opcode": 3073,
    "arity": 2,
    "types": [
      "Recovery"
    ],
    "result": "Done",
    "group": 12
  },
  "create_order": {
    "opcode": 3329,
    "arity": 6,
    "types": [
      "Symbol",
      "u32",
      "u32",
      "u64",
      "bool"
    ],
    "result": "Number",
    "group": 13
  },
  "accept_order": {
    "opcode": 1539,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Done",
    "group": 6
  },
  "deliver_order": {
    "opcode": 1540,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Done",
    "group": 6
  },
  "release_order": {
    "opcode": 1541,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Done",
    "group": 6
  },
  "cancel_order": {
    "opcode": 1542,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Done",
    "group": 6
  },
  "create_barter": {
    "opcode": 3585,
    "arity": 6,
    "types": [
      "Symbol",
      "Symbol",
      "u32",
      "u32",
      "u64"
    ],
    "result": "Number",
    "group": 14
  },
  "accept_barter": {
    "opcode": 1543,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Done",
    "group": 6
  },
  "cancel_barter": {
    "opcode": 1544,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Done",
    "group": 6
  },
  "craft_equipment": {
    "opcode": 2562,
    "arity": 3,
    "types": [
      "u32",
      "Symbol"
    ],
    "result": "Done",
    "group": 10
  },
  "finish_equipment": {
    "opcode": 1545,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Number",
    "group": 6
  },
  "repair_equipment": {
    "opcode": 1546,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Number",
    "group": 6
  },
  "upgrade_warehouse": {
    "opcode": 2306,
    "arity": 1,
    "types": [],
    "result": "Number",
    "group": 9
  },
  "expand_facility": {
    "opcode": 2307,
    "arity": 1,
    "types": [],
    "result": "Number",
    "group": 9
  },
  "cafe_open": {
    "opcode": 3841,
    "arity": 2,
    "types": [
      "bool"
    ],
    "result": "Done",
    "group": 15
  },
  "cafe_menu": {
    "opcode": 4097,
    "arity": 3,
    "types": [
      "Symbol",
      "u32"
    ],
    "result": "Done",
    "group": 16
  },
  "cafe_buy": {
    "opcode": 4353,
    "arity": 4,
    "types": [
      "Address",
      "Symbol",
      "u32"
    ],
    "result": "Done",
    "group": 17
  },
  "cafe_queue": {
    "opcode": 4098,
    "arity": 3,
    "types": [
      "Symbol",
      "u32"
    ],
    "result": "Number",
    "group": 16
  },
  "cafe_serve": {
    "opcode": 1547,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Done",
    "group": 6
  },
  "cafe_cancel": {
    "opcode": 1548,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Done",
    "group": 6
  },
  "ranch_expand": {
    "opcode": 4609,
    "arity": 2,
    "types": [
      "Symbol"
    ],
    "result": "Number",
    "group": 18
  },
  "buy_animal": {
    "opcode": 4610,
    "arity": 2,
    "types": [
      "Symbol"
    ],
    "result": "Number",
    "group": 18
  },
  "buy_hive": {
    "opcode": 2308,
    "arity": 1,
    "types": [],
    "result": "Number",
    "group": 9
  },
  "buy_colony": {
    "opcode": 2309,
    "arity": 1,
    "types": [],
    "result": "Number",
    "group": 9
  },
  "assign_colony": {
    "opcode": 770,
    "arity": 3,
    "types": [
      "u32",
      "u32"
    ],
    "result": "Done",
    "group": 3
  },
  "unassign_colony": {
    "opcode": 1549,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Done",
    "group": 6
  },
  "apiary_water": {
    "opcode": 1550,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Done",
    "group": 6
  },
  "bee_action": {
    "opcode": 4865,
    "arity": 3,
    "types": [
      "u32",
      "BeeAction"
    ],
    "result": "Done",
    "group": 19
  },
  "buy_breeding_male": {
    "opcode": 4611,
    "arity": 2,
    "types": [
      "Symbol"
    ],
    "result": "Number",
    "group": 18
  },
  "start_breeding": {
    "opcode": 771,
    "arity": 3,
    "types": [
      "u32",
      "u32"
    ],
    "result": "Done",
    "group": 3
  },
  "finish_breeding": {
    "opcode": 4612,
    "arity": 2,
    "types": [
      "Symbol"
    ],
    "result": "Number",
    "group": 18
  },
  "split_colony": {
    "opcode": 772,
    "arity": 3,
    "types": [
      "u32",
      "u32"
    ],
    "result": "Number",
    "group": 3
  },
  "expand_land": {
    "opcode": 2310,
    "arity": 1,
    "types": [],
    "result": "Number",
    "group": 9
  },
  "field_action": {
    "opcode": 5121,
    "arity": 4,
    "types": [
      "u32",
      "CropAction",
      "Symbol"
    ],
    "result": "Done",
    "group": 20
  },
  "start_feed": {
    "opcode": 4099,
    "arity": 3,
    "types": [
      "Symbol",
      "u32"
    ],
    "result": "Done",
    "group": 16
  },
  "collect_feed": {
    "opcode": 2311,
    "arity": 1,
    "types": [],
    "result": "Done",
    "group": 9
  },
  "start_compost": {
    "opcode": 773,
    "arity": 3,
    "types": [
      "u32",
      "u32"
    ],
    "result": "Done",
    "group": 3
  },
  "collect_compost": {
    "opcode": 2312,
    "arity": 1,
    "types": [],
    "result": "Done",
    "group": 9
  },
  "create_character_ref": {
    "opcode": 5377,
    "arity": 4,
    "types": [
      "String",
      "Gender",
      "u32"
    ],
    "result": "Done",
    "group": 21
  },
  "equip_cosmetic": {
    "opcode": 1551,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Done",
    "group": 6
  },
  "unequip_cosmetic": {
    "opcode": 1552,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Done",
    "group": 6
  },
  "reset_wardrobe": {
    "opcode": 2313,
    "arity": 1,
    "types": [],
    "result": "Done",
    "group": 9
  },
  "complete_daily": {
    "opcode": 5633,
    "arity": 3,
    "types": [
      "u64",
      "Symbol"
    ],
    "result": "Done",
    "group": 22
  },
  "claim_daily": {
    "opcode": 5889,
    "arity": 2,
    "types": [
      "u64"
    ],
    "result": "Number",
    "group": 23
  },
  "stake_grow": {
    "opcode": 6145,
    "arity": 2,
    "types": [
      "i128"
    ],
    "result": "Stake",
    "group": 24
  },
  "finish_fence": {
    "opcode": 1553,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Number",
    "group": 6
  },
  "install_fence": {
    "opcode": 774,
    "arity": 3,
    "types": [
      "u32",
      "u32"
    ],
    "result": "Done",
    "group": 3
  },
  "remove_fence": {
    "opcode": 775,
    "arity": 3,
    "types": [
      "u32",
      "u32"
    ],
    "result": "Done",
    "group": 3
  },
  "place_lamp": {
    "opcode": 6401,
    "arity": 4,
    "types": [
      "u32",
      "Symbol",
      "u32"
    ],
    "result": "Done",
    "group": 25
  },
  "remove_lamp": {
    "opcode": 1554,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Done",
    "group": 6
  },
  "qualify_referral": {
    "opcode": 2314,
    "arity": 1,
    "types": [],
    "result": "Done",
    "group": 9
  },
  "claim_referral_cosmetic": {
    "opcode": 4613,
    "arity": 2,
    "types": [
      "Symbol"
    ],
    "result": "Number",
    "group": 18
  },
  "set_repair_price": {
    "opcode": 1555,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Done",
    "group": 6
  },
  "buy_repair": {
    "opcode": 6657,
    "arity": 6,
    "types": [
      "Address",
      "u32",
      "u32",
      "u32",
      "u32"
    ],
    "result": "Number",
    "group": 26
  },
  "install_workshop": {
    "opcode": 6913,
    "arity": 3,
    "types": [
      "Symbol",
      "bool"
    ],
    "result": "Done",
    "group": 27
  },
  "refill_trough": {
    "opcode": 4100,
    "arity": 3,
    "types": [
      "Symbol",
      "u32"
    ],
    "result": "Done",
    "group": 16
  },
  "cafe_dine": {
    "opcode": 4354,
    "arity": 4,
    "types": [
      "Address",
      "Symbol",
      "u32"
    ],
    "result": "Done",
    "group": 17
  },
  "eat_meal": {
    "opcode": 4614,
    "arity": 2,
    "types": [
      "Symbol"
    ],
    "result": "Done",
    "group": 18
  },
  "gather_kitchen_water": {
    "opcode": 2315,
    "arity": 1,
    "types": [],
    "result": "Done",
    "group": 9
  },
  "convert_coin": {
    "opcode": 7169,
    "arity": 4,
    "types": [
      "u32",
      "i128",
      "u64"
    ],
    "result": "Amount",
    "group": 28
  },
  "claim_stake_daily": {
    "opcode": 5890,
    "arity": 2,
    "types": [
      "u64"
    ],
    "result": "Number",
    "group": 23
  },
  "list_grow_nft": {
    "opcode": 7170,
    "arity": 4,
    "types": [
      "u32",
      "i128",
      "u64"
    ],
    "result": "Number",
    "group": 28
  },
  "buy_grow_nft": {
    "opcode": 7425,
    "arity": 4,
    "types": [
      "u32",
      "u32",
      "i128"
    ],
    "result": "Done",
    "group": 29
  },
  "buy_cosmetic_pack": {
    "opcode": 7681,
    "arity": 4,
    "types": [
      "Symbol",
      "u32",
      "i128"
    ],
    "result": "Done",
    "group": 30
  },
  "buy_productive_pack": {
    "opcode": 7682,
    "arity": 4,
    "types": [
      "Symbol",
      "u32",
      "i128"
    ],
    "result": "Done",
    "group": 30
  },
  "gather_wood": {
    "opcode": 2316,
    "arity": 1,
    "types": [],
    "result": "Done",
    "group": 9
  },
  "equip_tool": {
    "opcode": 1556,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Done",
    "group": 6
  },
  "unequip_tool": {
    "opcode": 1557,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Done",
    "group": 6
  },
  "field_batch": {
    "opcode": 7937,
    "arity": 4,
    "types": [
      "u32",
      "CropAction",
      "Symbol"
    ],
    "result": "Done",
    "group": 31
  },
  "start_job_batch": {
    "opcode": 7938,
    "arity": 3,
    "types": [
      "u32",
      "Symbol"
    ],
    "result": "Done",
    "group": 31
  },
  "finish_job_batch": {
    "opcode": 7939,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Done",
    "group": 31
  },
  "rename_character": {
    "opcode": 8193,
    "arity": 2,
    "types": [
      "String"
    ],
    "result": "Done",
    "group": 32
  },
  "discard_stock": {
    "opcode": 4101,
    "arity": 3,
    "types": [
      "Symbol",
      "u32"
    ],
    "result": "Done",
    "group": 16
  },
  "recover_capital": {
    "opcode": 2317,
    "arity": 1,
    "types": [],
    "result": "Done",
    "group": 9
  },
  "complete_season": {
    "opcode": 2318,
    "arity": 1,
    "types": [],
    "result": "Done",
    "group": 9
  },
  "leisure": {
    "opcode": 4615,
    "arity": 2,
    "types": [
      "Symbol"
    ],
    "result": "Done",
    "group": 18
  },
  "set_visit": {
    "opcode": 8449,
    "arity": 2,
    "types": [
      "bool"
    ],
    "result": "Done",
    "group": 33
  },
  "place_furniture": {
    "opcode": 8705,
    "arity": 3,
    "types": [
      "u32",
      "bool"
    ],
    "result": "Done",
    "group": 34
  },
  "craft_vehicle": {
    "opcode": 2319,
    "arity": 1,
    "types": [],
    "result": "Number",
    "group": 9
  },
  "repair_vehicle": {
    "opcode": 2320,
    "arity": 1,
    "types": [],
    "result": "Number",
    "group": 9
  },
  "list_grow_commodity": {
    "opcode": 8961,
    "arity": 5,
    "types": [
      "Symbol",
      "u32",
      "i128",
      "u64"
    ],
    "result": "Number",
    "group": 35
  },
  "buy_grow_commodity": {
    "opcode": 9217,
    "arity": 7,
    "types": [
      "u32",
      "Address",
      "Symbol",
      "u32",
      "i128",
      "u64"
    ],
    "result": "Done",
    "group": 36
  },
  "cancel_grow_commodity": {
    "opcode": 9473,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Done",
    "group": 37
  },
  "expire_grow_commodity": {
    "opcode": 9474,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Done",
    "group": 37
  },
  "accept_grow_order": {
    "opcode": 9475,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Done",
    "group": 37
  },
  "deliver_grow_order": {
    "opcode": 9476,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Done",
    "group": 37
  },
  "release_grow_order": {
    "opcode": 9477,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Done",
    "group": 37
  },
  "cancel_grow_order": {
    "opcode": 9478,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Done",
    "group": 37
  },
  "expire_grow_order": {
    "opcode": 9479,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Done",
    "group": 37
  },
  "create_grow_order": {
    "opcode": 9729,
    "arity": 6,
    "types": [
      "Symbol",
      "u32",
      "i128",
      "u64",
      "bool"
    ],
    "result": "Number",
    "group": 38
  },
  "set_grow_offer": {
    "opcode": 9985,
    "arity": 4,
    "types": [
      "Symbol",
      "i128",
      "u64"
    ],
    "result": "Done",
    "group": 39
  },
  "buy_grow_cafe": {
    "opcode": 10241,
    "arity": 7,
    "types": [
      "Address",
      "Symbol",
      "bool",
      "i128",
      "u64",
      "u64"
    ],
    "result": "Done",
    "group": 40
  },
  "buy_grow_repair": {
    "opcode": 10497,
    "arity": 7,
    "types": [
      "Address",
      "u32",
      "u32",
      "i128",
      "u64",
      "u64"
    ],
    "result": "Number",
    "group": 41
  }
}).map(([name,route])=>[name,Object.freeze({...route,types:Object.freeze(route.types)})])));

// Logical values; transport must encode each argument with its documented ScVal type.
// Never infer a numeric value's XDR type from JavaScript Number alone.
export function resolveWorldCommand(operation,args){
  if(!Object.hasOwn(commandRoutes,operation))return null;
  const route=commandRoutes[operation];
  if(!Array.isArray(args)||args.length!==route.arity)throw new TypeError('Invalid argument count: '+operation);
  return {method:'execute',args:[args[0],route.opcode,args.slice(1)]};
}
export function normalizeWorldResult(operation,value){
  if(!Object.hasOwn(commandRoutes,operation))return value;
  const tag=commandRoutes[operation].result;
  if(!Array.isArray(value)||value[0]!==tag||value.length!==(tag==='Done'?1:2))throw new TypeError('Invalid command result: '+operation);
  return tag==='Done'?undefined:value[1];
}
