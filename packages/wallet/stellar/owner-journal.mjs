import {STELLAR_TESTNET as network} from './networks.mjs';

export const ownerJournalKey=owner=>'growhaven:stellar:testnet:'+network.contracts.world+':'+owner;
export const positiveInteger=v=>{if(typeof v!=='number'&&typeof v!=='string')return null;if(typeof v==='string'&&!/^[0-9]+$/.test(v))return null;const n=Number(v);return Number.isSafeInteger(n)&&n>0?n:null;};
export function expiredWithoutInclusion(record,response){
 if(response?.status!=='NOT_FOUND'||response.txHash!==record.hash)return false;
 const start=positiveInteger(record.simulatedLedger),end=positiveInteger(record.maxTime),oldest=positiveInteger(response.oldestLedger),latest=positiveInteger(response.latestLedger),closed=positiveInteger(response.latestLedgerCloseTime);
 return start!==null&&end!==null&&oldest!==null&&latest!==null&&closed!==null&&oldest<=start&&start<=latest&&oldest<=latest&&closed>end;
}
// All owner-source writes share this slot and lock. Preserve legacy session
// journals in place until resolved; never overwrite or discard unknown data.
export function readOwnerJournal(storage,owner,account){
 const key=ownerJournalKey(owner),prefix=key+':session:',keys=new Set([key]);
 if(account)keys.add(prefix+account);
 if(typeof storage.key==='function'&&Number.isSafeInteger(storage.length)){
  for(let i=0;i<storage.length;i++){const k=storage.key(i);if(typeof k==='string'&&k.startsWith(prefix))keys.add(k);}
 }
 const rows=[];
 for(const k of keys){
  const raw=storage.getItem(k);if(raw===null||raw===undefined)continue;
  const row=JSON.parse(raw);
  if(!row||! /^[a-f0-9]{64}$/.test(row.hash))throw Error('Invalid Stellar pending transaction journal');
  if(k===key&&row.kind==='player-fee'){
   if(row.owner!==owner||row.world!==network.contracts.world||!/^G[A-Z2-7]{55}$/.test(row.payer)||row.payer===owner||!['fund','refund'].includes(row.method)||!positiveInteger(row.simulatedLedger)||!positiveInteger(row.maxTime)||!positiveInteger(row.feeStroops))throw Error('Invalid player fee journal');
   rows.push({key:k,record:row});
  }else if(k===key&&row.kind==='player-recovery'){
   if(row.owner!==owner||row.world!==network.contracts.world||!/^C[A-Z2-7]{55}$/.test(row.account)||!/^G[A-Z2-7]{55}$/.test(row.payer)||row.payer===owner||!['Rest','Sleep','Drink'].includes(row.action)||!positiveInteger(row.simulatedLedger)||!positiveInteger(row.maxTime)||!positiveInteger(row.feeStroops))throw Error('Invalid player recovery journal');
   rows.push({key:k,record:row});
  }else if(k!==key||row.kind==='session'){
   if(row.owner!==owner||typeof row.account!=='string'||!/^C[A-Z2-7]{55}$/.test(row.account)||
      !['grant','end_session'].includes(row.method)||(k!==key&&k!==prefix+row.account)||
      (k===key&&row.world!==network.contracts.world))throw Error('Invalid owner session journal');
   rows.push({key:k,record:{...row,kind:'session'}});
  }else{
   if(row.account!==owner||row.world!==network.contracts.world||row.kind!==undefined&&row.kind!=='manual')
    throw Error('Invalid Stellar pending transaction journal');
   rows.push({key:k,record:row});
  }
 }
 if(rows.length>1)throw Error('Multiple owner journals require manual reconciliation');
 return rows[0]??null;
}
