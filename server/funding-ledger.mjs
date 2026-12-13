// Internal accounting projection. No wallet, bank, payment or token authority.
// Replay only records whose receipt/approval has been verified externally.
const freeze = Object.freeze;
export const FUND_BUDGET_BPS = freeze({
  presale: freeze({development:4000,liquidity:3000,security:1000,marketing:1000,reserve:1000}),
  investor: freeze({development:4000,team_compensation:2500,infrastructure:1000,security:1000,expansion:1000,legal:500}),
  grant: freeze({development:5000,infrastructure:1500,security:2000,documentation:1000,testing:500}),
});
const sourceFunds = freeze({"presale-release":"presale","investor-token":"investor","investor-equity":"investor","grant-tranche":"grant","hackathon-prize":"grant"});
const grantCategories = new Set([...Object.values(FUND_BUDGET_BPS).flatMap(Object.keys),"other_approved"]);
const idPattern = /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,159}$/;
const assetPattern = /^(fiat:[A-Z]{3}|chain:[a-z0-9_-]+:[a-zA-Z0-9._/-]+)$/;
const max = 9223372036854775807n;
function id(value, field) {
  if (typeof value !== "string" || !idPattern.test(value)) throw Error("invalid "+field);
  return value;
}
function amount(value) {
  if (typeof value !== "string" || !/^[1-9][0-9]{0,18}$/.test(value)) throw Error("invalid atomic amount");
  const n=BigInt(value);
  if(n>max) throw Error("atomic amount limit");
  return n;
}
function add(a,b) {
  if(a>max-b) throw Error("accounting overflow");
  return a+b;
}
function review(e) {
  id(e.approvedBy,"approver");
  id(e.verifiedBy,"verifier");
  if(e.approvedBy===e.verifiedBy) throw Error("independent approval required");
  id(e.evidence,"evidence reference");
}
function budgetPolicy(e,fund) {
  if(fund!=="grant"){
    if(e.budgetBps!==undefined) throw Error("fixed funding policy");
    return FUND_BUDGET_BPS[fund];
  }
  // Program-specific terms must be recorded even when using the baseline.
  id(e.terms,"grant terms");
  if(!e.budgetBps || typeof e.budgetBps!=="object" || Array.isArray(e.budgetBps)) throw Error("explicit grant budget required");
  let sum=0;
  for(const [k,v] of Object.entries(e.budgetBps)){
    if(!grantCategories.has(k)||!Number.isInteger(v)||v<1||v>10000) throw Error("invalid grant category");
    sum+=v;
  }
  if(sum!==10000) throw Error("grant budget must sum to 10000 bps");
  return e.budgetBps;
}
function bucket(account,category) {
  const b=account.buckets.get(category);
  if(!b) throw Error("category not approved");
  return b;
}
function available(b) { return b.allocated-b.spent-b.returned-b.reserved; }
function unique(set,key,message) {
  if(set.has(key)) throw Error(message);
  set.add(key);
}
function outputBucket(b){
  return Object.fromEntries(Object.entries({...b,available:available(b)}).map(([k,v])=>[k,v.toString()]));
}

