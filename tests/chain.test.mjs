import test from 'node:test';
import assert from 'node:assert/strict';
import { GameChain, resolveGameAddress, saveGameAddress } from '../src/chain.js';
import { encode } from '../src/abi.js';

const ACCOUNT='0x1111111111111111111111111111111111111111';
const CONTRACT='0x2222222222222222222222222222222222222222';
const word=(...values)=>'0x'+values.map(v=>BigInt(v).toString(16).padStart(64,'0')).join('');
const store=new Map();
globalThis.localStorage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
globalThis.window={location:{search:''},ethereum:null};

test('on-chain mode refuses an invalid contract address',()=>{
 assert.throws(()=>saveGameAddress('0x123'),/valid/);
 saveGameAddress(CONTRACT);
 assert.equal(resolveGameAddress(),CONTRACT);
});
test('wallet chain data loads through native EIP-1193 calls',async()=>{
 const called=[];
 const selector = signature => encode(signature).slice(0,10);
 const signatures={
  player:encode('getPlayer(address)',[ACCOUNT]).slice(0,10),
  bal:encode('balanceOf(address,uint256)',[ACCOUNT,1]).slice(0,10),
  auto:encode('autoSellRules(address,uint8)',[ACCOUNT,1]).slice(0,10),
  land:encode('ownedPlotAt(address,uint256)',[ACCOUNT,0]).slice(0,10),
  state:encode('plotState(uint256)',[1000000]).slice(0,10),
 };
 globalThis.window.ethereum={
  request:async({method,params=[]})=>{
   called.push(method);
   if(method==='eth_requestAccounts')return [ACCOUNT];
   if(method==='eth_chainId')return '0x14a34';
   if(method==='eth_getCode')return '0x6001';
   if(method==='eth_call'){
    const data=params[0].data.toLowerCase();
    if(data.startsWith(signatures.player))return word(500,1,0,1);
    if(data.startsWith(signatures.bal)){
      const id=Number(BigInt('0x'+data.slice(-64)));
      return word(id===1?6:0);
    }
    if(data.startsWith(signatures.auto))return word(0,0);
    if(data.startsWith(signatures.land))return word(1000000);
    if(data.startsWith(signatures.state))return word(1,1234,1274,0);
    throw new Error('Unknown call '+data);
   }
   throw new Error('Unexpected provider method '+method);
  }
 };
 const chain=new GameChain();const account=await chain.connect();
 assert.equal(account,ACCOUNT);
 const state=await chain.load();
 assert.equal(state.coins,500);
 assert.equal(state.items[1],6);
 assert.equal(state.plots[0].crop,1);
 assert.equal(state.plots[0].readyAt,1274);
 assert.equal(state.plots.filter(x=>x.unlocked).length,1);
 assert.ok(called.includes('eth_getCode'));
 assert.ok(called.includes('eth_call'));
});
