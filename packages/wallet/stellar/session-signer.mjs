import {STELLAR_TESTNET as network} from './networks.mjs';

// Experimental browser-side signer. Not exported by browser-entry.mjs and not
// connected to the production transport. A reviewed gateway must supply verified
// on-chain grant state and RPC freshness, never browser-controlled metadata.
const fail=message=>{throw new Error(message);};
const integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const same=(a,b)=>a.toXdr('base64')===b.toXdr('base64');

export function recoveryArgs(sdk,account,action){
  if(!sdk.StrKey.isValidContract(account)||!['Rest','Sleep','Drink'].includes(action))fail('Unsupported recovery');
  const v=sdk.xdr.ScVal;
  return [sdk.Address.fromString(account).toScVal(),v.scvU32(3073),v.scvVec([v.scvVec([v.scvSymbol(action)])])];
}

function inspectEntry(sdk,entry,account,action){
  if(entry.credentials.type!=='sorobanCredentialsAddressV2')fail('Address V2 required');
  const c=entry.credentials.value;
  if(!same(c.address,sdk.Address.fromString(account).toScAddress())||c.signature.type!=='scvVoid')fail('Wrong actor or existing signature');
  const root=entry.rootInvocation;
  if(root.subInvocations.length||root.function.type!=='sorobanAuthorizedFunctionTypeContractFn')fail('Unexpected authorization tree');
  const call=root.function.value;
  // Compare the complete canonical XDR structure; SDK symbols are binary
  // wrappers, not necessarily JavaScript strings.
  const expectedTarget=new sdk.xdr.InvokeContractArgs({
    contractAddress:sdk.Address.fromString(network.contracts.world).toScAddress(),
    functionName:'execute',args:call.args
  });
  if(!same(call,expectedTarget))fail('Wrong World invocation');
  const args=recoveryArgs(sdk,account,action);
  if(call.args.length!==args.length||args.some((a,i)=>!same(a,call.args[i])))fail('Wrong recovery arguments');
}

export function createRecoverySession({sdk,owner,account,verifier,minutes,readVerifiedState,computeAuthDigest}={}){
  if(!sdk?.authorizeEntry||!sdk.StrKey.isValidEd25519PublicKey(owner)||!sdk.StrKey.isValidContract(account)||
    !sdk.StrKey.isValidContract(verifier)||account===verifier||![20,30,60].includes(minutes)||typeof readVerifiedState!=='function'||(computeAuthDigest!==undefined&&typeof computeAuthDigest!=='function'))
    fail('Invalid session configuration');
  // Session secret lives only in the closure. Never return or persist it.
  let key=sdk.Keypair.random(),phase='awaiting-grant',rule=null,expires=null,busy=false,revision=0;
  const publicKey=key.publicKey(),signedNonces=new Set();
  let limit=0;
  const stop=()=>{revision++;key=null;phase='stopped';};
  function verified(state){
    if(!state||state.networkPassphrase!==network.networkPassphrase||state.world!==network.contracts.world||
      state.owner!==owner||state.account!==account||state.verifier!==verifier||state.publicKey!==publicKey||
      state.active!==true||!integer(state.rule,1,0xffffffff)||!integer(state.ledger,1,0xffffffff-30)||
      !integer(state.ledgerTime,0,Number.MAX_SAFE_INTEGER)||!integer(state.expires,1,Number.MAX_SAFE_INTEGER)||
      state.expires<=state.ledgerTime||state.expires-state.ledgerTime>minutes*60||
      !integer(state.remaining,1,60))
      fail('Session state is not verified or is inactive');
    return state;
  }
  async function exclusive(fn){
    if(busy||!key)fail('Session unavailable');
    busy=true;
    try{return await fn();}catch(e){stop();throw e;}finally{busy=false;}
  }
  async function current(token){
    const state=verified(await readVerifiedState({owner,account,verifier,publicKey}));
    if(!key||revision!==token)fail('Session stopped');
    return state;
  }
  return Object.freeze({
    // The adapter must request an explicit owner-signed on-chain grant, then
    // supply verified state. No wallet prompt or network writes are hidden here.
    request:()=>Object.freeze({owner,account,verifier,publicKey,minutes,network:'testnet'}),
    status:()=>Object.freeze({phase,rule,expires}),
    activate:()=>exclusive(async()=>{
      if(phase!=='awaiting-grant')fail('Grant already processed');
      const state=await current(revision);
      rule=state.rule;expires=state.expires;limit=state.remaining;phase='active';
    }),
    signRecovery:(entry,action)=>exclusive(async()=>{
      if(phase!=='active')fail('Session is not active');
      const token=revision,state=await current(token);
      if(state.rule!==rule||state.expires!==expires)fail('Grant changed');
      // Only a trusted, reviewed OZ 0.8 grant reader may enable the new format.
      // The reviewed grant reader supplies this marker only after matching pinned WASM.
      if(state.authFormat!=='oz-0.8')fail('Protocol 30 grant not verified');
      inspectEntry(sdk,entry,account,action);
      // A second RPC simulation must not re-use an authorization, even before inclusion.
      const nonce=entry.credentials.value.nonce.toString();
      if(signedNonces.has(nonce)||signedNonces.size>=limit)fail('Repeated nonce or session signing limit reached');
      signedNonces.add(nonce);
      const v=sdk.xdr.ScVal,x=sdk.xdr,ids=v.scvVec([v.scvU32(rule)]);
      const signed=await sdk.authorizeEntry(entry,async(_preimage,payload)=>{
        if(!key||revision!==token)fail('Session stopped');
        const localDigest=sdk.hash(v.scvMap([
          new x.ScMapEntry({key:v.scvSymbol("account"),val:sdk.Address.fromString(account).toScVal()}),
          new x.ScMapEntry({key:v.scvSymbol("context_rule_ids"),val:ids}),
          new x.ScMapEntry({key:v.scvSymbol("signature_payload"),val:v.scvBytes(payload)})
        ]).toXdr());
        // A separately installed Smart Account Kit may compute the same
        // account-bound digest. Never release a signature if the two disagree.
        const digest=computeAuthDigest===undefined?localDigest:
          computeAuthDigest(network.networkPassphrase,entry.toXdr('base64'),state.ledger+20,[rule],'preimage-v1');
        if(!(digest instanceof Uint8Array)||digest.length!==32||!digest.every((b,i)=>b===localDigest[i]))
          fail('Smart Account Kit authorization digest mismatch');
        const signer=v.scvVec([v.scvSymbol('External'),sdk.Address.fromString(verifier).toScVal(),v.scvBytes(key.rawPublicKey())]);
        const signature=v.scvMap([new x.ScMapEntry({key:signer,val:v.scvBytes(key.sign(digest))})]);
        return {signatureScVal:v.scvMap([
          new x.ScMapEntry({key:v.scvSymbol('context_rule_ids'),val:ids}),
          new x.ScMapEntry({key:v.scvSymbol('signers'),val:signature})
        ])};
      },state.ledger+20,network.networkPassphrase);
      if(!key||revision!==token)fail('Session stopped');
      // No transaction submission here. The fee payer must validate XDR,
      // enforce simulation, reserve fees and sign the exact final envelope.
      return signed;
    }),
    stop
  });
}
