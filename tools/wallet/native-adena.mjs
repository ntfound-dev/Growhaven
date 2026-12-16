// Connection-only port of ntfound-dev/appkit-adapter-gno@73d358b72742596992c133e4cfbf863c853af4ca.
// Growhaven retains its own authenticated player, transaction and gameplay session APIs.
import {isAllowedChain} from './networks.mjs';
import {isGnoAddress,isSuccess} from './validation.mjs';
export function nativeWalletError(response,fallback='Adena request failed'){
 const type=typeof response?.type==='string'&&/^[A-Z0-9_]{1,64}$/.test(response.type)?response.type:'UNKNOWN';
 const code=Number.isSafeInteger(response?.code)?String(response.code):'unknown';
 const safe=value=>typeof value==='string'?value.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,240):'';
 const details=[...new Set([safe(response?.message),safe(response?.data?.error),safe(response?.data?.error?.message)].filter(Boolean))];
 const error=Error(fallback+' ['+type+' / '+code+']'+(details.length?' '+details.join(' — '):''));
 error.walletType=type;return error;
}
export async function readNative(operation,label,ms=20000){
 let timer;
 try{return await Promise.race([Promise.resolve().then(operation),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(label+' timed out. Check Adena and its network.')),ms);})]);}
 finally{clearTimeout(timer);}
}
export async function establishNative(wallet,chainId){
 if(!isAllowedChain(chainId)||typeof wallet?.AddEstablish!=='function')throw Error('Adena testnet connection unavailable');
 // Growhaven uses a single chain ID string, not a multichain array.
 const result=await wallet.AddEstablish('Growhaven',chainId);
 if(!isSuccess(result)&&!(result?.type==='ALREADY_CONNECTED'&&result.code===4001))throw nativeWalletError(result,'Adena connection rejected');
}
export async function readNativeNetwork(wallet,chainId){
 if(typeof wallet?.GetNetwork!=='function')throw Error('Adena network API unavailable');
 const response=await readNative(()=>wallet.GetNetwork(),'Network read');
 if(!isSuccess(response))throw nativeWalletError(response,'Network read failed');
 if(response.data?.chainId!==chainId)throw Error('Adena network mismatch; switch to '+chainId);
}
export async function readNativeAccount(wallet,chainId,{retryNotConnected=false,ensureCurrent=()=>{}}={}){
 if(!isAllowedChain(chainId)||typeof wallet?.GetAccount!=='function')throw Error('Adena testnet account unavailable');
 const read=async()=>{ensureCurrent();const r=await readNative(()=>wallet.GetAccount(),'Account read');ensureCurrent();return r;};
 let result=await read();
 if(retryNotConnected&&result?.type==='NOT_CONNECTED'){
  await new Promise(resolve=>setTimeout(resolve,400));result=await read();
 }
 if(!isSuccess(result))throw nativeWalletError(result,'Account read failed');
 if(!isGnoAddress(result.data?.address)||result.data.chainId!==chainId)throw Object.assign(Error('Invalid Adena account or network'),{walletType:'ACCOUNT_MISMATCH'});
 return result.data;
}
// Native network change follows Growhaven: validate selected network again, never
// treat an acknowledgement as proof of a switch. Only explicit UI actions call it.
export async function switchNative(wallet,chainId,ensureCurrent=()=>{}){
 if(!isAllowedChain(chainId)||typeof wallet?.SwitchNetwork!=='function')throw Error('Adena network switching unavailable');
 const current=await readNative(()=>wallet.GetNetwork(),'Network read');ensureCurrent();
 if(!isSuccess(current))throw nativeWalletError(current,'Cannot read Adena network');
 if(current.data?.chainId!==chainId){
  const response=await wallet.SwitchNetwork(chainId);ensureCurrent();
  if(!isSuccess(response)&&response?.type!=='REDUNDANT_CHANGE_REQUEST')throw nativeWalletError(response,'Network switch refused');
 }
 const confirmed=await readNative(()=>wallet.GetNetwork(),'Network read');ensureCurrent();
 if(!isSuccess(confirmed)||confirmed.data?.chainId!==chainId)throw Error('Adena network switch not confirmed');
}
