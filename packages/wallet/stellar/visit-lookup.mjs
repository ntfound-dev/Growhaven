import {STELLAR_TESTNET as network} from './networks.mjs';

// Public read-only lookup against the deployed World name index and Commerce
// visit flag. Current Testnet exports player() and username_available(), but
// not username_owner() or can_visit(); persistent keys already store both.
const reserved=new Set(['admin','administrator','growhaven','moderator','support','system','official']);
export const validStellarAccount=value=>typeof value==='string'&&/^G[A-Z2-7]{55}$/.test(value);
export function canonicalStellarUsername(value){
 const name=String(value??'').trim();
 if(!/^[A-Za-z0-9_]{3,20}$/.test(name)||reserved.has(name.toLowerCase()))return null;
 return name.toLowerCase();
}

function ledgerKey(sdk,contract,scval){
 return sdk.xdr.LedgerKey.contractData(new sdk.xdr.LedgerKeyContractData({
  contract:new sdk.Address(contract).toScAddress(),
  key:scval,
  durability:sdk.xdr.ContractDataDurability.persistent
 }));
}

async function readEntry(sdk,rpc,key){
 const response=await rpc.getLedgerEntries(key);
 if(!Array.isArray(response.entries)||!Number.isSafeInteger(response.latestLedger)||response.latestLedger<1)throw Error('Invalid ledger response');
 if(!response.entries.length)return {value:undefined,ledger:response.latestLedger};
 if(response.entries.length!==1)throw Error('Unexpected ledger entry');
 const entry=response.entries[0];
 if(entry.val?.type!=='contractData'||entry.key?.type!=='contractData')throw Error('Unexpected ledger entry type');
 const data=entry.val.value,actual=sdk.xdr.LedgerKey.contractData(new sdk.xdr.LedgerKeyContractData({contract:data.contract,key:data.key,durability:data.durability}));
 if(actual.toXdr('base64')!==key.toXdr('base64'))throw Error('Ledger entry key mismatch');
 return {value:sdk.scValToNative(data.val),ledger:response.latestLedger};
}

export function usernameLedgerKey(sdk,username){
 const canonical=canonicalStellarUsername(username);
 if(!canonical)throw Error('Enter a player username or wallet address');
 return ledgerKey(sdk,network.contracts.world,sdk.xdr.ScVal.scvVec([sdk.xdr.ScVal.scvSymbol('Name'),sdk.xdr.ScVal.scvString(canonical)]));
}

export function visitLedgerKey(sdk,owner){
 if(!validStellarAccount(owner)||!sdk.StrKey.isValidEd25519PublicKey(owner))throw Error('Invalid Stellar address');
 return ledgerKey(sdk,network.contracts.commerce,sdk.xdr.ScVal.scvVec([sdk.xdr.ScVal.scvSymbol('Visit'),new sdk.Address(owner).toScVal()]));
}

export async function readUsernameOwner(sdk,rpc,username){
 const {value,ledger}=await readEntry(sdk,rpc,usernameLedgerKey(sdk,username));
 if(value===undefined)return {owner:null,ledger};
 if(!validStellarAccount(value)||!sdk.StrKey.isValidEd25519PublicKey(value))throw Error('Player identity changed; search again');
 return {owner:value,ledger};
}

export async function readVisitAllowed(sdk,rpc,owner){
 const {value,ledger}=await readEntry(sdk,rpc,visitLedgerKey(sdk,owner));
 if(value===undefined)return {allowed:false,ledger};
 if(value!==true&&value!==false)throw Error('Invalid visit permission');
 return {allowed:value===true,ledger};
}
