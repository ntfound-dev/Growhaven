import {readPlayerSession} from "./player-auth.mjs";
import {playerCookieId} from "./player-session-cookie.mjs";
import {playerRealm} from "./player-realms.mjs";
import {validChatAuthor} from "../app/village/chat-protocol.mjs";
// The requested wallet is only an account-consistency check. The cookie,
// private session store and verified canonical character are authoritative.
export async function resolveChatAuthor({input,req,env,store,readSession=readPlayerSession}){
 if(input.identityWallet===undefined)return null;
 const realm=playerRealm(input.world);
 if(input.op!=="update"||input.chat===undefined||!realm||
 env.PLAYER_AUTH_ENABLED!=="true"||req.headers.origin!==env.PLAYER_AUTH_ORIGIN||
 typeof input.identityWallet!=="string"||!/^g1[023456789acdefghjklmnpqrstuvwxyz]{38}$/.test(input.identityWallet))throw Error("Verified chat unavailable");
 const session=await readSession({id:playerCookieId(req.headers.cookie),origin:req.headers.origin,environment:env.VERCEL_ENV==="production"?"production":"preview",store});
 const p=session?.character;
 if(!p||p.realm!==realm||p.wallet!==input.identityWallet||!validChatAuthor([p.playerId,p.username]))throw Error("Player verification required");
 return [p.playerId,p.username];
}