// The journal belongs in private durable storage. This function does not
// authenticate an approver, verify a bank receipt, or persist an entry.
// Every monetary amount is an integer string in its own asset's base unit.
export function replayFundingJournal(events) {
  if(!Array.isArray(events)) throw Error("journal required");
  const accounts=new Map(), obligations=new Map(), eventIds=new Set(), movementRefs=new Set();
  let lastAt=0;
  for(const e of events){
    if(!e || typeof e!=="object") throw Error("invalid event");
    unique(eventIds,id(e.eventId,"event ID"),"duplicate event");
    if(!Number.isSafeInteger(e.at)||e.at<=0||e.at<lastAt) throw Error("invalid journal timestamp");
    lastAt=e.at;
    review(e);
    const accountId=id(e.accountId,"account ID");
    if(e.type==="receipt"){
      if(accounts.has(accountId)) throw Error("duplicate funding account");
      const fund=Object.hasOwn(sourceFunds,e.source)?sourceFunds[e.source]:null;
      if(!fund) throw Error("ineligible funding source");
      if(typeof e.asset!=="string"||!assetPattern.test(e.asset)||!Number.isInteger(e.decimals)||e.decimals<0||e.decimals>18) throw Error("invalid asset units");
      // Game Coin is not a financial asset. Chain receipts must identify
      // the actual network and denomination; no conversion is performed.
      if(e.asset.split(":").at(-1).toLowerCase()==="coin") throw Error("game Coin not accepted");
      if(e.source==="presale-release"&&(e.asset!=="chain:onyx-1:ugnot"||e.decimals!==6)) throw Error("presale receipt asset mismatch");
      if(e.source==="presale-release"&&e.testnet!==true) throw Error("testnet presale only");
      if(typeof e.testnet!=="boolean") throw Error("asset environment required");
      id(e.terms,"funding terms");
      unique(movementRefs,id(e.movementRef,"external movement reference"),"duplicate external movement");
      const received=amount(e.amount), policy=budgetPolicy(e,fund);
      const buckets=new Map(); let allocated=0n;
      for(const [category,bps] of Object.entries(policy)){
        const n=received*BigInt(bps)/10000n;
        buckets.set(category,{allocated:n,spent:0n,returned:0n,reserved:0n});
        allocated+=n;
      }
      // Rounding remains locked in a separate bucket; never founder income.
      buckets.set("rounding_reserve",{allocated:received-allocated,spent:0n,returned:0n,reserved:0n});
      accounts.set(accountId,{fund,source:e.source,asset:e.asset,decimals:e.decimals,testnet:e.testnet,terms:e.terms,received,buckets});
      continue;
    }
    const account=accounts.get(accountId);
    if(!account) throw Error("unknown funding account");
    if(e.type==="reserve"){
      const obligationId=id(e.obligationId,"obligation ID");
      if(obligations.has(obligationId)) throw Error("duplicate obligation");
      const b=bucket(account,e.category), n=amount(e.amount);
      if(e.category==="rounding_reserve"||n>available(b)) throw Error("budget unavailable");
      b.reserved=add(b.reserved,n);
      obligations.set(obligationId,{accountId,category:e.category,remaining:n});
    }else if(e.type==="settle"||e.type==="release"){
      const o=obligations.get(id(e.obligationId,"obligation ID")),n=amount(e.amount);
      if(!o||o.accountId!==accountId||n>o.remaining) throw Error("obligation unavailable");
      const b=bucket(account,o.category);
      if(e.type==="settle"){
        unique(movementRefs,id(e.movementRef,"external movement reference"),"duplicate external movement");
        b.spent=add(b.spent,n);
      }
      b.reserved-=n;
      o.remaining-=n;
    }else if(e.type==="return"){
      // One confirmed return movement can draw from multiple unspent
      // categories of the same receipt, never committed obligations.
      if(!Array.isArray(e.parts)||e.parts.length===0||e.parts.length>grantCategories.size+1) throw Error("return allocation required");
      const seen=new Set(); let sum=0n;
      for(const part of e.parts){
        unique(seen,part.category,"duplicate return category");
        const b=bucket(account,part.category),n=amount(part.amount);
        if(n>available(b)) throw Error("return exceeds available budget");
        sum=add(sum,n);
      }
      if(sum!==amount(e.amount)) throw Error("return amount mismatch");
      unique(movementRefs,id(e.movementRef,"external movement reference"),"duplicate external movement");
      for(const part of e.parts) bucket(account,part.category).returned+=amount(part.amount);
    }else throw Error("unknown funding event");
  }
  return Array.from(accounts,([accountId,a])=>{
    let spent=0n,returned=0n,reserved=0n;
    for(const b of a.buckets.values()){
      if(available(b)<0n) throw Error("negative category balance");
      spent+=b.spent;returned+=b.returned;reserved+=b.reserved;
    }
    if(spent+returned+reserved>a.received) throw Error("funding reconciliation failure");
    return {accountId,fund:a.fund,source:a.source,asset:a.asset,decimals:a.decimals,testnet:a.testnet,terms:a.terms,
      received:a.received.toString(),spent:spent.toString(),returned:returned.toString(),reserved:reserved.toString(),
      cashBalance:(a.received-spent-returned).toString(),available:(a.received-spent-returned-reserved).toString(),
      categories:Object.fromEntries(Array.from(a.buckets,([name,b])=>[name,outputBucket(b)]))};
  });
}

// Ecosystem operating receipts are not fundraising, player trading volume,
// or custody. Reuse the same atomic amounts, evidence and replay checks.
export const ECOSYSTEM_BUDGET_BPS=freeze({buyback_burn:6000,development_operations:2000,liquidity:1000,community:1000});
const ecosystemSources=new Set(["platform-pack-sale","platform-premium-sale","platform-market-fee","platform-customization","platform-upgrade","platform-event"]);
const deductionsKeys=["refunds","liabilities","taxes","essentialCosts","minimumReserve"];
function nonnegative(value){
  return value==="0"?0n:amount(value);
}
function ecosystemAsset(e){
  if(typeof e.asset!=="string"||!assetPattern.test(e.asset)||!Number.isInteger(e.decimals)||e.decimals<0||e.decimals>18)throw Error("invalid asset units");
  if(e.asset.split(":").at(-1).toLowerCase()==="coin")throw Error("game Coin not accepted");
  if(e.testnet!==false)throw Error("realized non-testnet revenue required");
}
function inside(receipt,period){return receipt.receivedAt>=period.start&&receipt.receivedAt<period.end;}
function stringifyAmounts(o){return Object.fromEntries(Object.entries(o).map(([k,v])=>[k,v.toString()]));}

