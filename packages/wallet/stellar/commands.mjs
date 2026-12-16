// Immutable World command ABI. Stable numeric opcodes; do not renumber.
export const commandRoutes = Object.freeze(Object.fromEntries(Object.entries({
  "list_nft": {
    "variant": "ListNft",
    "opcode": null,
    "arity": 4,
    "types": [
      "u32",
      "u32",
      "u64"
    ],
    "result": "Number"
  },
  "buy_nft": {
    "variant": "BuyNft",
    "opcode": null,
    "arity": 4,
    "types": [
      "u32",
      "u32",
      "u32"
    ],
    "result": "Done"
  },
  "cancel_nft": {
    "variant": "U32U32",
    "opcode": 1,
    "arity": 3,
    "types": [
      "u32",
      "u32"
    ],
    "result": "Done"
  },
  "create_character": {
    "variant": "CreateCharacter",
    "opcode": null,
    "arity": 3,
    "types": [
      "String",
      "Gender"
    ],
    "result": "Done"
  },
  "start_profession": {
    "variant": "StartProfession",
    "opcode": null,
    "arity": 2,
    "types": [
      "Role"
    ],
    "result": "Done"
  },
  "buy_seed": {
    "variant": "U32",
    "opcode": 1,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Done"
  },
  "npc_buy": {
    "variant": "SymU32U32",
    "opcode": 1,
    "arity": 4,
    "types": [
      "Symbol",
      "u32",
      "u32"
    ],
    "result": "Done"
  },
  "npc_sell": {
    "variant": "SymU32U32",
    "opcode": 2,
    "arity": 4,
    "types": [
      "Symbol",
      "u32",
      "u32"
    ],
    "result": "Done"
  },
  "crop_action": {
    "variant": "CropAction",
    "opcode": null,
    "arity": 3,
    "types": [
      "CropAction",
      "Symbol"
    ],
    "result": "Done"
  },
  "refill_water": {
    "variant": "Empty",
    "opcode": 1,
    "arity": 1,
    "types": [],
    "result": "Done"
  },
  "start_job": {
    "variant": "U32Sym",
    "opcode": 1,
    "arity": 3,
    "types": [
      "u32",
      "Symbol"
    ],
    "result": "Done"
  },
  "collect_job": {
    "variant": "U32",
    "opcode": 2,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Done"
  },
  "animal_action": {
    "variant": "AnimalAction",
    "opcode": null,
    "arity": 4,
    "types": [
      "u32",
      "AnimalAction",
      "Symbol"
    ],
    "result": "Done"
  },
  "recover": {
    "variant": "Recover",
    "opcode": null,
    "arity": 2,
    "types": [
      "Recovery"
    ],
    "result": "Done"
  },
  "create_order": {
    "variant": "CreateOrder",
    "opcode": null,
    "arity": 6,
    "types": [
      "Symbol",
      "u32",
      "u32",
      "u64",
      "bool"
    ],
    "result": "Number"
  },
  "accept_order": {
    "variant": "U32",
    "opcode": 3,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Done"
  },
  "deliver_order": {
    "variant": "U32",
    "opcode": 4,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Done"
  },
  "release_order": {
    "variant": "U32",
    "opcode": 5,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Done"
  },
  "cancel_order": {
    "variant": "U32",
    "opcode": 6,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Done"
  },
  "create_barter": {
    "variant": "CreateBarter",
    "opcode": null,
    "arity": 6,
    "types": [
      "Symbol",
      "Symbol",
      "u32",
      "u32",
      "u64"
    ],
    "result": "Number"
  },
  "accept_barter": {
    "variant": "U32",
    "opcode": 7,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Done"
  },
  "cancel_barter": {
    "variant": "U32",
    "opcode": 8,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Done"
  },
  "craft_equipment": {
    "variant": "U32Sym",
    "opcode": 2,
    "arity": 3,
    "types": [
      "u32",
      "Symbol"
    ],
    "result": "Done"
  },
  "finish_equipment": {
    "variant": "U32",
    "opcode": 9,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Number"
  },
  "repair_equipment": {
    "variant": "U32",
    "opcode": 10,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Number"
  },
  "upgrade_warehouse": {
    "variant": "Empty",
    "opcode": 2,
    "arity": 1,
    "types": [],
    "result": "Number"
  },
  "expand_facility": {
    "variant": "Empty",
    "opcode": 3,
    "arity": 1,
    "types": [],
    "result": "Number"
  },
  "cafe_open": {
    "variant": "CafeOpen",
    "opcode": null,
    "arity": 2,
    "types": [
      "bool"
    ],
    "result": "Done"
  },
  "cafe_menu": {
    "variant": "SymU32",
    "opcode": 1,
    "arity": 3,
    "types": [
      "Symbol",
      "u32"
    ],
    "result": "Done"
  },
  "cafe_buy": {
    "variant": "AddrSymU32",
    "opcode": 1,
    "arity": 4,
    "types": [
      "Address",
      "Symbol",
      "u32"
    ],
    "result": "Done"
  },
  "cafe_queue": {
    "variant": "SymU32",
    "opcode": 2,
    "arity": 3,
    "types": [
      "Symbol",
      "u32"
    ],
    "result": "Number"
  },
  "cafe_serve": {
    "variant": "U32",
    "opcode": 11,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Done"
  },
  "cafe_cancel": {
    "variant": "U32",
    "opcode": 12,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Done"
  },
  "ranch_expand": {
    "variant": "Sym",
    "opcode": 1,
    "arity": 2,
    "types": [
      "Symbol"
    ],
    "result": "Number"
  },
  "buy_animal": {
    "variant": "Sym",
    "opcode": 2,
    "arity": 2,
    "types": [
      "Symbol"
    ],
    "result": "Number"
  },
  "buy_hive": {
    "variant": "Empty",
    "opcode": 4,
    "arity": 1,
    "types": [],
    "result": "Number"
  },
  "buy_colony": {
    "variant": "Empty",
    "opcode": 5,
    "arity": 1,
    "types": [],
    "result": "Number"
  },
  "assign_colony": {
    "variant": "U32U32",
    "opcode": 2,
    "arity": 3,
    "types": [
      "u32",
      "u32"
    ],
    "result": "Done"
  },
  "unassign_colony": {
    "variant": "U32",
    "opcode": 13,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Done"
  },
  "apiary_water": {
    "variant": "U32",
    "opcode": 14,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Done"
  },
  "bee_action": {
    "variant": "BeeAction",
    "opcode": null,
    "arity": 3,
    "types": [
      "u32",
      "BeeAction"
    ],
    "result": "Done"
  },
  "buy_breeding_male": {
    "variant": "Sym",
    "opcode": 3,
    "arity": 2,
    "types": [
      "Symbol"
    ],
    "result": "Number"
  },
  "start_breeding": {
    "variant": "U32U32",
    "opcode": 3,
    "arity": 3,
    "types": [
      "u32",
      "u32"
    ],
    "result": "Done"
  },
  "finish_breeding": {
    "variant": "Sym",
    "opcode": 4,
    "arity": 2,
    "types": [
      "Symbol"
    ],
    "result": "Number"
  },
  "split_colony": {
    "variant": "U32U32",
    "opcode": 4,
    "arity": 3,
    "types": [
      "u32",
      "u32"
    ],
    "result": "Number"
  },
  "expand_land": {
    "variant": "Empty",
    "opcode": 6,
    "arity": 1,
    "types": [],
    "result": "Number"
  },
  "field_action": {
    "variant": "FieldAction",
    "opcode": null,
    "arity": 4,
    "types": [
      "u32",
      "CropAction",
      "Symbol"
    ],
    "result": "Done"
  },
  "start_feed": {
    "variant": "SymU32",
    "opcode": 3,
    "arity": 3,
    "types": [
      "Symbol",
      "u32"
    ],
    "result": "Done"
  },
  "collect_feed": {
    "variant": "Empty",
    "opcode": 7,
    "arity": 1,
    "types": [],
    "result": "Done"
  },
  "start_compost": {
    "variant": "U32U32",
    "opcode": 5,
    "arity": 3,
    "types": [
      "u32",
      "u32"
    ],
    "result": "Done"
  },
  "collect_compost": {
    "variant": "Empty",
    "opcode": 8,
    "arity": 1,
    "types": [],
    "result": "Done"
  },
  "create_character_ref": {
    "variant": "CreateCharacterRef",
    "opcode": null,
    "arity": 4,
    "types": [
      "String",
      "Gender",
      "u32"
    ],
    "result": "Done"
  },
  "equip_cosmetic": {
    "variant": "U32",
    "opcode": 15,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Done"
  },
  "unequip_cosmetic": {
    "variant": "U32",
    "opcode": 16,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Done"
  },
  "reset_wardrobe": {
    "variant": "Empty",
    "opcode": 9,
    "arity": 1,
    "types": [],
    "result": "Done"
  },
  "complete_daily": {
    "variant": "CompleteDaily",
    "opcode": null,
    "arity": 3,
    "types": [
      "u64",
      "Symbol"
    ],
    "result": "Done"
  },
  "claim_daily": {
    "variant": "U64",
    "opcode": 1,
    "arity": 2,
    "types": [
      "u64"
    ],
    "result": "Number"
  },
  "stake_grow": {
    "variant": "StakeGrow",
    "opcode": null,
    "arity": 2,
    "types": [
      "i128"
    ],
    "result": "Stake"
  },
  "finish_fence": {
    "variant": "U32",
    "opcode": 17,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Number"
  },
  "install_fence": {
    "variant": "U32U32",
    "opcode": 6,
    "arity": 3,
    "types": [
      "u32",
      "u32"
    ],
    "result": "Done"
  },
  "remove_fence": {
    "variant": "U32U32",
    "opcode": 7,
    "arity": 3,
    "types": [
      "u32",
      "u32"
    ],
    "result": "Done"
  },
  "place_lamp": {
    "variant": "PlaceLamp",
    "opcode": null,
    "arity": 4,
    "types": [
      "u32",
      "Symbol",
      "u32"
    ],
    "result": "Done"
  },
  "remove_lamp": {
    "variant": "U32",
    "opcode": 18,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Done"
  },
  "qualify_referral": {
    "variant": "Empty",
    "opcode": 10,
    "arity": 1,
    "types": [],
    "result": "Done"
  },
  "claim_referral_cosmetic": {
    "variant": "Sym",
    "opcode": 5,
    "arity": 2,
    "types": [
      "Symbol"
    ],
    "result": "Number"
  },
  "set_repair_price": {
    "variant": "U32",
    "opcode": 19,
    "arity": 2,
    "types": [
      "u32"
    ],
    "result": "Done"
  },
  "buy_repair": {
    "variant": "BuyRepair",
    "opcode": null,
    "arity": 6,
    "types": [
      "Address",
      "u32",
      "u32",
      "u32",
      "u32"
    ],
    "result": "Number"
  },
  "install_workshop": {
    "variant": "InstallWorkshop",
    "opcode": null,
    "arity": 3,
    "types": [
      "Symbol",
      "bool"
    ],
    "result": "Done"
  },
  "refill_trough": {
    "variant": "SymU32",
    "opcode": 4,
    "arity": 3,
    "types": [
      "Symbol",
      "u32"
    ],
    "result": "Done"
  },
  "cafe_dine": {
    "variant": "AddrSymU32",
    "opcode": 2,
    "arity": 4,
    "types": [
      "Address",
      "Symbol",
      "u32"
    ],
    "result": "Done"
  },
  "eat_meal": {
    "variant": "Sym",
    "opcode": 6,
    "arity": 2,
    "types": [
      "Symbol"
    ],
    "result": "Done"
  },
  "gather_kitchen_water": {
    "variant": "Empty",
    "opcode": 11,
    "arity": 1,
    "types": [],
    "result": "Done"
  },
  "convert_coin": {
    "variant": "U32I128U64",
    "opcode": 1,
    "arity": 4,
    "types": [
      "u32",
      "i128",
      "u64"
    ],
    "result": "Amount"
  },
  "claim_stake_daily": {
    "variant": "U64",
    "opcode": 2,
    "arity": 2,
    "types": [
      "u64"
    ],
    "result": "Number"
  },
  "list_grow_nft": {
    "variant": "U32I128U64",
    "opcode": 2,
    "arity": 4,
    "types": [
      "u32",
      "i128",
      "u64"
    ],
    "result": "Number"
  },
  "buy_grow_nft": {
    "variant": "BuyGrowNft",
    "opcode": null,
    "arity": 4,
    "types": [
      "u32",
      "u32",
      "i128"
    ],
    "result": "Done"
  },
  "buy_cosmetic_pack": {
    "variant": "SymU32I128",
    "opcode": 1,
    "arity": 4,
    "types": [
      "Symbol",
      "u32",
      "i128"
    ],
    "result": "Done"
  },
  "buy_productive_pack": {
    "variant": "SymU32I128",
    "opcode": 2,
    "arity": 4,
    "types": [
      "Symbol",
      "u32",
      "i128"
    ],
    "result": "Done"
  }
}).map(([name,route])=>[name,Object.freeze({...route,types:Object.freeze(route.types)})])));

// Logical values only. A Soroban spec-aware transport must encode the command
// as SCV_VEC with SCV_SYMBOL tag, optional SCV_U32 opcode and typed payload.
export function resolveWorldCommand(operation,args){
  if(!Object.hasOwn(commandRoutes,operation))return null;
  const route=commandRoutes[operation];
  if(!Array.isArray(args)||args.length!==route.arity)throw new TypeError('Invalid argument count: '+operation);
  return {method:'execute',args:[args[0],[route.variant,...(route.opcode===null?[]:[route.opcode]),...args.slice(1)]]};
}
export function normalizeWorldResult(operation,value){
  if(!Object.hasOwn(commandRoutes,operation))return value;
  const tag=commandRoutes[operation].result;
  if(!Array.isArray(value)||value[0]!==tag||value.length!==(tag==='Done'?1:2))throw new TypeError('Invalid command result: '+operation);
  return tag==='Done'?undefined:value[1];
}
