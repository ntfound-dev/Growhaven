import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {stellarPresenceNamespace} from '../../../../api/stellar-presence.mjs';
import {presenceCommand,parsePresence,roomKeys,presenceNamespace,TTL} from '../../../../server/village-presence.mjs';
test('Redis Stellar two-player room shares positions but isolates role, environment and Gno',()=>{
 const f=stellarPresenceNamespace('preview','Farmer'),chef=stellarPresenceNamespace('preview','Chef'),prod=stellarPresenceNamespace('production','Farmer'),gno=presenceNamespace('preview','v013');
 const village=stellarPresenceNamespace('preview','Village');
 const keys=[f,chef,prod,gno,village].flatMap(n=>roomKeys(n,0)),a='a'.repeat(64),b='b'.repeat(64);
 const update=(namespace,token,now,op='update')=>parsePresence(JSON.parse(execFileSync('redis-cli',['--json',...presenceCommand({op,token,x:1,z:2},{namespace,roomCount:1,now}).map(String)],{encoding:'utf8'})));
 execFileSync('redis-cli',['DEL',...keys]);try{
  assert.equal(update(f,a,1000).visitors.length,0);assert.equal(update(f,b,1000).visitors.length,1);
  assert.equal(update(village,a,1000).visitors.length,0);assert.equal(update(village,b,1000).visitors.length,1);
  for(const n of [chef,prod,gno])assert.equal(update(n,b,1000).visitors.length,0);
  assert.equal(update(f,a,4000).visitors.length,1);assert.equal(update(f,b,4001,'leave').state,'left');
  assert.equal(update(f,a,7000).visitors.length,0);assert.equal(update(f,b,7000+TTL+1).visitors.length,0);
 }finally{execFileSync('redis-cli',['DEL',...keys]);}
});
