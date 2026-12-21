// Disposable CI-only process using the exact browser signer and grant reader.
// Only public keys and signed authorization XDR cross the private stdin/stdout
// pipe. The ephemeral session secret never leaves createRecoverySession.
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {loadKitDigest} from './kit_digest.mjs';
import {createInterface} from 'node:readline';
import {createRecoverySession} from '../../packages/wallet/stellar/session-signer.mjs';
import {createVerifiedGrantReader} from '../../packages/wallet/stellar/session-grant-reader.mjs';
import {STELLAR_TESTNET as network} from '../../packages/wallet/stellar/networks.mjs';

const sdk=createRequire(resolve(process.env.STELLAR_SDK_DIR,'package.json'))('@stellar/stellar-sdk');
const computeAuthDigest=await loadKitDigest(process.env.STELLAR_SDK_DIR);
const lines=createInterface({input:process.stdin,crlfDelay:Infinity});
let session=null;
const reply=value=>process.stdout.write(JSON.stringify(value)+'\n');
try{
  for await(const line of lines){
    try{
      const cmd=JSON.parse(line);
      if(cmd.method==='init'&&!session){
        const {owner,account,policy,verifier}=cmd;
        // The owner is a disposable CLI identity. This facade is read-only;
        // it deliberately does not claim to exercise a physical Varial wallet.
        const wallet={getAddress:async()=>({address:owner}),
          getNetworkDetails:async()=>({networkPassphrase:network.networkPassphrase})};
        const reader=createVerifiedGrantReader({sdk,wallet,policy});
        session=createRecoverySession({sdk,owner,account,verifier,minutes:20,readVerifiedState:reader,computeAuthDigest});
        reply({publicKey:session.request().publicKey});
      }else if(cmd.method==='activate'&&session){
        await session.activate();reply({phase:session.status().phase});
      }else if(cmd.method==='sign'&&session&&typeof cmd.authorization==='string'&&cmd.authorization.length<=16384){
        const entry=sdk.xdr.SorobanAuthorizationEntry.fromXdr(cmd.authorization,'base64');
        const signed=await session.signRecovery(entry,cmd.action);
        reply({authorization:signed.toXdr('base64')});
      }else if(cmd.method==='stop'){
        session?.stop();reply({phase:'stopped'});break;
      }else throw Error('Unsupported signer request');
    }catch(error){
      session?.stop();
      // Error details are intentionally omitted from the protocol and CI logs.
      reply({error:'JavaScript signer rejected request'});
      break;
    }
  }
}finally{session?.stop();lines.close();}
