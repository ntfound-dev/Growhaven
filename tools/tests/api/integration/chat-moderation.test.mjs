import test from "node:test";
import assert from "node:assert/strict";
import {openLocalRedis} from "../../fixtures/local-redis-client.mjs";
import {chatReportCommand} from "../../../../server/chat-report.mjs";
import {reviewChatReport,chatMuted,listChatReports} from "../../../../server/chat-moderation.mjs";
import {chatMuteKeys,reportBucket} from "../../../../server/moderation-keys.mjs";
test("Redis: report review is atomic, mute follows chain ID and expires",async()=>{
 const local=await openLocalRedis(),store=local.command,environment="preview",now=1234567890,day=Math.floor(now/86400000),target="f".repeat(64),secret="fixture-moderator-secret-1234567890";
 const record={namespace:"growhaven:presence:preview:v013",room:2,reporter:"e".repeat(64),target,chat:[now,"Fixture",[987654321,"TestPlayer"]]};
 const cmd=chatReportCommand({record,reason:"spam",secret,environment,now}),bucket=reportBucket(environment,day),id=cmd[4],keys=chatMuteKeys(environment,"v013",target,record.chat[2]);
 try{
  await store(["DEL",bucket,...keys]);assert.equal(await store(cmd),"reported");assert.equal(await store(cmd),"duplicate");
  const results=await Promise.all([reviewChatReport({store,environment,day,id,decision:"mute",seconds:600,now}),reviewChatReport({store,environment,day,id,decision:"dismiss",now})]);
  assert.equal(results.filter(r=>r.status==="reviewed").length,1);
  const list=await listChatReports({store,environment,day,now});assert.ok(list.reports[0].review);
  if(list.reports[0].review.decision==="mute"){assert.equal(await chatMuted({store,environment,world:"v013",visitor:"d".repeat(64),author:record.chat[2]}),true);assert.ok(await store(["TTL",keys[1]])>0);}
  else assert.equal(await chatMuted({store,environment,world:"v013",visitor:target,author:record.chat[2]}),false);
  assert.equal((await reviewChatReport({store,environment,day,id,decision:"mute",seconds:3600,now})).status,"already-reviewed");
 }finally{try{await store(["DEL",bucket,...keys]);}finally{local.close();}}
});
