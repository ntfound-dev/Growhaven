// Disposable test-only secp256k1 wallet. No real account or wallet access.
import {generateKeyPairSync,sign,ECDH} from "node:crypto";
import {gnoKeyAddress,playerSignDoc,signBytes} from "../../../server/player-proof.mjs";
const order=BigInt("0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141");
export function walletFixture(){
 const {privateKey,publicKey}=generateKeyPairSync("ec",{namedCurve:"secp256k1"}),jwk=publicKey.export({format:"jwk"});
 const compressed=ECDH.convertKey(Buffer.concat([Buffer.from([4]),Buffer.from(jwk.x,"base64url"),Buffer.from(jwk.y,"base64url")]),"secp256k1",undefined,undefined,"compressed");
 const wallet=gnoKeyAddress(compressed);
 return {wallet,proof(expected){const signed=playerSignDoc(expected),sig=sign("sha256",signBytes(signed),{key:privateKey,dsaEncoding:"ieee-p1363"}),s=BigInt("0x"+sig.subarray(32).toString("hex"));if(s>order/2n)Buffer.from((order-s).toString(16).padStart(64,"0"),"hex").copy(sig,32);return {signed,signature:{pubKey:{typeUrl:"/tm.PubKeySecp256k1",value:compressed.toString("base64")},signature:sig.toString("base64")}};}};
}
