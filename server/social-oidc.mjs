import {createPublicKey,verify} from "node:crypto";
function segment(value){
 if(typeof value!=="string"||!/^[A-Za-z0-9_-]+$/.test(value))throw Error("Invalid identity token");
 const bytes=Buffer.from(value,"base64url");if(bytes.toString("base64url")!==value)throw Error("Invalid identity token encoding");return bytes;
}
// Only the configured provider's RSA signing keys and RS256 are accepted.
export function verifyOidcIdentity(token,{keys,issuers,clientId,nonce,now=Math.floor(Date.now()/1000)}){
 if(typeof token!=="string"||token.length>16384)throw Error("Invalid identity token");
 const parts=token.split(".");if(parts.length!==3)throw Error("Invalid identity token");
 const header=JSON.parse(segment(parts[0]).toString("utf8")),claims=JSON.parse(segment(parts[1]).toString("utf8"));
 if(header?.alg!=="RS256"||typeof header.kid!=="string"||!header.kid||header.crit!==undefined||!Array.isArray(keys)||keys.length>64)throw Error("Unsupported identity token");
 const matches=keys.filter(k=>k.kid===header.kid&&k.kty==="RSA"&&(!k.alg||k.alg==="RS256")&&(!k.use||k.use==="sig")&&(!k.key_ops||k.key_ops.includes("verify")));
 if(matches.length!==1)throw Error("Unknown signing key");
 const key=createPublicKey({key:matches[0],format:"jwk"});if((key.asymmetricKeyDetails?.modulusLength??0)<2048||!verify("RSA-SHA256",Buffer.from(parts[0]+"."+parts[1]),key,segment(parts[2])))throw Error("Invalid token signature");
 const aud=Array.isArray(claims.aud)?claims.aud:[claims.aud];
 if(!issuers.includes(claims.iss)||!aud.includes(clientId)||(aud.length>1&&claims.azp!==clientId)||(claims.azp!==undefined&&claims.azp!==clientId)||claims.nonce!==nonce||!Number.isSafeInteger(claims.exp)||claims.exp<=now||!Number.isSafeInteger(claims.iat)||claims.iat>now+60||claims.iat<now-600||(claims.nbf!==undefined&&(!Number.isSafeInteger(claims.nbf)||claims.nbf>now))||typeof claims.sub!=="string"||!claims.sub||claims.sub.length>256||/[\u0000-\u001f\u007f]/.test(claims.sub))throw Error("Invalid identity token claims");
 return claims.sub;
}
