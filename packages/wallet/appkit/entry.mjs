import {createAppKit} from '@reown/appkit';
import {AdenaAdapter} from '../gno/adena-adapter.mjs';
import {GNO_ONYX} from '../gno/networks.mjs';
import {isGnoAddress} from '../gno/validation.mjs';
export async function createGrowhavenWalletManager({projectId,onConnectionProgress}={}){
 if(typeof projectId!=='string'||! /^[a-fA-F0-9]{32}$/.test(projectId))throw Error('Wallet connection is not configured');
 const adapter=new AdenaAdapter({onConnectionProgress});
 const appkit=createAppKit({projectId,networks:[GNO_ONYX],adapters:[adapter],features:{analytics:false,reownAuthentication:false,email:false,socials:false,swaps:false,onramp:false,send:false},metadata:{name:'Growhaven',description:'Connect your Onyx wallet to Growhaven',url:location.origin,icons:[]}});
 if(appkit.ready)await appkit.ready();
 return Object.freeze({
  open:()=>appkit.open({view:'Connect'}),
  account:()=>appkit.getCaipAddress('gno')??null,
  balance:()=>adapter.getBalance(),
  disconnect:()=>appkit.disconnect('gno'),
  subscribe:callback=>appkit.subscribeAccount(callback,'gno')
 });
}
// The modal is a connection UI, not proof of player identity or permission to spend.
// Re-read the real wallet and RPC through the existing Growhaven adapter. No second approval.
export async function resumeGrowhavenWallet(api,manager){
 const caip=manager.account();
 const match=/^gno:onyx-1:(g1[0-9a-z]{38})$/.exec(caip??'');
 if(!match||!isGnoAddress(match[1]))throw Error('Connect Adena on Onyx first');
 const scope=await api.resume();
 if(scope?.chainId!=='onyx-1'||scope.account!==match[1]||manager.account()!==caip)throw Error('Wallet account changed; reconnect');
 return scope;
}
