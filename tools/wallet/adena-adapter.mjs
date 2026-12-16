// Connection-only port of ntfound-dev/appkit-adapter-gno@73d358b72742596992c133e4cfbf863c853af4ca.
// Growhaven retains its own authenticated player, transaction and gameplay session APIs.
import './browser-buffer.mjs';
import {AdapterBlueprint} from '@reown/appkit-controllers';
import {AdenaWalletProvider} from '@adena-wallet/sdk';
import {isSuccess,formatGnot} from './validation.mjs';
import {isAllowedChain} from './networks.mjs';
import {establishNative,readNativeNetwork,readNativeAccount,switchNative} from './native-adena.mjs';
const ADENA_ICON = 'data:image/svg+xml,' + encodeURIComponent("<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 40 40\"><rect width=\"40\" height=\"40\" rx=\"9\" fill=\"#242b42\"/><g transform=\"translate(7 8)\"><path id=\"Vector\" d=\"M16.4261 1.81774C15.4345 0.0793599 13.2385 -0.516469 11.5213 0.486918C9.80415 1.4903 9.21602 3.71295 10.2077 5.45132L19.752 22.1823C20.7437 23.9207 22.9397 24.5165 24.6568 23.5131C26.374 22.5097 26.9622 20.2871 25.9705 18.5487L16.4261 1.81774Z\" fill=\"url(#paint0_linear_7878_1560)\"/><path id=\"Vector_2\" d=\"M19.9205 8.00837C16.705 6.30208 14.5538 8.64534 13.6135 10.066C13.4633 10.2903 13.3246 10.5222 13.1978 10.7608C13.131 10.8824 13.0948 10.9674 13.0814 10.9963C13.0681 11.0253 13.0814 10.9963 13.0814 11.006L11.838 13.1794L6.70011 22.1837C6.22415 23.0181 5.44016 23.627 4.52061 23.8764C3.60107 24.1258 2.62129 23.9953 1.79682 23.5136C0.972357 23.0319 0.370734 22.2384 0.124306 21.3078C-0.122122 20.3771 0.00683061 19.3855 0.482796 18.5511L9.37204 2.96864L10.0281 1.81053C10.3437 1.25879 10.7974 0.800953 11.3435 0.483111C11.8896 0.165269 12.5087 -0.001357 13.1387 8.32343e-06H13.2779C13.9085 -0.00037881 14.5281 0.167497 15.0742 0.486713C15.6203 0.80593 16.0736 1.26521 16.3885 1.81825L19.9205 8.00837Z\" fill=\"white\"/></g><defs><linearGradient id=\"paint0_linear_7878_1560\" x1=\"25.2287\" y1=\"24.7267\" x2=\"8.85234\" y2=\"18.7637\" gradientUnits=\"userSpaceOnUse\">\n<stop stop-color=\"white\"/>\n<stop offset=\"1\" stop-color=\"white\" stop-opacity=\"0\"/>\n</linearGradient></defs></svg>");
export const ADENA_ID = 'adena';
async function boundedRead(operation,label){
  let timer;
  try{return await Promise.race([operation(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(label+' timed out. Check Adena network and retry.')),15000);})]);}
  finally{clearTimeout(timer);}
}
export class AdenaAdapter extends AdapterBlueprint {
  #walletProvider;
  #account;
  #connecting = false;
  #revision = 0;
  #signing = false;
  #switching = false;
  #observedWallet;
  #connectionProgress;
  #progress(stage){try{this.#connectionProgress?.(stage);}catch{/* UI status only */}}
  #observeWallet() {
    const wallet = window.adena;
    if (typeof wallet?.On !== 'function') throw new Error('Adena wallet events unavailable');
    if (this.#observedWallet === wallet) return;
    const invalidate = () => {
      if (this.#observedWallet === wallet) this.#invalidate();
    };
    this.#walletProvider.onChangeAccount({callback:invalidate});
    this.#walletProvider.onChangeNetwork({callback:invalidate});
    this.#observedWallet = wallet;
  }
  #invalidate() {
    this.#revision++;
    if (!this.#account) return;
    this.#account = undefined;
    this.clearConnections(true);
    this.emit('disconnect');
  }
  constructor({onConnectionProgress}={}) {
    super({namespace:'gno',adapterType:'gno-adena'});
    this.#walletProvider=new AdenaWalletProvider();
    this.#connectionProgress=typeof onConnectionProgress==='function'?onConnectionProgress:undefined;
    this.walletConnector={id:ADENA_ID,name:'Adena',imageUrl:ADENA_ICON,type:'INJECTED',chain:'gno',chains:[],provider:this.#walletProvider};
  }
  async setUniversalProvider() {}
  syncConnectors() {
    if (typeof window.adena?.AddEstablish === 'function' && typeof window.adena?.GetAccount === 'function') this.addConnector(this.walletConnector);
  }
  async syncConnections() {}
  async syncConnection() { throw new Error('Reconnect requires explicit approval'); }
  async connect({id, chainId}) {
    if (id !== ADENA_ID) throw new Error('Unknown connector');
    if (!window.adena) throw new Error('Adena not installed');
    if (this.#connecting || this.#switching || this.#signing) throw new Error('Wallet operation already pending');
    if (this.#account) throw new Error('Disconnect before reconnecting');
    if (!isAllowedChain(chainId)) throw new Error('Only experimental non-mainnet networks are allowed');
    this.#connecting = true;
    let approvalTimer;
    try {
      this.#observeWallet();
      const revision = this.#revision;
      const wallet = window.adena;
      const ensureCurrent = () => {
        if (revision !== this.#revision || wallet !== window.adena) throw new Error('Adena changed during connection');
      };
      this.#progress('approval');
      approvalTimer=setTimeout(()=>this.#progress('approval-slow'),20000);
      await establishNative(wallet,String(chainId));
      clearTimeout(approvalTimer);
      ensureCurrent();
      this.#progress('network');
      await readNativeNetwork(wallet,String(chainId));
      ensureCurrent();
      this.#progress('account');
      const account = await readNativeAccount(wallet,String(chainId),{retryNotConnected:true,ensureCurrent});
      ensureCurrent();
      this.#account = account;
      // AdapterBlueprint expects a parsed account object, not a CAIP-10 string.
      // Passing the entire string as address causes AppKit to build a malformed CAIP-10 value.
      this.onConnect([{address:account.address, chainId:String(chainId), chainNamespace:'gno'}], ADENA_ID);
      this.#progress('connected');
      return { id: ADENA_ID, type:'INJECTED', provider:this.#walletProvider, address:account.address, chainId };
    } catch(error){this.#progress('failed');throw error;} finally { clearTimeout(approvalTimer);this.#connecting = false; }
  }
  async getAccounts() { return {accounts: this.#account ? [{address:this.#account.address,type:'eoa'}] : []}; }
  async disconnect() {
    const connections = [...this.connections];
    // Local disconnect cancels pending approval; extension-side authorization stays in Adena.
    this.#invalidate();
    return {connections};
  }
  async getBalance() {
    if (!this.#account) throw new Error('Not connected');
    const account = this.#account;
    const revision = this.#revision;
    const response = await boundedRead(()=>window.adena.GetAccount(),'Account read');
    if (revision !== this.#revision || account !== this.#account) throw new Error('Adena session changed');
    if (window.adena !== this.#observedWallet || !isSuccess(response) || response.data?.address !== account.address || response.data?.chainId !== account.chainId) {
      this.#invalidate();
      throw new Error('Adena account or network changed');
    }
    return {balance:formatGnot(response.data.coins),symbol:'GNOT'};
  }
  // Explicit switch intentionally clears authorization in AppKit; no silent account migration.
  async requestNetworkSwitch(chainId) {
    if (!isAllowedChain(chainId)) throw new Error('Only allowlisted non-mainnet networks are allowed');
    if (this.#connecting || this.#signing || this.#switching) throw new Error('Wallet operation already pending');
    if (typeof window.adena?.SwitchNetwork !== 'function') throw new Error('Adena network switching unavailable');
    const wallet = window.adena;
    this.#switching = true;
    try {
      this.#observeWallet();
      this.#invalidate();
      await switchNative(wallet,chainId,()=>{if(wallet!==window.adena)throw Error('Adena provider changed');});
      return {chainId, reconnectRequired:true};
    } finally { this.#switching = false; }
  }
  async switchNetwork({caipNetwork} = {}) {
    if (caipNetwork?.chainNamespace !== 'gno' || caipNetwork.caipNetworkId !== 'gno:'+caipNetwork.id || !isAllowedChain(caipNetwork.id)) throw new Error('Invalid Gno network');
    await this.requestNetworkSwitch(caipNetwork.id);
    // AppKit selects its network after this hook resolves; wallet reconnect remains explicit.
  }
  async signMessage() { throw new Error('Use Growhaven player verification with explicit consent'); }
  async sendTransaction() { throw new Error('Use Growhaven transaction API; AppKit cannot broadcast'); }
  async writeContract() { throw new Error('Use Growhaven transaction API; AppKit cannot broadcast'); }
  async writeSolanaTransaction() { throw new Error('Unsupported'); }
  async estimateGas() { throw new Error('Not implemented'); }
  async getCapabilities() { return {}; }
  async grantPermissions() { throw new Error('Permissions disabled'); }
  async revokePermissions() { throw new Error('Permissions disabled'); }
  async walletGetAssets() { throw new Error('Not implemented'); }
  getWalletConnectProvider() { throw new Error('Adena injected only'); }
}
