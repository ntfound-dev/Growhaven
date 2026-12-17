// Read-only test against the deployed Testnet. No Friendbot, signing, writes or secrets.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {STELLAR_TESTNET as network} from '../../../packages/wallet/stellar/networks.mjs';
import {marketLedgerKey,readMarketPage} from '../../../packages/wallet/stellar/market-page.mjs';
const sdk=createRequire(resolve(process.env.STELLAR_SDK_DIR,'package.json'))('@stellar/stellar-sdk');
const rpc=new sdk.rpc.Server(network.rpcUrl);
const actual=await rpc.getNetwork();assert.equal(actual.passphrase,network.networkPassphrase);
for(const kind of ['order','nft','barter']){
 const key=marketLedgerKey(sdk,kind),response=await rpc.getLedgerEntries(key);
 if(!response.entries.length&&kind==='barter'){
  console.log('LIVE barter: counter missing (uninitialized or archived; not proof of zero)');
  continue;
 }
 assert.equal(response.entries.length,1,kind+' counter unavailable');
 const page=await readMarketPage(sdk,rpc,kind);
 assert.ok(page.total>0);assert.ok(page.ledger>=response.latestLedger);assert.ok(page.records.length<=12);
 console.log('LIVE '+kind+' '+JSON.stringify({highestId:page.total,ledger:page.ledger,records:page.records.length,missing:page.missing,next:page.next}));
 if(page.next!==null){const older=await readMarketPage(sdk,rpc,kind,page.next);assert.ok(older.records.every(r=>r.id<page.next));console.log('LIVE '+kind+' older page '+JSON.stringify({ledger:older.ledger,records:older.records.length,missing:older.missing}));}
}
console.log('PASS read-only Testnet market storage verification (missing entries not inferred)');
