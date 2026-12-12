import test from "node:test";
import assert from "node:assert/strict";
import {issueChatEvidence,readChatEvidence,chatReportCommand,REPORT_TTL} from "../../../server/chat-report.mjs";
import {createChatBlocks} from "../../../app/village/chat-blocks.mjs";
const secret="test-secret-for-chat-reporting-123456789",reporter="a".repeat(64),target="b".repeat(64),now=100000,namespace="growhaven:presence:preview:v013",visitor={id:target,chat:[now,"Hello",[7,"FarmerSeven"]]};
test("reports are signed, recipient-bound, expiring and deduplicated by message",()=>{
 const evidence=issueChatEvidence({secret,namespace,room:0,reporter,visitor,now});
 const opts={secret,evidence,reporter,environment:"preview",now};
 const record=readChatEvidence(opts);assert.deepEqual(record.chat,visitor.chat);
 for(const patch of [{reporter:target},{environment:"production"},{now:now+REPORT_TTL},{evidence:evidence.slice(0,-1)+(evidence.endsWith("0")?"1":"0")}])assert.throws(()=>readChatEvidence({...opts,...patch}));
 const a=chatReportCommand({record,reason:"spam",secret,environment:"preview",now}),b=chatReportCommand({record,reason:"other",secret,environment:"preview",now});assert.equal(a[4],b[4]);assert.throws(()=>chatReportCommand({record,reason:"fake",secret,environment:"preview",now}));
});
test("verified block follows chain ID across visitor tokens; anonymous block stays token local",()=>{
 const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
 const blocks=createChatBlocks("v013",{storage});assert.equal(blocks.block(visitor),true);assert.equal(blocks.blocked({...visitor,id:reporter}),true);
 const reload=createChatBlocks("v013",{storage});assert.equal(reload.blocked(visitor),true);assert.equal(createChatBlocks("v015",{storage}).blocked(visitor),false);
 const guest={id:reporter,chat:[now,"Hello"]};assert.equal(reload.block(guest),true);assert.equal(reload.blocked(guest),true);assert.equal(createChatBlocks("v013",{storage}).blocked(guest),false);reload.clear();assert.equal(reload.blocked(visitor),false);
});
