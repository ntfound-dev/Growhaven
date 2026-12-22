import {STELLAR_TESTNET as network} from './networks.mjs';
import {createVerifiedGrantReader} from './session-grant-reader.mjs';
import {createRecoverySession} from './session-signer.mjs';
import {ownerJournalKey,readOwnerJournal,positiveInteger,expiredWithoutInclusion} from './owner-journal.mjs';

// Isolated owner lifecycle for an already deployed, reviewed C-account.
// No automatic account creation, migration, sponsor or production export.
const fail=m=>{throw Error(m);};
const hex=b=>Array.from(b,v=>v.toString(16).padStart(2,'0')).join('');

export function createSessionOwnerLifecycle({sdk,wallet,owner,account,policy,verifier,
  server,storage=globalThis.localStorage,locks=globalThis.navigator?.locks}={}){
  if(!sdk?.StrKey.isValidEd25519PublicKey(owner)||!storage||typeof locks?.request!=='function'||
    typeof wallet?.signTransaction!=='function')fail('Owner session dependencies unavailable');
  const rpc=server??new sdk.rpc.Server(network.rpcUrl);
  const reader=createVerifiedGrantReader({sdk,wallet,policy,server:rpc});
  const identity={owner,account,verifier};
  const manualKey=ownerJournalKey(owner);
  let session=null,busy=false,revision=0;
  const stop=()=>{revision++;session?.stop();session=null;};
  const anyPending=()=>readOwnerJournal(storage,owner,account);
  function ownPending(){
    const row=anyPending();
    return row?.record.kind==='session'&&row.record.account===account?row:null;
  }
  function pending(){return ownPending()?.record??null;}
  async function exclusive(fn){
    if(busy)fail('Owner session request in progress');
    busy=true;
    try{return await locks.request(manualKey,{mode:'exclusive',ifAvailable:true},lock=>{
      if(!lock)fail('Another wallet request in progress');
      return fn();
    });}finally{busy=false;}
  }
  async function ownerCheck(){
    const [a,n]=await Promise.all([wallet.getAddress(),wallet.getNetworkDetails()]);
    if(a?.error||n?.error||a?.address!==owner||n?.networkPassphrase!==network.networkPassphrase)
      fail('Wallet owner or network changed');
  }
  async function submit(method,params,initial,{confirm,maxFeeStroops}){
    const token=revision;
    const checkRevision=()=>{if(token!==revision)fail('Session request stopped');};
    if(anyPending())fail('Resolve previous wallet transaction first');
    if(typeof confirm!=='function'||typeof maxFeeStroops!=='bigint'||maxFeeStroops<=0n)
      fail('Explicit fee limit and approval required');
    const source=await rpc.getAccount(owner);
    const tx=new sdk.TransactionBuilder(source,{fee:'100',networkPassphrase:network.networkPassphrase})
      .addOperation(new sdk.Contract(account).call(method,...params)).setTimeout(90).build();
    const sim=await rpc.simulateTransaction(tx);
    if(!sdk.rpc.Api.isSimulationSuccess(sim)||sdk.rpc.Api.isSimulationRestore(sim)||!sim.result||
      !Array.isArray(sim.result.auth)||sim.result.auth.length!==1||
      sim.result.auth[0].credentials.type!=='sorobanCredentialsSourceAccount')
      fail('Unexpected owner authorization or simulation');
    const prepared=sdk.rpc.assembleTransaction(tx,sim).build(),fee=BigInt(prepared.fee);
    if(fee<=0n||fee>maxFeeStroops)fail('Owner transaction exceeds approved fee limit');
    checkRevision();
    const details=method==='grant'?session.request():identity;
    if(await confirm(Object.freeze({...details,method,network:'testnet',feeStroops:fee,
      ...(method==='grant'?{maxOperations:sdk.scValToNative(params[2])}:{rule:initial.rule})}))!==true)
      fail('Owner transaction cancelled');
    // Recheck on-chain configuration and active rule before wallet approval.
    if((await reader.inspectAccount(identity)).rule!==initial.rule)fail('Active rule changed');
    checkRevision();
    const signed=await wallet.signTransaction(prepared.toXdr(),{networkPassphrase:network.networkPassphrase,address:owner});
    if(signed?.error||signed?.signerAddress!==owner||typeof signed.signedTxXdr!=='string')
      fail('Wallet signature rejected');
    const envelope=sdk.TransactionBuilder.fromXdr(signed.signedTxXdr,network.networkPassphrase),hash=hex(prepared.hash());
    if(!(envelope instanceof sdk.Transaction)||hex(envelope.hash())!==hash||envelope.source!==owner||
       !envelope.signatures.some(s=>sdk.Keypair.fromPublicKey(owner).verify(prepared.hash(),s.signature)))
      fail('Wallet returned a different or unsigned transaction');
    if((await reader.inspectAccount(identity)).rule!==initial.rule||anyPending())
      fail('Wallet or active rule changed');
    checkRevision();
    const row={kind:'session',world:network.contracts.world,method,hash,owner,account,rule:initial.rule,
      simulatedLedger:positiveInteger(sim.latestLedger),maxTime:positiveInteger(prepared.timeBounds?.maxTime)};
    // Persist before broadcast. Never resubmit after an uncertain response.
    storage.setItem(manualKey,JSON.stringify(row));
    const response=await rpc.sendTransaction(envelope);
    if(response.hash!==hash)fail('Unexpected submission hash; resolve receipt');
    return Object.freeze({...row,status:response.status});
  }
  return Object.freeze({
    pending,
    // Read-only status for the shared panel, including grants left behind by
    // reload or local key loss. No on-chain grant is assumed absent on error.
    inspect:()=>exclusive(async()=>{
      const token=revision;
      let state;
      try{state=await reader.inspectAccount(identity);}catch(error){stop();throw error;}
      if(token!==revision)fail('Session request stopped');
      if(state.rule===null){stop();return Object.freeze({rule:null,phase:'stopped'});}
      if(session?.status().phase==='active'){
        try{
          const grant=await reader(session.request());
          if(token!==revision||grant.rule!==session?.status().rule||grant.expires!==session?.status().expires)
            fail('Session grant changed');
          return Object.freeze({rule:grant.rule,phase:'active',expires:grant.expires,remaining:grant.remaining});
        }catch(e){stop();throw e;}
      }
      return Object.freeze({rule:state.rule,phase:'requires-revoke'});
    }),
    status:()=>session?.status()??Object.freeze({phase:'stopped'}),
    // Isolated direct-payer transport runs within this same owner lock.
    withRecoveryLock:fn=>exclusive(async()=>{
      if(typeof fn!=='function'||!session||session.status().phase!=='active'||anyPending())fail('Verified session unavailable');
      const current=session,token=revision;
      return fn(async(entry,action)=>{
        if(token!==revision||current!==session||anyPending())fail('Session stopped');
        const signed=await current.signRecovery(entry,action);
        if(token!==revision||current!==session)fail('Session stopped');
        return signed;
      });
    }),
    signRecovery:(entry,action)=>exclusive(async()=>{
      if(!session||session.status().phase!=='active'||anyPending())
        fail('Verified session unavailable');
      const current=session,token=revision;
      const signed=await current.signRecovery(entry,action);
      if(token!==revision||current!==session)fail('Session request stopped');
      return signed;
    }),
    start:(minutes,maxOperations,options={})=>exclusive(async()=>{
      if(![20,30,60].includes(minutes)||!Number.isSafeInteger(maxOperations)||maxOperations<1||maxOperations>60)
        fail('Invalid session limits');
      if(session||anyPending())fail('Resolve existing session or transaction first');
      const token=revision;
      const initial=await reader.inspectAccount(identity);
      if(token!==revision)fail('Session request stopped');
      if(initial.rule!==null)fail('Revoke existing on-chain session first');
      session=createRecoverySession({sdk,...identity,minutes,readVerifiedState:reader});
      try{
        const v=sdk.xdr.ScVal;
        return await submit('grant',[v.scvBytes(sdk.StrKey.decodeEd25519PublicKey(session.request().publicKey)),
          v.scvU32(minutes),v.scvU32(maxOperations)],initial,options);
      }catch(e){stop();throw e;}
    }),
    end:(options={})=>{
      // Stop local signing immediately, even if the wallet rejects revocation.
      stop();
      return exclusive(async()=>{
        if(anyPending())fail('Resolve previous wallet transaction first');
        const initial=await reader.inspectAccount(identity);
        if(initial.rule===null)return Object.freeze({status:'NO_ACTIVE_GRANT'});
        return submit('end_session',[],initial,options);
      });
    },
    stop,
    receipt:()=>exclusive(async()=>{
      const slot=ownPending();if(!slot)fail('No pending owner transaction');
      const row=slot.record;
      await ownerCheck();
      if((await rpc.getNetwork()).passphrase!==network.networkPassphrase)fail('Wrong RPC network');
      const r=await rpc.getTransaction(row.hash);
      if(r.txHash!==row.hash||!['SUCCESS','FAILED','NOT_FOUND'].includes(r.status))fail('Unexpected receipt');
      if(r.status==='NOT_FOUND'){
        if(!expiredWithoutInclusion(row,r))return Object.freeze({...row,status:'pending'});
        await ownerCheck();
        stop();storage.removeItem(slot.key);
        return Object.freeze({...row,status:'EXPIRED'});
      }
      await ownerCheck();
      if(r.status==='FAILED'){
        stop();storage.removeItem(slot.key);
        return Object.freeze({...row,status:'FAILED'});
      }
      // A confirmed receipt is not alone proof that an active grant is usable.
      // Leave the journal intact if the RPC verification itself fails.
      if(row.method==='end_session'){
        if((await reader.inspectAccount(identity)).rule!==null)fail('Revocation state not confirmed');
        storage.removeItem(slot.key);
        return Object.freeze({...row,status:'REVOKED'});
      }
      if(!session){
        storage.removeItem(slot.key);
        return Object.freeze({...row,status:'REQUIRES_REVOKE'});
      }
      const current=session;
      try{await current.activate();}catch(e){stop();throw e;}
      if(session!==current)fail('Session request stopped');
      storage.removeItem(slot.key);
      return Object.freeze({...row,status:'ACTIVE',...session.status()});
    })
  });
}
