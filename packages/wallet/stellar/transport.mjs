import {readMarketPage} from './market-page.mjs';
import {readUsernameOwner,readVisitAllowed} from './visit-lookup.mjs';
import {stellarChatMessage} from '../../../app/chain/stellar-chat-message.mjs';
import {STELLAR_TESTNET as network} from './networks.mjs';
import {encodeCommand,encodeRead} from './codec.mjs';
import {normalizeStellarResult} from './routes.mjs';

import {ownerJournalKey,readOwnerJournal,positiveInteger,expiredWithoutInclusion} from './owner-journal.mjs';
export {expiredWithoutInclusion} from './owner-journal.mjs';
const fail=message=>{throw new Error(message);};
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');

// An explicit SEP-43-compatible provider is supplied by the integration layer.
// No private key, auto-sign, fee bump, third-party auth, or implicit network switch.
export function createStellarTransport({sdk,wallet,storage=globalThis.localStorage,server,locks,requireSharedLock=false}={}){
  if(!sdk||!wallet||!storage)fail('Stellar transport dependencies unavailable');
  const rpc=server??new sdk.rpc.Server(network.rpcUrl);
  let account=null,busy=false;
  const key=ownerJournalKey;
  function pending(address){return readOwnerJournal(storage,address)?.record??null;}
  async function identity(){
    const [a,n,r]=await Promise.all([wallet.getAddress(),wallet.getNetworkDetails(),rpc.getNetwork()]);
    if(a?.error||n?.error||!sdk.StrKey.isValidEd25519PublicKey(a?.address??'')||
       n?.networkPassphrase!==network.networkPassphrase||r?.passphrase!==network.networkPassphrase)
      fail('Connect a Stellar Testnet wallet');
    return a.address;
  }
  async function check(expected){
    if(!account||expected!==account||await identity()!==expected)fail('Wallet account or network changed');
  }
  async function run(fn){
    if(busy)fail('Stellar wallet request in progress');
    busy=true;try{return await fn();}finally{busy=false;}
  }
  // A single journal per account/world is shared by tabs. Hold the browser
  // lock across approval, signing, submission and receipt to avoid journal races.
  async function withJournalLock(fn){
    const a=account;
    if(!a)fail('Connect Stellar Testnet wallet');
    if(typeof locks?.request!=='function'){
      if(requireSharedLock)fail('This browser does not support safe shared wallet locking');
      return fn();
    }
    return locks.request(key(a),{mode:'exclusive',ifAvailable:true},lock=>{
      if(!lock)fail('Another tab has a Stellar wallet request in progress');
      return fn();
    });
  }
  async function build(address,call){
    const source=await rpc.getAccount(address);
    return new sdk.TransactionBuilder(source,{fee:'100',networkPassphrase:network.networkPassphrase})
      .addOperation(new sdk.Contract(call.contract).call(call.method,...call.parameters)).setTimeout(300).build();
  }
  async function simulate(tx){
    const sim=await rpc.simulateTransaction(tx);
    if(!sdk.rpc.Api.isSimulationSuccess(sim)||sdk.rpc.Api.isSimulationRestore(sim)||!sim.result)
      fail('Stellar simulation failed or state requires restoration');
    return sim;
  }
  return Object.freeze({
    // A tab-local hint never substitutes for a fresh provider and RPC check.
    resume:expected=>run(async()=>{
      account=null;
      const address=await identity();
      if(address!==expected)fail('Wallet account changed');
      pending(address);account=address;return address;
    }),
    connect:()=>run(async()=>{
      account=null;
      const access=await wallet.requestAccess();
      if(access?.error)fail('Wallet connection rejected');
      const address=await identity();
      if(access?.address!==address)fail('Wallet account changed');
      pending(address);account=address;return address;
    }),
    disconnect:()=>{if(busy)fail('Wallet request in progress');account=null;},
    account:()=>account,
    pending:()=>account?pending(account):null,
    read:(operation,args=[],options={})=>run(async()=>{
      const a=account;await check(a);
      const sim=await simulate(await build(a,encodeRead(sdk,operation,args)));
      await check(a);
      const value=normalizeStellarResult(operation,sdk.scValToNative(sim.result.retval));
      return options.withLedger===true?{value,ledger:positiveInteger(sim.latestLedger)}:value;
    }),
    marketPage:(kind,before=null)=>run(async()=>{const a=account;await check(a);const result=await readMarketPage(sdk,rpc,kind,before);await check(a);return result;}),
    lookupUsername:username=>run(async()=>{const a=account;await check(a);const result=await readUsernameOwner(sdk,rpc,username);await check(a);return result;}),
    visitAllowed:owner=>run(async()=>{const a=account;await check(a);const result=await readVisitAllowed(sdk,rpc,owner);await check(a);return result;}),
    // Read-only bounded discovery. Event IDs are hints; current records are
    // simulated against the deployed Commerce contract before display or use.
    discoverTrades:(kind)=>run(async()=>{
      if(!['order','barter'].includes(kind))fail('Unsupported market event kind');
      const a=account;await check(a);
      const latest=await rpc.getLatestLedger(),start=Math.max(1,latest.sequence-720);
      if(!Number.isSafeInteger(latest.sequence)||latest.sequence<1)fail('Invalid latest ledger');
      const filters=[{type:'contract',contractIds:[network.contracts.commerce],topics:[[sdk.xdr.ScVal.scvSymbol('market_changed').toXdr('base64'),'*',sdk.xdr.ScVal.scvSymbol(kind).toXdr('base64')]]}];
      const ids=new Set();let cursor=null,truncated=false;
      for(let page=0;page<3;page++){
        const result=await rpc.getEvents({...cursor?{cursor}:{startLedger:start},filters,limit:50});
        if(!Array.isArray(result.events))fail('Invalid market events');
        for(const event of result.events){
          if(event.contractId?.contractId()!==network.contracts.commerce||event.topic?.length!==3)continue;
          const [name,id,k]=event.topic.map(v=>sdk.scValToNative(v));
          if(name==='market_changed'&&k===kind&&Number.isSafeInteger(id)&&id>0&&id<=4294967295)ids.add(id);
        }
        if(result.events.length<50)break;
        if(!result.cursor||result.cursor===cursor){truncated=true;break;}
        cursor=result.cursor;if(page===2)truncated=true;
      }
      const candidates=[...ids].sort((a,b)=>b-a);const records=[];let skipped=0;
      for(const id of candidates.slice(0,12)){
        try{const sim=await simulate(await build(a,encodeRead(sdk,kind,[id]))),r=sdk.scValToNative(sim.result.retval);if(r?.id===id&&['Open','Accepted'].includes(r.status?.[0]))records.push(r);}
        catch{skipped++;}
      }
      await check(a);
      return {records,startLedger:start,latestLedger:latest.sequence,truncated:truncated||candidates.length>12,skipped};
    }),
    // Sign a locally reconstructed SEP-53 challenge, never arbitrary server text.
    signChat:challenge=>run(async()=>{
      const a=account;await check(a);
      if(challenge?.account!==a||typeof wallet.signMessage!=='function'||pending(a))fail('Wallet message signing unavailable');
      const message=stellarChatMessage(challenge),signed=await wallet.signMessage(message,{networkPassphrase:network.networkPassphrase,address:a});
      await check(a);
      if(signed?.error||signed?.signerAddress!==a||typeof signed.signedMessage!=='string'||!(/^[0-9a-fA-F]{128}$|^[A-Za-z0-9+/]{86}==$/.test(signed.signedMessage)))fail('Chat signature rejected');
      return signed.signedMessage;
    }),
    submit:(operation,args=[],{confirm,maxFeeStroops}={})=>run(()=>withJournalLock(async()=>{
      const a=account;await check(a);
      if(pending(a))fail('Resolve previous Stellar transaction first');
      if(typeof confirm!=='function'||typeof maxFeeStroops!=='bigint'||maxFeeStroops<=0n)
        fail('Explicit fee limit and approval required');
      const spend={buy_grow_commodity:4,create_grow_order:2,buy_grow_cafe:3,buy_grow_repair:3,buy_grow_nft:2,stake_grow:0};
      if(Object.hasOwn(spend,operation)&&network.contracts.grow){
        const latest=await rpc.getLatestLedger();
        const expiry=positiveInteger(latest.sequence)+17280;
        const approveTx=await build(a,encodeCommand(sdk,a,'grow_approve',[args[spend[operation]],expiry]));
        const approveSim=await simulate(approveTx);
        if(!Array.isArray(approveSim.result.auth)||approveSim.result.auth.some(entry=>entry?.credentials?.type!=='sorobanCredentialsSourceAccount'))
          fail('Additional Soroban authorization is not supported');
        const approvePrepared=sdk.rpc.assembleTransaction(approveTx,approveSim).build();
        const approveFee=BigInt(approvePrepared.fee);
        if(approveFee>maxFeeStroops)fail('Stellar transaction exceeds approved fee limit');
        if(await confirm({operation:'grow_approve',account:a,network:'testnet',feeStroops:approveFee})!==true)fail('Transaction cancelled');
        await check(a);
        if(pending(a))fail('Resolve previous Stellar transaction first');
        const approveSigned=await wallet.signTransaction(approvePrepared.toXdr(),{networkPassphrase:network.networkPassphrase,address:a});
        if(approveSigned?.error||typeof approveSigned?.signedTxXdr!=='string'||approveSigned.signerAddress!==a)fail('Wallet signature rejected');
        const approveEnvelope=sdk.TransactionBuilder.fromXdr(approveSigned.signedTxXdr,network.networkPassphrase);
        const approveHash=hex(approvePrepared.hash());
        if(!(approveEnvelope instanceof sdk.Transaction)||hex(approveEnvelope.hash())!==approveHash||approveEnvelope.source!==a)
          fail('Wallet returned a different or unsigned transaction');
        storage.setItem(key(a),JSON.stringify({hash:approveHash,account:a,world:network.contracts.world,operation:'grow_approve',simulatedLedger:positiveInteger(approveSim.latestLedger),maxTime:positiveInteger(approvePrepared.timeBounds?.maxTime)}));
        const approveResponse=await rpc.sendTransaction(approveEnvelope);
        if(approveResponse.hash!==approveHash)fail('Unexpected submission hash; resolve pending receipt');
        for(let i=0;i<20;i++){
          const receipt=await rpc.getTransaction(approveHash);
          if(receipt.status==='SUCCESS'){storage.removeItem(key(a));break;}
          if(receipt.status==='FAILED'){storage.removeItem(key(a));fail('GROW approval failed');}
          await new Promise(r=>setTimeout(r,1500));
          if(i===19)fail('GROW approval is still pending');
        }
        await check(a);
      }
      const tx=await build(a,encodeCommand(sdk,a,operation,args));
      const sim=await simulate(tx);
      // Core smoke uses a source-account authorization; other signers need an
      // explicitly reviewed auth-entry signing workflow, not an envelope shortcut.
      if(!Array.isArray(sim.result.auth)||sim.result.auth.some(entry=>entry?.credentials?.type!=='sorobanCredentialsSourceAccount'))
        fail('Additional Soroban authorization is not supported');
      const prepared=sdk.rpc.assembleTransaction(tx,sim).build();
      const fee=BigInt(prepared.fee);
      if(fee>maxFeeStroops)fail('Stellar transaction exceeds approved fee limit');
      if(await confirm({operation,account:a,network:'testnet',feeStroops:fee})!==true)fail('Transaction cancelled');
      await check(a);
      if(pending(a))fail('Resolve previous Stellar transaction first');
      const signed=await wallet.signTransaction(prepared.toXdr(),{networkPassphrase:network.networkPassphrase,address:a});
      if(signed?.error||typeof signed?.signedTxXdr!=='string'||signed.signerAddress!==a)fail('Wallet signature rejected');
      const envelope=sdk.TransactionBuilder.fromXdr(signed.signedTxXdr,network.networkPassphrase);
      const hash=hex(prepared.hash());
      if(!(envelope instanceof sdk.Transaction)||hex(envelope.hash())!==hash||envelope.source!==a||
        !envelope.signatures.some(s=>sdk.Keypair.fromPublicKey(a).verify(prepared.hash(),s.signature)))
        fail('Wallet returned a different or unsigned transaction');
      await check(a);
      if(pending(a))fail('Resolve previous Stellar transaction first');
      // Persist the hash BEFORE submitting: a lost RPC response cannot cause automatic resubmission.
      const record={hash,account:a,world:network.contracts.world,operation,simulatedLedger:positiveInteger(sim.latestLedger),maxTime:positiveInteger(prepared.timeBounds?.maxTime)};
      storage.setItem(key(a),JSON.stringify(record));
      const response=await rpc.sendTransaction(envelope);
      if(response.hash!==hash)fail('Unexpected submission hash; resolve pending receipt');
      return {...record,status:response.status};
    })),
    receipt:()=>run(()=>withJournalLock(async()=>{
      const a=account;await check(a);
      const item=pending(a);if(!item)fail('No pending Stellar transaction');
      if(['session','player-recovery','player-fee'].includes(item.kind))fail('Resolve the previous auto-sign transaction in the session panel');
      const response=await rpc.getTransaction(item.hash);
      if(response.txHash!==item.hash)fail('Unexpected transaction receipt');
      if(!['SUCCESS','FAILED','NOT_FOUND'].includes(response.status))fail('Unknown transaction status');
      if(response.status==='NOT_FOUND'){
        if(!expiredWithoutInclusion(item,response))return {...item,status:'pending'};
        await check(a);
        storage.removeItem(key(a));
        return {...item,status:'EXPIRED',ledger:response.latestLedger};
      }
      // Confirm network and identity before clearing; no retry of the original write.
      await check(a);
      let result;
      if(response.status==='SUCCESS'&&response.returnValue!==undefined)
        result=normalizeStellarResult(item.operation,sdk.scValToNative(response.returnValue));
      storage.removeItem(key(a));
      return {...item,status:response.status,ledger:response.ledger,result};
    }))
  });
}
