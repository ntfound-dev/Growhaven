import { encode, decodeWords } from './abi.js';
import { CHAIN, DEFAULT_GAME_ADDRESS, LAND_PLOTS_VISIBLE } from './config.js';
import { CROPS } from './engine.js';

const isAddress = value => typeof value === 'string' && /^0x[0-9a-fA-F]{40}$/.test(value);
export function resolveGameAddress(){
  let saved='';try{saved=localStorage.getItem('growhaven-contract-base-sepolia')||'';}catch{}
  // Do not trust game-address overrides from incoming links (contract-switch phishing).
  const configured = saved || DEFAULT_GAME_ADDRESS;
  return isAddress(configured) ? configured : '';
}
export function saveGameAddress(address){
  if(!isAddress(address)) throw new Error('Enter a valid 0x... Base Sepolia contract address');
  localStorage.setItem('growhaven-contract-base-sepolia', address);
}
export class GameChain {
  constructor(){this.provider=null;this.wallet='';this.address=resolveGameAddress();this.pending='';}
  async connect(){
    if(!window.ethereum?.request) throw new Error('EVM wallet not found. Open Growhaven in an EVM wallet browser (e.g. MetaMask or Coinbase Wallet).');
    if(!this.address)throw new Error('Set the deployed GrowhavenGame contract address in Settings first.');
    this.provider=window.ethereum;
    const accounts=await this.provider.request({method:'eth_requestAccounts'});
    if(!accounts?.[0]||!isAddress(accounts[0]))throw new Error('Wallet connection declined');
    this.wallet=accounts[0];
    await this.ensureChain();
    const code=await this.provider.request({method:'eth_getCode',params:[this.address,'latest']});
    if(!code || code==='0x')throw new Error('No contract found at this address on Base Sepolia');
    return this.wallet;
  }
  async ensureChain(){
    const id=await this.provider.request({method:'eth_chainId'});
    if(String(id).toLowerCase()===CHAIN.chainId)return;
    try{await this.provider.request({method:'wallet_switchEthereumChain',params:[{chainId:CHAIN.chainId}]});}
    catch(e){
      if(e?.code===4902 || e?.data?.originalError?.code===4902){
        await this.provider.request({method:'wallet_addEthereumChain',params:[CHAIN]});
      }else throw e;
    }
    const confirmed=await this.provider.request({method:'eth_chainId'});
    if(String(confirmed).toLowerCase()!==CHAIN.chainId)throw new Error('Please switch to Base Sepolia');
  }
  async call(signature,args=[]){
    if(!this.provider || !this.wallet) throw new Error('Connect an EVM wallet first');
    const result=await this.provider.request({method:'eth_call',params:[{to:this.address,data:encode(signature,args)},'latest']});
    return decodeWords(result);
  }
  async transact(signature,args=[]){
    await this.ensureChain();
    const data=encode(signature,args);
    const hash=await this.provider.request({method:'eth_sendTransaction',params:[{from:this.wallet,to:this.address,data}]});
    this.pending=hash;
    for(let attempt=0;attempt<100;attempt++){
      await new Promise(r=>setTimeout(r,1600));
      const receipt=await this.provider.request({method:'eth_getTransactionReceipt',params:[hash]});
      if(receipt){this.pending='';if(BigInt(receipt.status)===0n)throw new Error('On-chain transaction reverted');return hash;}
    }
    this.pending='';throw new Error('Transaction submitted but not confirmed yet: '+hash);
  }
  async currentTimestamp(){
    const block=await this.provider.request({method:'eth_getBlockByNumber',params:['latest',false]});
    return Number(BigInt(block.timestamp));
  }
  async load(){
    if(!this.wallet)return null;
    const [coinBalance, farmId, irrigation, count]=await this.call('getPlayer(address)',[this.wallet]);
    if(farmId===0n)return null;
    const [items,...rules]=await Promise.all([
      Promise.all([1,2,3,11,12,13,21].map(id=>this.call('balanceOf(address,uint256)',[this.wallet,id]).then(w=>[id,Number(w[0])]))),
      ...[1,2,3].map(i=>this.call('autoSellRules(address,uint8)',[this.wallet,i])),
    ]);
    const plotIds=await Promise.all(Array.from({length:Math.min(Number(count),LAND_PLOTS_VISIBLE)},(_,i)=>this.call('ownedPlotAt(address,uint256)',[this.wallet,i]).then(a=>Number(a[0]))));
    const plotStates=await Promise.all(plotIds.map(id=>this.call('plotState(uint256)',[id])));
    const plots=Array.from({length:LAND_PLOTS_VISIBLE},(_,i)=>{
      if(i>=plotIds.length)return {id:-(i+1),unlocked:false,crop:0,plantedAt:0,readyAt:0,watered:false};
      const v=plotStates[i];return {id:plotIds[i],unlocked:true,crop:Number(v[0]),plantedAt:Number(v[1]),readyAt:Number(v[2]),watered:v[3]===1n};
    });
    const autoSell={};for(let i=1;i<=3;i++)autoSell[CROPS[i].itemId]={enabled:rules[i-1][0]===1n,minPrice:Number(rules[i-1][1])};
    return {version:1,coins:Number(coinBalance),level:1,irrigation:Number(irrigation),items:Object.fromEntries(items),plots,autoSell,log:[],onchain:true};
  }
  async action(name,...args){
    switch(name){
      case 'claim':return this.transact('claimFarm()');
      case 'plant':return this.transact('plant(uint256,uint8)',args);
      case 'water':return this.transact('water(uint256)',args);
      case 'harvest':return this.transact('harvest(uint256)',args);
      case 'buy':return this.transact('buySeeds(uint8,uint256)',args);
      case 'sell':return this.transact('sellHarvest(uint8,uint256)',args);
      case 'upgrade':return this.transact('buyIrrigation()');
      case 'expand':return this.transact('expandLand()');
      case 'autoSell':return this.transact('setAutoSell(uint8,bool,uint256)',args);
      default:throw new Error('Unknown on-chain action');
    }
  }
}
