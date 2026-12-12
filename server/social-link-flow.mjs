import {createHash,createHmac,randomBytes} from "node:crypto";
import {isSocialProvider} from "./social-providers.mjs";
import {SOCIAL_REALM,bindVerifiedSocial} from "./social-identity.mjs";
export const LINK_TTL_SECONDS=300;
const random=()=>randomBytes(32).toString("base64url");
const sha=value=>createHash("sha256").update(value).digest("base64url");
const stateFormat=/^[A-Za-z0-9_-]{43}$/;
function requireSession(session){
 // This object MUST come from trusted wallet authentication, never req.body.
 if(!session||typeof session.id!=="string"||!stateFormat.test(session.id)||session.character?.realm!==SOCIAL_REALM||
 !Number.isSafeInteger(session.character.playerId)||session.character.playerId<1||session.character.playerId>1000000000||
 typeof session.character.wallet!=="string"||!/^g1[023456789acdefghjklmnpqrstuvwxyz]{38}$/.test(session.character.wallet))throw Error("Verified wallet session required");
}
function scope({secret,environment}){
 if(typeof secret!=="string"||Buffer.byteLength(secret)<32||!["production","preview","test"].includes(environment))throw Error("Social link configuration unavailable");
 return value=>createHmac("sha256",secret).update(JSON.stringify(["social-link-v1",environment,value])).digest("hex");
}
const sessionKey=(digest,session)=>digest([session.id,session.character.realm,session.character.playerId,session.character.wallet]);
const key=(digest,state)=>"growhaven:social-link:"+digest(state);
// Atomic conditional consume. A mismatched wallet/session cannot burn another
// user's valid flow. Only a matching callback may consume it once.
export const CONSUME_LINK_SCRIPT=`
local raw=redis.call("GET",KEYS[1])
if not raw then return false end
local value=cjson.decode(raw)
if value.session~=ARGV[1] or value.provider~=ARGV[2] then return false end
redis.call("DEL",KEYS[1])
return raw
`;
export async function beginSocialLink({provider,session,secret,environment,store}){
 requireSession(session);
 if(!isSocialProvider(provider)||typeof store!=="function")throw Error("Social link unavailable");
 const digest=scope({secret,environment}),state=random(),verifier=random(),nonce=random();
 const value={session:sessionKey(digest,session),provider,verifier,nonce};
 const saved=await store(["SET",key(digest,state),JSON.stringify(value),"EX",LINK_TTL_SECONDS,"NX"]);
 if(saved!=="OK")throw Error("Social link unavailable");
 // Verifier remains server-side; only the challenge is sent to the browser.
 return {state,nonce,codeChallenge:sha(verifier),codeChallengeMethod:"S256"};
}
export async function finishSocialLink({provider,state,code,session,secret,environment,store,verifyProvider}){
 requireSession(session);
 if(!isSocialProvider(provider)||typeof state!=="string"||!stateFormat.test(state)||typeof code!=="string"||!code||code.length>4096||typeof store!=="function"||typeof verifyProvider!=="function")throw Error("Invalid social callback");
 const digest=scope({secret,environment});
 const raw=await store(["EVAL",CONSUME_LINK_SCRIPT,1,key(digest,state),sessionKey(digest,session),provider]);
 if(typeof raw!=="string")throw Error("Expired or invalid social link");
 const value=JSON.parse(raw);
 if(value.provider!==provider||value.session!==sessionKey(digest,session)||!stateFormat.test(value.verifier)||!stateFormat.test(value.nonce))throw Error("Invalid social link state");
 // Provider adapter MUST exchange the code at a fixed official token endpoint,
 // validate its response and return a verified immutable provider subject.
 // Never accept an identity, provider subject or wallet from the browser.
 const verified=await verifyProvider({provider,code,verifier:value.verifier,nonce:value.nonce});
 if(verified?.provider!==provider)throw Error("Provider identity mismatch");
 return bindVerifiedSocial({identity:verified,character:session.character,secret,environment,store});
}
