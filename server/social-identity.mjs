import {createHmac} from "node:crypto";
export const SOCIAL_REALM="gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/growhaven_v0_1_3";
import {isSocialProvider} from "./social-providers.mjs";
const maxPlayerId=1000000000;
// Internal server-only binding primitive. Inputs must be produced by a trusted
// OAuth verifier and a wallet session verified against the character on chain.
// Never pass req.body, access tokens, emails or frontend assertions here.
export function socialBindingCommand({identity,character,secret,environment="production"}){
 if(typeof secret!=="string"||Buffer.byteLength(secret)<32)throw Error("Social identity secret unavailable");
 if(!["production","preview","test"].includes(environment))throw Error("Invalid environment");
 if(!identity||!isSocialProvider(identity.provider)||typeof identity.subject!=="string"||identity.subject.length<1||identity.subject.length>256||/[\u0000-\u001f\u007f]/.test(identity.subject))throw Error("Invalid verified identity");
 if(!character||character.realm!==SOCIAL_REALM||!Number.isSafeInteger(character.playerId)||character.playerId<1||character.playerId>maxPlayerId||typeof character.wallet!=="string"||!/^g1[023456789acdefghjklmnpqrstuvwxyz]{38}$/.test(character.wallet))throw Error("Invalid verified character");
 const digest=values=>createHmac("sha256",secret).update(JSON.stringify(values)).digest("hex");
 const provider=identity.provider;
 const subjectKey=digest(["social-v1",environment,provider,identity.subject]);
 const playerKey=digest(["player-v1",environment,character.realm,character.playerId,character.wallet,provider]);
 // One cluster hash tag, atomic pair write. Stable HMACs only. No raw subject,
 // wallet, email, username, token or IP is persisted in this identity index.
 const prefix="growhaven:social:{v013-"+environment+"}:"+provider+":";
 return ["EVAL",BIND_SOCIAL_SCRIPT,2,prefix+"subject:"+subjectKey,prefix+"player:"+playerKey,playerKey,subjectKey];
}
export const BIND_SOCIAL_SCRIPT=`
local player=redis.call("GET",KEYS[1])
local subject=redis.call("GET",KEYS[2])
if player and player~=ARGV[1] then return "subject-in-use" end
if subject and subject~=ARGV[2] then return "player-in-use" end
if player and subject then return "already-linked" end
if player or subject then return "index-inconsistent" end
redis.call("MSET",KEYS[1],ARGV[1],KEYS[2],ARGV[2])
return "linked"
`;
// No anonymous HTTP route, mock success or localStorage authentication.
// The store must be a durable private Redis instance, not a presence TTL key.
export async function bindVerifiedSocial({identity,character,secret,environment,store}){
 if(typeof store!=="function")throw Error("Social identity store unavailable");
 const status=await store(socialBindingCommand({identity,character,secret,environment}));
 if(!["linked","already-linked","subject-in-use","player-in-use","index-inconsistent"].includes(status))throw Error("Invalid identity store response");
 return {provider:identity.provider,linked:status==="linked"||status==="already-linked",status};
}

// Resolve the existing pair using the same key derivation as binding.
// Read and delete both sides atomically, refusing inconsistent indices.
const STATUS_SCRIPT=`
local subject=redis.call("GET",KEYS[1])
if not subject then return "unlinked" end
if not string.match(subject,"^[0-9a-f]+$") or string.len(subject)~=64 then return "index-inconsistent" end
local reverse=ARGV[1]..subject
if redis.call("GET",reverse)~=ARGV[2] then return "index-inconsistent" end
if ARGV[3]=="unlink" then redis.call("DEL",KEYS[1],reverse);return "unlinked" end
return "linked"
`;
export async function manageSocialBinding({provider,character,secret,environment,store,operation="status"}){
 if(!["status","unlink"].includes(operation)||typeof store!=="function")throw Error("Invalid social operation");
 const command=socialBindingCommand({identity:{provider,subject:"unused"},character,secret,environment});
 const subjectPrefix=command[3].slice(0,-64),playerKey=command[4],playerDigest=command[5];
 const status=await store(["EVAL",STATUS_SCRIPT,1,playerKey,subjectPrefix,playerDigest,operation]);
 if(!["linked","unlinked"].includes(status))throw Error("Social index unavailable");
 return {provider,linked:status==="linked"};
}
