import {commandRoutes} from './commands.mjs';
import {resolveStellarCall} from './routes.mjs';
import {STELLAR_TESTNET} from './networks.mjs';

const enums=Object.freeze({
  Gender:['Male','Female'],Role:['Farmer','Rancher','Chef','Craftsman'],
  CropAction:['Plant','Water','Fertilize','Harvest','Spray','Treat','HarvestStraw'],
  AnimalAction:['Water','Feed','Collect','Manure','Clean','Treat'],
  Recovery:['Rest','Sleep','Drink','EmergencyMeal','Bread','Egg','Milk'],
  BeeAction:['Feed','Honey','Wax','Water','Supplement','Clean','Smoke','Treat','Queen']
});
const READ_TYPES=Object.freeze({
  productive_pack:['Symbol'],productive_capacity:['Address','Symbol'],productive_claim:['Address'],
  cosmetic_slot:['Symbol'],cosmetic_pack:['Symbol'],stake_policy:[],stake_eligible:['i128','u64','u64','u64'],
  initial_coin:[],npc_remaining:['u32'],fertilizer_limit:['Role'],emergency_food:[],
  crop:['Symbol'],meal:['Symbol'],tool_role:['Symbol'],tool_uses:['Symbol'],
  balance:['Address'],token_uri:['u32'],name:[],symbol:[],
  asset_grade:['u32'],rank_wins:['Address','Symbol'],daily_allocation:['u64'],
  stake_daily_allocation:['u64'],stake_daily_entry:['Address','u64'],conversion_quote:['Address','u32'],
  referral_evidence:['Address'],referral_review:['Address'],referral_rewards:['Address'],referral_reviewer:[],
  player:['Address'],username_available:['String'],owner_of:['u32'],asset:['u32'],
  nft_listing:['u32'],rank_position:['Address','Symbol','u64'],
  npc_quote:['Symbol'],cafe_price_cap:['Symbol'],starter_terms:['Role'],recipe_terms:['Symbol'],
  order:['u32'],barter:['u32'],coin_issued:[],coin_spent:[],coin_outstanding:[],
  paid_checkout_enabled:[],commerce_contract:[],rules_contract:[],ranking_contract:[],
  settlement_contract:[],conversion_enabled:[],conversion_state:[],stake_custody:[],stake_position:['Address'],pack_treasury:[],
  weather:[],field_environment:['Address','u32'],ranch_capacity:['Address','Symbol'],
  equipment_recipe:['Symbol'],repair_quote:['Address','u32'],cafe_seats:['Address'],lamp:['Address'],
  wardrobe:['Address'],daily_request:['Address'],daily_entry:['Address','u64'],
  tool_equipped:['Address'],
  vehicle:['Address'],grow_listing:['u32'],grow_order:['u32'],grow_offer:['Address','Symbol'],
  grow_balance:['Address'],
  leaderboard:['Symbol','u64','u32','u32'],referral:['Address'],referral_history:['Address','u32','u32']
});
const DISABLED=new Set(['convert_coin','buy_cosmetic_pack','buy_productive_pack']);

