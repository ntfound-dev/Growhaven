import {STELLAR_TESTNET as network} from './networks.mjs';
import {createPlayerSession} from './player-session.mjs';

const KEY='growhaven.stellar.smart-account';
const fail=m=>{throw Error(m);};

export function sessionConfigured(){
  const s=network.session;
  return !!(s&&s.policy&&s.verifier&&s.accountWasmHash&&network.autoSignPublic===true);
}

export function readSmartAccount(storage,owner){
  try{
    const row=JSON.parse(storage.getItem(KEY)??'null');
    if(!row||row.owner!==owner||row.world!==network.contracts.world||typeof row.account!=='string')return null;
    return row.account;
  }catch{return null;}
}

export function writeSmartAccount(storage,owner,account){
  storage.setItem(KEY,JSON.stringify({owner,account,world:network.contracts.world}));
}

// Public Testnet Auto-sign is recovery-only and requires a Smart Account whose
// owner is the connected G wallet. Classic G characters keep manual approval.
export function createPublicStellarSession({sdk,wallet,owner,storage,locks,server}={}){
  if(!sessionConfigured())return null;
  const account=readSmartAccount(storage,owner);
  if(!account||!sdk.StrKey.isValidContract(account))return null;
  const session=createPlayerSession({
    sdk,wallet,owner,account,storage,locks,server,
    policy:network.session.policy,verifier:network.session.verifier,
    activePlayer:()=>account
  });
  return Object.freeze({
    lifecycle:session.lifecycle,
    playerFeeReady:session.playerFeeReady,
    sponsorReady:false,
    account,
    fund:session.fund.bind(session),
    recover:session.recover.bind(session),
    refund:session.refund.bind(session)
  });
}

export async function enrollSmartAccount({sdk,wallet,owner,storage,server,confirm,maxFeeStroops}={}){
  if(!sessionConfigured())fail('Public Auto-sign is not configured');
  if(!sdk.StrKey.isValidEd25519PublicKey(owner))fail('Classic owner wallet required');
  if(readSmartAccount(storage,owner))fail('Smart Account already enrolled');
  if(typeof confirm!=='function'||typeof maxFeeStroops!=='bigint'||maxFeeStroops<=0n)fail('Explicit approval required');
  const rpc=server??new sdk.rpc.Server(network.rpcUrl);
  const source=await rpc.getAccount(owner);
  const salt=sdk.hash(new TextEncoder().encode('growhaven-v016-'+owner+'-'+network.contracts.world));
  const wasmHash=Uint8Array.from(network.session.accountWasmHash.match(/../g).map(b=>parseInt(b,16)));
  const tx=new sdk.TransactionBuilder(source,{fee:'100',networkPassphrase:network.networkPassphrase})
    .addOperation(sdk.Operation.createCustomContract({
      wasmHash,
      address:new sdk.Address(owner),
      salt,
      constructorArgs:[
        sdk.Address.fromString(owner).toScVal(),
        sdk.Address.fromString(network.session.policy).toScVal(),
        sdk.Address.fromString(network.session.verifier).toScVal(),
        sdk.Address.fromString(network.contracts.world).toScVal()
      ]
    }))
    .setTimeout(90).build();
  const sim=await rpc.simulateTransaction(tx);
  if(!sdk.rpc.Api.isSimulationSuccess(sim)||sdk.rpc.Api.isSimulationRestore(sim))fail('Smart Account simulation failed');
  const prepared=sdk.rpc.assembleTransaction(tx,sim).build();
  const fee=BigInt(prepared.fee);
  if(fee<=0n||fee>maxFeeStroops)fail('Smart Account fee exceeds approved limit');
  if(await confirm({method:'enroll_smart_account',network:'testnet',feeStroops:fee,owner})!==true)fail('Enrollment cancelled');
  const signed=await wallet.signTransaction(prepared.toXdr(),{networkPassphrase:network.networkPassphrase,address:owner});
  if(signed?.error||signed?.signerAddress!==owner||typeof signed.signedTxXdr!=='string')fail('Wallet signature rejected');
  const envelope=sdk.TransactionBuilder.fromXdr(signed.signedTxXdr,network.networkPassphrase);
  const sent=await rpc.sendTransaction(envelope);
  for(let i=0;i<20;i++){
    const receipt=await rpc.getTransaction(sent.hash);
    if(receipt.status==='SUCCESS'){
      const account=sdk.StrKey.encodeContract(sdk.hash(sdk.xdr.HashIdPreimage.envelopeTypeContractId(
        new sdk.xdr.HashIdPreimageContractId({
          networkId:sdk.hash(network.networkPassphrase),
          contractIdPreimage:sdk.xdr.ContractIdPreimage.contractIdPreimageFromAddress(
            new sdk.xdr.ContractIdPreimageFromAddress({address:sdk.Address.fromString(owner).toScAddress(),salt})
          )
        }).toXdr())));
      writeSmartAccount(storage,owner,account);
      return account;
    }
    if(receipt.status==='FAILED')fail('Smart Account deployment failed');
    await new Promise(r=>setTimeout(r,1500));
  }
  fail('Smart Account deployment is still pending');
}
