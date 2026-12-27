import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {stellarEvidence,reportStellarChat,listStellarReports,reviewStellarReport,stellarChatMuted} from '../../../../server/stellar-chat-moderation.mjs';
const store=async command=>JSON.parse(execFileSync('redis-cli',['--json',...command.map(String)],{encoding:'utf8'}));
test('Stellar report evidence is scoped, deduplicated and reviewed atomically in Redis',async()=>{
 const now=1797460000000,day=Math.floor(now/86400000),secret='ci-test-secret-long-enough-for-hmac',namespace='growhaven:presence:preview:stellar-testnet-v1:village',reporter='a'.repeat(64),chat=[now,'Key 0123456789abcdef: Test message'],visitor={id:'b'.repeat(64),chat};
 const keys=['growhaven:stellar-moderation:{preview}:reports:'+day,'growhaven:stellar-moderation:{preview}:mute:0123456789abcdef'];await store(['DEL',...keys]);
 try{
  const evidence=stellarEvidence({secret,namespace,reporter,visitor,now}),args={secret,evidence,reporter,namespace,reason:'spam',now,store};
  await assert.rejects(reportStellarChat({...args,reporter:'c'.repeat(64)}));await assert.rejects(reportStellarChat({...args,namespace:namespace.replace('village','chef')}));await assert.rejects(reportStellarChat({...args,now:now+120001}));
  assert.equal(await reportStellarChat(args),'reported');assert.equal(await reportStellarChat(args),'duplicate');
  const page=await listStellarReports({store,environment:'preview',day,now});assert.equal(page.total,1);assert.deepEqual(page.reports[0].chat,chat);
  assert.equal(await stellarChatMuted({store,chat:chat[1],environment:'preview'}),false);
  const review={store,environment:'preview',day,now,id:page.reports[0].id,decision:'mute',seconds:600};assert.equal((await reviewStellarReport(review)).status,'reviewed');assert.equal(await stellarChatMuted({store,chat:chat[1],environment:'preview'}),true);assert.equal((await reviewStellarReport(review)).status,'already-reviewed');assert.ok(await store(['TTL',keys[1]])>0);
  const productionNs='growhaven:presence:production:stellar-testnet-v1:village',productionKeys=['growhaven:stellar-moderation:{production}:reports:'+day,'growhaven:stellar-moderation:{production}:mute:0123456789abcdef'];
  await store(['DEL',...productionKeys]);
  try{
   const productionEvidence=stellarEvidence({secret,namespace:productionNs,reporter,visitor,now});
   assert.equal(await reportStellarChat({secret,evidence:productionEvidence,reporter,namespace:productionNs,reason:'spam',now,store}),'reported');
   assert.equal((await listStellarReports({store,environment:'production',day,now})).total,1);
   assert.equal((await listStellarReports({store,environment:'preview',day,now})).total,1);
   assert.equal(await stellarChatMuted({store,chat:chat[1],environment:'production'}),false);
  }finally{await store(['DEL',...productionKeys]);}
 }finally{await store(['DEL',...keys]);}
});
