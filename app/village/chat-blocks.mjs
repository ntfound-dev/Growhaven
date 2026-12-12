import {characterPlayerId,validChat} from "./chat-protocol.mjs";
const MAX=100,KEY="growhaven:chat-blocks:v1";
const validId=id=>typeof id==="string"&&/^[a-f0-9]{64}$/.test(id);
const validKey=k=>typeof k==="string"&&/^v01[235]:GH-[1-9][0-9]{0,9}$/.test(k);
export function createChatBlocks(world,{storage}={}){
 const guests=new Set(),players=new Set();
 try{const raw=JSON.parse(storage?.getItem(KEY)??"[]");if(Array.isArray(raw))for(const k of raw.slice(0,MAX))if(validKey(k))players.add(k);}catch{}
 const player=v=>validChat(v?.chat)&&v.chat[2]?characterPlayerId(world,v.chat[2][0]):null;
 function save(){try{storage?.setItem(KEY,JSON.stringify([...players]));}catch{}}
 return {
  blocked(v){return guests.has(v.id)||players.has(player(v));},
  block(v){if(!validId(v?.id))return false;const k=player(v);if(k){if(!players.has(k)&&players.size>=MAX)return false;players.add(k);save();}else{if(!guests.has(v.id)&&guests.size>=MAX)return false;guests.add(v.id);}return true;},
  clear(){guests.clear();players.clear();save();},
  count(){return guests.size+players.size;}
 };
}
