import * as sdk from '@stellar/stellar-sdk';
import {isConnected,requestAccess,getAddress,getNetworkDetails,signTransaction,signMessage,signAuthEntry} from '@stellar/varial-sdk';
import {createStellarTransport} from './transport.mjs';
import {STELLAR_TESTNET} from './networks.mjs';
import {createPublicStellarSession,sessionConfigured} from './public-session.mjs';

// Explicit provider boundary. No private keys, Gno session or injected arbitrary global.
// The optional provider/server parameters are used by the browser acceptance fixture.
export function createStellarBrowserWallet({provider={isConnected,requestAccess,getAddress,getNetworkDetails,signTransaction,signMessage},server,storage=globalThis.localStorage,locks=globalThis.navigator?.locks}={}){
  const wallet={
    async requestAccess(){
      const connected=await provider.isConnected();
      if(connected?.error||connected?.isConnected!==true)throw Error('Open Growhaven in a Stellar-compatible wallet browser or install Varial');
      return provider.requestAccess();
    },
    getAddress:()=>provider.getAddress(),
    getNetworkDetails:()=>provider.getNetworkDetails(),
    signTransaction:(xdr,options)=>provider.signTransaction(xdr,options),
    signMessage:(message,options)=>provider.signMessage(message,options),
    signAuthEntry:(xdr,options)=>provider.signAuthEntry?.(xdr,options)
  };
  const transport=createStellarTransport({sdk,wallet,server,storage,locks,requireSharedLock:true});
  return Object.freeze({
    ...transport,
    stellarSession(){
      const owner=transport.account();
      if(!owner||!sessionConfigured())return null;
      return createPublicStellarSession({sdk,wallet,owner,storage,locks,server});
    }
  });
}
export {STELLAR_TESTNET};

// The public board only reads contract storage. No wallet access is requested.
import {readMarketPage} from './market-page.mjs';
export function readPublicOrders(){
 return readMarketPage(sdk,new sdk.rpc.Server(STELLAR_TESTNET.rpcUrl),'order');
}
import {readUsernameOwner,readVisitAllowed} from './visit-lookup.mjs';
export function readPublicUsernameOwner(username){
 return readUsernameOwner(sdk,new sdk.rpc.Server(STELLAR_TESTNET.rpcUrl),username);
}
export function readPublicVisitAllowed(owner){
 return readVisitAllowed(sdk,new sdk.rpc.Server(STELLAR_TESTNET.rpcUrl),owner);
}

// Explicit opt-in for provisioned Smart Account players only.
import {createPlayerSession} from './player-session.mjs';
export function createStellarPlayerSession(options){
 return createPlayerSession({wallet:{getAddress,getNetworkDetails,signTransaction},...options,sdk});
}
