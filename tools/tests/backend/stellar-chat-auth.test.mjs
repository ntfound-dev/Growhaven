import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,createHash,sign} from 'node:crypto';
import {verifyStellarChatSignature,beginStellarChat,finishStellarChat,stellarChatText,revokeStellarChat} from '../../../server/stellar-chat-auth.mjs';
const {privateKey,publicKey}=generateKeyPairSync('ed25519');
function address(key){
 const b=Buffer.concat([Buffer.from([48]),key.export({format:'der',type:'spki'}).subarray(-32),Buffer.alloc(2)]);
 let crc=0;for(const value of b.subarray(0,33)){crc^=value<<8;for(let i=0;i<8;i++)crc=((crc<<1)^((crc&0x8000)?0x1021:0))&0xffff;}b.writeUInt16LE(crc,33);
 const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let acc=0,bits=0,out='';for(const x of b){acc=(acc<<8)|x;bits+=8;while(bits>=5){bits-=5;out+=alphabet[(acc>>bits)&31];}}return out;
}
test('SEP-53 reference vector and altered signatures',()=>{
 const a='GBXFXNDLV4LSWA4VB7YIL5GBD7BVNR22SGBTDKMO2SBZZHDXSKZYCP7L',s='fO5dbYhXUhBMhe6kId/cuVq/AfEnHRHEvsP8vXh03M1uLpi5e46yO2Q8rEBzu3feXQewcQE5GArp88u6ePK6BA==';
 assert.equal(verifyStellarChatSignature(a,'Hello, World!',s),true);assert.equal(verifyStellarChatSignature(a,'Other message',s),false);assert.equal(verifyStellarChatSignature(a.slice(0,-1)+'A','Hello, World!',s),false);
});
test('chat proof is bound to origin, room and token; nonce cannot replay',async()=>{
 const m=new Map(),store=async c=>{if(c[0]==='SET'){if(c.includes('NX')&&m.has(c[1]))return null;m.set(c[1],c[2]);return 'OK';}if(c[0]==='GET')return m.get(c[1])??null;if(c[0]==='DEL')return Number(m.delete(c[1]));if(c[0]==='EVAL'){if(m.get(c[3])!==c[4])return 0;m.delete(c[3]);return 1;}throw Error('Unexpected Redis operation');};
 const cfg={namespace:'growhaven:presence:preview:stellar-testnet-v1:village',token:'a'.repeat(64),origin:'https://example.test',role:'Village',store},account=address(publicKey);
 const challenge=await beginStellarChat({...cfg,account});const signature=sign(null,createHash('sha256').update('Stellar Signed Message:\n'+challenge.message).digest(),privateKey).toString('base64');
 const proof={...cfg,nonce:challenge.nonce,signature};
 assert.equal(await stellarChatText({...cfg,text:'Hi'}),null);
 await assert.rejects(finishStellarChat({...proof,origin:'https://evil.test'}));await assert.rejects(finishStellarChat({...proof,token:'b'.repeat(64)}));
 const result=await finishStellarChat(proof);assert.match(result.label,/^Key [a-f0-9]{16}$/);await assert.rejects(finishStellarChat(proof));
 assert.equal(await stellarChatText({...cfg,text:'Hi'}),result.label+': Hi');assert.equal(await stellarChatText({...cfg,text:'a'.repeat(73)}),null);
 assert.equal(await stellarChatText({...cfg,namespace:'growhaven:presence:preview:stellar-testnet-v1:chef',text:'Hi'}),null);
 await revokeStellarChat(cfg);assert.equal(await stellarChatText({...cfg,text:'Hi'}),null);
 const production={...cfg,namespace:'growhaven:presence:production:stellar-testnet-v1:village'};
 const productionChallenge=await beginStellarChat({...production,account});
 const productionSignature=sign(null,createHash('sha256').update('Stellar Signed Message:\n'+productionChallenge.message).digest(),privateKey).toString('base64');
 assert.equal((await finishStellarChat({...production,nonce:productionChallenge.nonce,signature:productionSignature})).label,result.label);
 assert.equal(await stellarChatText({...production,text:'Hi'}),result.label+': Hi');
 assert.equal(await stellarChatText({...cfg,text:'Hi'}),null);
});
