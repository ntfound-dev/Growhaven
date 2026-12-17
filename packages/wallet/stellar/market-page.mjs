import {STELLAR_TESTNET as network} from './networks.mjs';
// Read-only, deployment-specific storage layout from Commerce::MarketKey and
// World::AssetKey. No event retention dependency and no signing or writes.
// Missing live entries are not proof of nonexistence (persistent archival).
export const MARKET_PAGE_SIZE=12;
const kinds=Object.freeze({order:['commerce','MarketOrderCount','MarketOrder'],barter:['commerce','MarketBarterCount','MarketBarter'],nft:['world','AssetSequence','AssetListing']});
const uint=n=>Number.isSafeInteger(n)&&n>=0&&n<=1000000000;
export function marketLedgerKey(sdk,kind,id=null){
 const spec=Object.hasOwn(kinds,kind)?kinds[kind]:null;if(!spec||id!==null&&(!uint(id)||id===0))throw Error('Invalid market key');
 const [domain,count,row]=spec,{xdr}=sdk;
 const key=xdr.ScVal.scvVec([xdr.ScVal.scvSymbol(id===null?count:row),...(id===null?[]:[xdr.ScVal.scvU32(id)])]);
 return xdr.LedgerKey.contractData(new xdr.LedgerKeyContractData({contract:new sdk.Address(network.contracts[domain]).toScAddress(),key,durability:xdr.ContractDataDurability.persistent}));
}
export function marketPageIds(total,before=null){
 if(!uint(total)||before!==null&&(!uint(before)||before===0))throw Error('Invalid market cursor');
 const top=before===null?total:Math.min(total,before-1);
 const ids=Array.from({length:Math.min(top,MARKET_PAGE_SIZE)},(_,i)=>top-i);
 return {ids,next:top>MARKET_PAGE_SIZE?top-MARKET_PAGE_SIZE+1:null};
}
async function entries(sdk,rpc,keys){
 const expected=new Set(keys.map(k=>k.toXdr('base64'))),response=await rpc.getLedgerEntries(...keys),result=new Map();
 if(!Array.isArray(response.entries)||!Number.isSafeInteger(response.latestLedger)||response.latestLedger<1)throw Error('Invalid ledger response');
 for(const entry of response.entries){
  const key=entry.key.toXdr('base64');if(!expected.has(key)||result.has(key))throw Error('Unexpected ledger entry');
  // SDK 17 discriminated unions and structs expose fields, not v16 getter methods.
  if(entry.val?.type!=='contractData'||entry.key?.type!=='contractData')throw Error('Unexpected ledger entry type');
  const data=entry.val.value,actual=sdk.xdr.LedgerKey.contractData(new sdk.xdr.LedgerKeyContractData({contract:data.contract,key:data.key,durability:data.durability}));
  if(actual.toXdr('base64')!==key)throw Error('Ledger entry key mismatch');
  result.set(key,sdk.scValToNative(data.val));
 }
 return {result,ledger:response.latestLedger};
}
export async function readMarketPage(sdk,rpc,kind,before=null){
 const counter=marketLedgerKey(sdk,kind),head=await entries(sdk,rpc,[counter]),total=head.result.get(counter.toXdr('base64'));
 // No guessing zero: absence may be an uninitialized or archived counter.
 if(!uint(total))throw Error('Market counter unavailable');
 const {ids,next}=marketPageIds(total,before);
 if(!ids.length)return {kind,total,next,records:[],missing:0,ledger:head.ledger};
 const keys=ids.map(id=>marketLedgerKey(sdk,kind,id)),page=await entries(sdk,rpc,keys),records=[];let missing=0;
 for(let i=0;i<ids.length;i++){
  const id=ids[i],r=page.result.get(keys[i].toXdr('base64'));
  if(r===undefined){missing++;continue;}
  if(!r||typeof r!=='object'||!Number.isFinite(Number(r.deadline)))throw Error('Invalid market record');
  if(kind==='nft'){
   if(!uint(r.price)||!uint(r.nonce)||typeof r.seller!=='string')throw Error('Invalid NFT listing');
   if(r.price>0)records.push({...r,id});
  }else{
   if(r.id!==id||!Array.isArray(r.status))throw Error('Invalid trade record');
   if(['Open','Accepted'].includes(r.status[0]))records.push(r);
  }
 }
 return {kind,total,next,records,missing,ledger:page.ledger};
}
