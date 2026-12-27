// SEP-53 domain-separated challenge. No transaction or spending permission.
export const chatRooms=Object.freeze(['Farmer','Rancher','Chef','Craftsman','Village']);
function allowedChatOrigin(origin){
 if(typeof origin!=='string'||origin.length>256)return false;
 try{
  const url=new URL(origin);if(url.origin!==origin)return false;
  if(url.protocol==='https:')return true;
  return url.protocol==='http:'&&(url.hostname==='localhost'||url.hostname==='127.0.0.1');
 }catch{return false;}
}
export function stellarChatMessage({origin,role,account,nonce}){
 if(!allowedChatOrigin(origin)||!chatRooms.includes(role)||!/^G[A-Z2-7]{55}$/.test(account)||!(/^[a-f0-9]{64}$/).test(nonce))throw Error('Invalid chat challenge');
 return ['Growhaven Stellar Testnet chat key verification v1','Origin: '+origin,'Room: '+role,'Public key: '+account,'Nonce: '+nonce,'Chat only. No transactions, fees, delegation or spending permission.'].join('\n');
}
