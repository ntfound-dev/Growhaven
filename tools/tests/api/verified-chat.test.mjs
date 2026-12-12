import test from "node:test";
import assert from "node:assert/strict";
import {resolveChatAuthor} from "../../../server/presence-chat-author.mjs";
import {SOCIAL_REALM} from "../../../server/social-identity.mjs";
import {presenceCommand,parsePresence} from "../../../server/village-presence.mjs";
const wallet="g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v",origin="https://growhaven.example",token="a".repeat(64);
const input={op:"update",world:"v013",token,x:0,z:0,chat:"Hello",identityWallet:wallet,playerId:999,username:"FakeName"};
const config={input,req:{headers:{origin,cookie:"__Host-growhaven-player="+"a".repeat(43)}},env:{PLAYER_AUTH_ENABLED:"true",PLAYER_AUTH_ORIGIN:origin,VERCEL_ENV:"preview"},store:async()=>null,readSession:async()=>({character:{realm:SOCIAL_REALM,wallet,playerId:7,username:"RealPlayer"}})};
test("verified message takes ID and username exclusively from trusted session",async()=>{
 const author=await resolveChatAuthor(config);assert.deepEqual(author,[7,"RealPlayer"]);
 const command=presenceCommand(input,{now:1000,chatAuthor:author});
 assert.deepEqual(JSON.parse(command.at(-1)),[0,0,null,[1000,"Hello",[7,"RealPlayer"]]]);
 const parsed=parsePresence(["ok","b".repeat(64),command.at(-1)]);assert.deepEqual(parsed.visitors[0].chat,[1000,"Hello",[7,"RealPlayer"]]);assert.ok(!JSON.stringify(parsed).includes(wallet));
 const anonymous=presenceCommand(input,{now:1000});assert.deepEqual(JSON.parse(anonymous.at(-1)),[0,0,null,[1000,"Hello"]]);
});
test("anonymous, expired, wrong wallet and other realm cannot impersonate",async()=>{
 assert.equal(await resolveChatAuthor({...config,input:{...input,identityWallet:undefined}}),null);
 for(const patch of [{input:{...input,world:"v015"}},{input:{...input,identityWallet:"g1"+"q".repeat(38)}},{env:{...config.env,PLAYER_AUTH_ENABLED:"false"}},{readSession:async()=>null},{req:{headers:{origin:"https://evil.example"}}}])await assert.rejects(resolveChatAuthor({...config,...patch}));
});
