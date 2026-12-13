import test from "node:test";
import assert from "node:assert/strict";
import {generateKeyPairSync,sign,ECDH} from "node:crypto";
import {gnoKeyAddress,playerSignDoc,signBytes,verifyPlayerProof,playerProofFailure} from "../../../server/player-proof.mjs";
import {beginPlayerAuth,finishPlayerAuth,readPlayerSession,revokePlayerSession} from "../../../server/player-auth.mjs";
import {SOCIAL_REALM} from "../../../server/social-identity.mjs";
const order=BigInt("0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141");
const {privateKey,publicKey}=generateKeyPairSync("ec",{namedCurve:"secp256k1"});
const jwk=publicKey.export({format:"jwk"});
const compressed=ECDH.convertKey(Buffer.concat([Buffer.from([4]),Buffer.from(jwk.x,"base64url"),Buffer.from(jwk.y,"base64url")]),"secp256k1",undefined,undefined,"compressed");
const wallet=gnoKeyAddress(compressed),origin="https://growhaven.example",data="Sign in with nonce";
function proofFor(expected){
 const signed=playerSignDoc(expected),sig=sign("sha256",signBytes(signed),{key:privateKey,dsaEncoding:"ieee-p1363"});
 const s=BigInt("0x"+sig.subarray(32).toString("hex"));if(s>order/2n)Buffer.from((order-s).toString(16).padStart(64,"0"),"hex").copy(sig,32);
 return {signed,signature:{pubKey:{typeUrl:"/tm.PubKeySecp256k1",value:compressed.toString("base64")},signature:sig.toString("base64")}};
}
test("real secp256k1 wallet proof pins origin, chain, purpose, nonce and signer",()=>{
 const expected={wallet,origin,data},proof=proofFor(expected);
 assert.equal(verifyPlayerProof(proof,expected),true);
 for(const patch of [{origin:"https://other.example"},{data:"wrong nonce"},{wallet:"g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v"}])assert.equal(verifyPlayerProof(proof,{...expected,...patch}),false);
 for(const mutate of [p=>p.signed.chain_id="other",p=>p.signed.msgs[0].value.purpose="other",p=>p.signed.fee.gas="1",p=>p.signed.memo="extra",p=>p.signature.signature="invalid"]){const changed=structuredClone(proof);mutate(changed);assert.equal(verifyPlayerProof(changed,expected),false);}
});
test("nonce can create one server session; wrong origin and proof fail closed",async()=>{
 const map=new Map(),environment="test";
 const store=async c=>{if(c[0]==="SET"){if(map.has(c[1]))return null;map.set(c[1],c[2]);return "OK";}if(c[0]==="GET")return map.get(c[1])??null;if(c[0]==="DEL")return Number(map.delete(c[1]));if(c[0]==="EVAL"){if(map.get(c[3])!==c[4])return 0;map.delete(c[3]);return 1;}throw Error("unexpected");};
 const config={wallet,origin,environment,store},challenge=await beginPlayerAuth(config);
 const readCharacter=async w=>({realm:SOCIAL_REALM,playerId:7,wallet:w,username:"FarmerSeven"});
 const request={...config,nonce:challenge.nonce,proof:proofFor({wallet,origin,data:challenge.data}),readCharacter};
 await assert.rejects(finishPlayerAuth({...request,origin:"https://other.example"}));
 await assert.rejects(finishPlayerAuth({...request,proof:proofFor({wallet,origin,data:"wrong"})}));
 await assert.rejects(finishPlayerAuth({...request,readCharacter:async()=>{throw Error("RPC unavailable");}}),/RPC unavailable/);
 const results=await Promise.allSettled([finishPlayerAuth(request),finishPlayerAuth(request)]);
 assert.equal(results.filter(r=>r.status==="fulfilled").length,1);
 const session=results.find(r=>r.status==="fulfilled").value;
 assert.equal(session.character.playerId,7);assert.ok(![...map.keys()].some(k=>k.includes(session.id)));
 assert.equal((await readPlayerSession({...config,id:session.id})).character.playerId,7);
 assert.equal(await readPlayerSession({...config,id:session.id,origin:"https://other.example"}),null);
 await revokePlayerSession({...config,id:session.id});assert.equal(await readPlayerSession({...config,id:session.id}),null);
});

import {playerRealm,activePlayerRealm} from "../../../server/player-realms.mjs";
import {WORLD_V015_REALM} from "../../../app/chain/onboarding-v015.mjs";
import {readPlayerCharacter} from "../../../server/player-auth.mjs";
test("realm selection follows audited release gate and exact blockchain query",async()=>{
 assert.equal(playerRealm("v013"),SOCIAL_REALM);assert.equal(playerRealm("v015"),null);
 assert.equal(playerRealm("v015",{world:"live",market:"live",marketInitialized:true}),WORLD_V015_REALM);
 assert.equal(activePlayerRealm(WORLD_V015_REALM),false);assert.equal(playerRealm("fake"),null);
 const calls=[],rpc={status:async()=>({chainId:"onyx-1",height:123}),queryRealm:async(...args)=>{calls.push(args);return '("uncreated" string)';}};
 await assert.rejects(readPlayerCharacter(wallet,WORLD_V015_REALM,rpc));assert.equal(calls.length,0);
 await assert.rejects(readPlayerCharacter(wallet,SOCIAL_REALM,rpc));assert.deepEqual(calls,[[SOCIAL_REALM,"CharacterProfile",wallet]]);
 await assert.rejects(beginPlayerAuth({wallet,origin,environment:"test",world:"v015",store:async()=>{throw Error("must not write");}}),/realm unavailable/);
});

test("Adena upstream public key vector derives the correct Gno address; legacy proof is rejected",()=>{
 // Public test vector from onbloc/adena-wallet SDK arbitrary.utils.test.ts.
 assert.equal(gnoKeyAddress(Buffer.from("A+FhNtsXHjLfSJk1lB8FbiL4mGPjc50Kt81J7EKDnJ2y","base64")),"g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5");
 const expected={wallet,origin,data},proof=proofFor(expected);
 assert.equal(playerProofFailure(proof,expected),null);
 const legacy=structuredClone(proof);legacy.signed.msgs[0].value={signer:wallet,data:Buffer.from(data).toString("base64")};
 assert.equal(playerProofFailure(legacy,expected),"PROOF_LEGACY");assert.equal(verifyPlayerProof(legacy,expected),false);
 const changed=structuredClone(proof);changed.signed.msgs[0].value.origin="https://other.example";assert.equal(playerProofFailure(changed,expected),"PROOF_DOCUMENT");
});
