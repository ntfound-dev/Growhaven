// SEP-53 domain-separated challenge. No transaction or spending permission.
export const chatRooms=Object.freeze(['Farmer','Rancher','Chef','Craftsman','Village']);
export function stellarChatMessage({origin,role,account,nonce}){
 if(typeof origin!=='string'||origin.length>256||!origin.startsWith('https://')||new URL(origin).origin!==origin||!chatRooms.includes(role)||!/^G[A-Z2-7]{55}$/.test(account)||!(/^[a-f0-9]{64}$/).test(nonce))throw Error('Invalid chat challenge');
 return ['Growhaven Stellar Testnet chat key verification v1','Origin: '+origin,'Room: '+role,'Public key: '+account,'Nonce: '+nonce,'Chat only. No transactions, fees, delegation or spending permission.'].join('\n');
}