function integer(value,min,max){
  if(typeof value==='number'&&!Number.isSafeInteger(value))throw new TypeError('Unsafe integer');
  if(typeof value!=='number'&&typeof value!=='bigint'&&
      !(typeof value==='string'&&/^-?(0|[1-9][0-9]*)$/.test(value)))throw new TypeError('Invalid integer');
  const n=BigInt(value);
  if(n<min||n>max)throw new RangeError('Integer out of range');
  return n;
}
// Do not use inferred numeric types: ScVal u32, u64, i128 and enum vectors are distinct.
export function encodeValue(sdk,type,value){
  const {xdr,nativeToScVal,Address,StrKey}=sdk;
  if(Object.hasOwn(enums,type)){
    if(!enums[type].includes(value))throw new TypeError('Invalid '+type);
    return xdr.ScVal.scvVec([xdr.ScVal.scvSymbol(value)]);
  }
  switch(type){
    case 'u32':return xdr.ScVal.scvU32(Number(integer(value,0n,2n**32n-1n)));
    case 'u64':return nativeToScVal(integer(value,0n,2n**64n-1n),{type:'u64'});
    case 'i128':return nativeToScVal(integer(value,-(2n**127n),2n**127n-1n),{type:'i128'});
    case 'bool':if(typeof value!=='boolean')throw new TypeError('Invalid bool');return xdr.ScVal.scvBool(value);
    case 'String':if(typeof value!=='string')throw new TypeError('Invalid String');return xdr.ScVal.scvString(value);
    case 'Symbol':if(typeof value!=='string'||! /^[A-Za-z0-9_]{1,32}$/.test(value))throw new TypeError('Invalid Symbol');return xdr.ScVal.scvSymbol(value);
    case 'Address':
      if(typeof value!=='string'||!(StrKey.isValidEd25519PublicKey(value)||StrKey.isValidContract(value)))throw new TypeError('Invalid Stellar address');
      return new Address(value).toScVal();
    default:throw new TypeError('Unsupported ScVal type: '+type);
  }
}
const DIRECT_WRITES=Object.freeze({expire_order:['u32'],expire_barter:['u32'],expire_nft:['u32','u32']});
const SETTLEMENT_WRITES=Object.freeze({unstake_grow:['Address','i128','u64']});
function classicOrContract(sdk,actor){
  if(!sdk.StrKey.isValidEd25519PublicKey(actor)&&!sdk.StrKey.isValidContract(actor))throw new TypeError('Stellar account required');
}
export function encodeCommand(sdk,actor,operation,args){
  if(operation==='transfer'){
    if(!Array.isArray(args)||args.length!==2||!sdk.StrKey.isValidEd25519PublicKey(actor)||
       !sdk.StrKey.isValidEd25519PublicKey(args[0])||actor===args[0])throw new TypeError('Invalid NFT transfer');
    return {contract:STELLAR_TESTNET.contracts.world,method:operation,parameters:[
      encodeValue(sdk,'Address',actor),encodeValue(sdk,'Address',args[0]),
      encodeValue(sdk,'u32',integer(args[1],1n,0xffffffffn))]};
  }
  if(operation==='grow_approve'){
    classicOrContract(sdk,actor);
    if(!STELLAR_TESTNET.contracts.grow||!Array.isArray(args)||args.length!==2)throw new TypeError('GROW approval unavailable');
    return {contract:STELLAR_TESTNET.contracts.grow,method:'approve',parameters:[
      encodeValue(sdk,'Address',actor),encodeValue(sdk,'Address',STELLAR_TESTNET.contracts.settlement),
      encodeValue(sdk,'i128',args[0]),encodeValue(sdk,'u32',args[1])]};
  }
  if(Object.hasOwn(SETTLEMENT_WRITES,operation)){
    classicOrContract(sdk,actor);
    const types=SETTLEMENT_WRITES[operation];if(!Array.isArray(args)||args.length!==types.length)throw new TypeError('Invalid argument count');
    return {contract:STELLAR_TESTNET.contracts.settlement,method:'unstake',parameters:types.map((type,i)=>encodeValue(sdk,type,args[i]))};
  }
  if(Object.hasOwn(DIRECT_WRITES,operation)){
    classicOrContract(sdk,actor);
    const types=DIRECT_WRITES[operation];if(!Array.isArray(args)||args.length!==types.length)throw new TypeError('Invalid argument count');
    return {contract:STELLAR_TESTNET.contracts.world,method:operation,parameters:types.map((type,i)=>encodeValue(sdk,type,args[i]))};
  }
  if(!Object.hasOwn(commandRoutes,operation))throw new TypeError('Unknown World command');
  if(DISABLED.has(operation))throw new Error('Feature disabled on this Testnet deployment');
  classicOrContract(sdk,actor);
  const route=commandRoutes[operation];
  if(!Array.isArray(args)||args.length!==route.types.length)throw new TypeError('Invalid argument count');
  const values=route.types.map((type,i)=>encodeValue(sdk,type,args[i]));
  return {contract:STELLAR_TESTNET.contracts.world,method:'execute',parameters:[
    encodeValue(sdk,'Address',actor),encodeValue(sdk,'u32',route.opcode),sdk.xdr.ScVal.scvVec(values)]};
}
export function encodeRead(sdk,operation,args=[]){
  if(!Object.hasOwn(READ_TYPES,operation)||!Array.isArray(args)||args.length!==READ_TYPES[operation].length)
    throw new TypeError('Unsupported read or invalid argument count');
  if(operation==='grow_balance'){
    if(!STELLAR_TESTNET.contracts.grow)throw new TypeError('GROW token unavailable');
    return {contract:STELLAR_TESTNET.contracts.grow,method:'balance',parameters:[encodeValue(sdk,'Address',args[0])]};
  }
  const route=resolveStellarCall(STELLAR_TESTNET.contracts,operation,args);
  const types=route.args.length===1&&args.length===0?['u32']:READ_TYPES[operation];
  return {contract:route.contract,method:route.method,parameters:route.args.map((v,i)=>encodeValue(sdk,types[i],v))};
}