// Separate, private accounting projection, not a trade, treasury or burn
// executor. Both complete journals must be supplied for global deduplication.
// The canonical asset is externally reconciled, never inferred from a ticker.
// No execution authority is returned, even when a budget has been calculated.
export function replayEcosystemJournal(fundingEvents,events,{canonicalGrowAsset=null}={}){
  replayFundingJournal(fundingEvents);
  if(!Array.isArray(events))throw Error("ecosystem journal required");
  if(canonicalGrowAsset!==null&&(typeof canonicalGrowAsset!=="string"||!/^chain:[a-z0-9_-]+:[a-zA-Z0-9._/-]+$/.test(canonicalGrowAsset)||canonicalGrowAsset.split(":").at(-1).toLowerCase()==="coin"))throw Error("invalid canonical GROW asset");
  const eventIds=new Set(fundingEvents.map(e=>e.eventId));
  const movementRefs=new Set(fundingEvents.filter(e=>e.type==="receipt"||e.type==="settle"||e.type==="return").map(e=>e.movementRef));
  const receipts=new Map(),accounts=new Map(),closes=new Set(),results=[];
  let lastAt=0;
  for(const e of events){
    if(!e||typeof e!=="object")throw Error("invalid ecosystem event");
    unique(eventIds,id(e.eventId,"event ID"),"duplicate event");
    if(!Number.isSafeInteger(e.at)||e.at<=0||e.at<lastAt)throw Error("invalid journal timestamp");
    lastAt=e.at;review(e);ecosystemAsset(e);
    const custody=id(e.custodyAccount,"custody account");
    // The same custody account may hold multiple assets; never net currencies.
    const key=JSON.stringify([custody,e.asset]);
    let account=accounts.get(key);
    if(!account){account={decimals:e.decimals,receipts:[],periods:[]};accounts.set(key,account);}
    if(account.decimals!==e.decimals)throw Error("asset decimal mismatch");
    if(e.type==="receipt"){
      if(!ecosystemSources.has(e.source)||e.platformOwned!==true||e.unrestricted!==true||e.settled!==true)throw Error("ineligible ecosystem revenue");
      id(e.terms,"revenue terms");
      if(!Number.isSafeInteger(e.receivedAt)||e.receivedAt<=0||e.receivedAt>e.at)throw Error("invalid receipt timestamp");
      const receipt={eventId:e.eventId,receivedAt:e.receivedAt,amount:amount(e.amount),closed:false};
      if(account.periods.some(p=>inside(receipt,p)))throw Error("receipt in closed period");
      unique(movementRefs,id(e.movementRef,"external movement reference"),"duplicate external movement");
      receipts.set(e.eventId,receipt);account.receipts.push(receipt);
      continue;
    }
    if(e.type!=="close")throw Error("unknown ecosystem event");
    unique(closes,id(e.reconciliationRef,"reconciliation reference"),"duplicate reconciliation");
    const start=e.periodStart,end=e.periodEnd;
    if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<=0||end<=start||end>e.at)throw Error("invalid closed period");
    if(account.periods.some(p=>start<p.end&&p.start<end))throw Error("overlapping closed period");
    const period={start,end};
    const eligible=account.receipts.filter(r=>!r.closed&&inside(r,period));
    if(!Array.isArray(e.receiptIds)||e.receiptIds.length!==eligible.length||eligible.length===0)throw Error("complete receipt reconciliation required");
    const included=new Set();
    for(const ref of e.receiptIds)unique(included,id(ref,"receipt ID"),"duplicate receipt");
    if(eligible.some(r=>!included.has(r.eventId)))throw Error("receipt scope mismatch");
    if(!e.deductions||typeof e.deductions!=="object"||Array.isArray(e.deductions)||Object.keys(e.deductions).length!==deductionsKeys.length||deductionsKeys.some(k=>!Object.hasOwn(e.deductions,k)))throw Error("complete surplus deductions required");
    const deductions=Object.fromEntries(deductionsKeys.map(k=>[k,nonnegative(e.deductions[k])]));
    const gross=eligible.reduce((n,r)=>add(n,r.amount),0n);
    const costs=Object.values(deductions).reduce(add,0n);
    const net=gross>costs?gross-costs:0n;
    const deficit=costs>gross?costs-gross:0n;
    const budgets=Object.fromEntries(Object.entries(ECOSYSTEM_BUDGET_BPS).map(([k,bps])=>[k,net*BigInt(bps)/10000n]));
    const remainder=net-Object.values(budgets).reduce(add,0n);
    // These are earmarks, NOT payments. Rounding is retained, not founder income.
    const mode=canonicalGrowAsset===null?"identity-unverified":e.asset===canonicalGrowAsset?"direct-burn":"market-buyback-burn";
    results.push({accountId:custody,asset:e.asset,decimals:e.decimals,periodStart:start,periodEnd:end,
      ...stringifyAmounts({gross,deducted:costs,netSurplus:net,deficit,roundingReserve:remainder,directFounder:0n}),
      deductions:stringifyAmounts(deductions),budgets:stringifyAmounts(budgets),burnMode:mode,executionAuthorized:false});
    for(const r of eligible)r.closed=true;
    account.periods.push(period);
  }
  return {closedPeriods:results,unclosedReceipts:[...receipts.values()].filter(r=>!r.closed).length,executionAuthorized:false};
}
