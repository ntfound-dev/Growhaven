import test from "node:test";
import assert from "node:assert/strict";
import {moderatorAuthorized,chatMuted,listChatReports,reviewChatReport} from "../../../server/chat-moderation.mjs";
import {createChatModerationHandler} from "../../../api/chat-moderation.mjs";
import {chatMuteKeys,reportBucket} from "../../../server/moderation-keys.mjs";
const now=86400000*100+123,day=100,id="a".repeat(64),target="b".repeat(64),secret="operator-test-secret-not-for-production-123",environment="preview";
const record={namespace:"growhaven:presence:preview:v013",room:2,reporter:"c".repeat(64),target,chat:[now,"Message",[7,"FarmerSeven"]],reason:"spam",receivedAt:now};
test("operator authorization and request boundary",async()=>{
 assert.equal(moderatorAuthorized("Bearer "+secret,secret),true);assert.equal(moderatorAuthorized("Bearer wrong",secret),false);
 let called=0;const handler=createChatModerationHandler({env:{CHAT_REPORT_ENABLED:"true",CHAT_REPORT_SECRET:secret,CHAT_MODERATION_ENABLED:"true",CHAT_MODERATOR_TOKEN:secret},clock:()=>now,makeStore:()=>{called++;return async()=>[];}});
 async function call(headers){let code;await handler({method:"POST",headers:{"content-type":"application/json",...headers},body:{op:"list",day}},{setHeader(){},status(n){code=n;return this;},json(){}});return code;}
 assert.equal(await call({}),403);assert.equal(await call({authorization:"Bearer "+secret,origin:"https://game.example"}),403);assert.equal(called,0);assert.equal(await call({authorization:"Bearer "+secret}),200);
});
test("review derives sanctions from the stored report, not request player ID",async()=>{
 const raw=JSON.stringify(record),calls=[];
 const store=async c=>{calls.push(c);if(c[0]==="HGET")return raw;if(c[0]==="HGETALL")return [id,raw];if(c[0]==="EVAL")return "reviewed";if(c[0]==="MGET")return [null,"1"];throw Error("Unexpected command");};
 assert.equal((await listChatReports({store,environment,day,now})).reports[0].id,id);
 await assert.rejects(reviewChatReport({store,environment,day,id,decision:"mute",seconds:1,now}));
 assert.equal((await reviewChatReport({store,environment,day,id,decision:"mute",seconds:600,now})).status,"reviewed");
 const command=calls.at(-1);assert.deepEqual(command.slice(3,6),[reportBucket(environment,day),...chatMuteKeys(environment,"v013",target,[7,"FarmerSeven"])]);
 assert.equal(await chatMuted({store,environment,world:"v013",visitor:"d".repeat(64),author:[7,"NewName"]}),true);
});
