import {validChat} from "./chat-protocol.mjs";
// Stable selection identity excludes renewable report evidence, but binds
// the sender and the exact public message including verified author.
export function chatMessageKey(peer){
 if(typeof peer?.id!=="string"||!/^[a-f0-9]{64}$/.test(peer.id)||!validChat(peer.chat))return null;
 return JSON.stringify([peer.id,peer.chat]);
}
export function selectedChatMessage(peers,key){
 return typeof key==="string"&&key?peers.find(peer=>chatMessageKey(peer)===key)??null:null;
}
