import {createRedisRest} from "./village-presence.mjs";
import {readPlayerSession} from "./player-auth.mjs";
import {playerCookieId} from "./player-session-cookie.mjs";
import {playerAuthRateCommand} from "./player-auth-rate.mjs";
import {SOCIAL_REALM} from "./social-identity.mjs";
export function socialResponseHeaders(res){
 res.setHeader("Cache-Control","no-store");res.setHeader("X-Content-Type-Options","nosniff");res.setHeader("Referrer-Policy","no-referrer");
}
export function socialDependencies(env){
 return {sessionStore:()=>createRedisRest({url:env.UPSTASH_REDIS_REST_URL,token:env.UPSTASH_REDIS_REST_TOKEN}),identityStore:()=>createRedisRest({url:env.SOCIAL_REDIS_REST_URL,token:env.SOCIAL_REDIS_REST_TOKEN}),getSource:req=>req.headers["x-vercel-forwarded-for"],readSession:readPlayerSession};
}
export async function socialContext(req,{env,deps,callback=false}){
 if(env.PLAYER_AUTH_ENABLED!=="true"||env.SOCIAL_LINK_ENABLED!=="true"||typeof env.SOCIAL_IDENTITY_SECRET!=="string"||Buffer.byteLength(env.SOCIAL_IDENTITY_SECRET)<32)throw Error("Social linking unavailable");
 const origin=env.PLAYER_AUTH_ORIGIN;
 if(typeof origin!=="string"||!origin.startsWith("https://")||new URL(origin).origin!==origin||req.headers.host!==new URL(origin).host||(!callback&&req.headers.origin!==origin))throw Error("Invalid request origin");
 const environment=env.VERCEL_ENV==="production"?"production":"preview";
 const sessionStore=deps.sessionStore(),store=deps.identityStore();
 if(!sessionStore||!store)throw Error("Social linking unavailable");
 const permitted=await sessionStore(playerAuthRateCommand({environment,ip:deps.getSource(req),secret:env.PLAYER_AUTH_RATE_SECRET}));
 if(permitted!==1)throw Error("Social request limit");
 const id=playerCookieId(req.headers.cookie);
 if(!id)throw Error("Verify your character first");
 const session=await deps.readSession({id,origin,environment,store:sessionStore});
 if(!session||session.character?.realm!==SOCIAL_REALM)throw Error("Verify your character first");
 return {origin,environment,store,session,secret:env.SOCIAL_IDENTITY_SECRET,sessionStore};
}
