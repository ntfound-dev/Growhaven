import assert from 'node:assert/strict';
import {mountStellarAutoSignPanel} from '../../../packages/wallet/stellar/session-panel.mjs';
function fixture(sponsorReady){
 const select={options:[],append(o){this.options.push(o);},addEventListener(){}};
 const nodes={'.session-duration':{querySelector:()=>select},'.village-session-warning':{},
 '.session-security-toggle':{setAttribute(){}},'.session-active-summary':{},'.session-countdown':{},'.session-progress':{}};
 const dialog={dataset:{},ownerDocument:{createElement:()=>({})},querySelector:s=>nodes[s]};
 const consent={checked:false,closest:()=>({}),addEventListener(){},removeEventListener(){}};
 const start={},end={},check={},message={};
 let state={rule:null,phase:'stopped'},pending=null,calls=[];
 const lifecycle={pending:()=>pending,inspect:async()=>state,
 start:async(minutes,quota)=>{calls.push(['start',minutes,quota]);pending={method:'grant'};},
 end:async()=>{calls.push(['end']);pending={method:'end_session'};return {status:'PENDING'};},
 receipt:async()=>{const method=pending.method;pending=null;state=method==='grant'?
 {rule:1,phase:'active',expires:Math.floor(Date.now()/1000)+1200,remaining:2}:{rule:null,phase:'stopped'};
 return {status:method==='grant'?'ACTIVE':'REVOKED'};},stop:()=>calls.push(['stop'])};
 const panel=mountStellarAutoSignPanel(dialog,{lifecycle,consent,start,end,check,message,
 confirm:async()=>true,maxFeeStroops:10000n,maxOperations:2,sponsorReady});
 return {panel,select,consent,start,end,check,message,dialog,calls,setState:s=>state=s};
}
{
 const f=fixture(false);await f.panel.refresh();f.consent.checked=true;f.panel.tick();
 assert.equal(f.start.disabled,true);await f.start.onclick();assert.equal(f.calls.length,0);
 f.setState({rule:1,phase:'requires-revoke'});await f.panel.refresh();
 assert.equal(f.end.disabled,false);await f.end.onclick();assert.deepEqual(f.calls,[['end']]);
 await f.check.onclick();assert.equal(f.end.hidden,true);f.panel.dispose();
}
{
 const f=fixture(true);await f.panel.refresh();
 assert.deepEqual(f.select.options.map(o=>o.value),['20','30','60']);
 assert.equal(f.start.disabled,true);f.consent.checked=true;f.panel.tick();assert.equal(f.start.disabled,false);
 await f.start.onclick();assert.deepEqual(f.calls,[['start',20,2]]);assert.equal(f.check.hidden,false);
 assert.notEqual(f.dialog.dataset.sessionActive,'true');await f.check.onclick();
 assert.equal(f.dialog.dataset.sessionActive,'true');assert.equal(f.end.hidden,false);
 await f.end.onclick();assert.equal(f.dialog.dataset.sessionActive,'false');await f.check.onclick();
 assert.equal(f.start.hidden,false);assert.equal(f.start.disabled,true);f.panel.dispose();
}
console.log('Shared Stellar auto-sign panel bridge checks passed');

{
 const f=fixture(true);await f.panel.refresh();f.consent.checked=true;f.panel.tick();
 f.setState({rule:7,phase:'requires-revoke'});await f.start.onclick();
 assert.equal(f.calls.some(x=>x[0]==='start'),false);
 assert.equal(f.end.hidden,false);f.panel.invalidate('Wallet changed');assert.equal(f.start.disabled,true);assert.equal(f.consent.checked,false);
 assert.equal(f.dialog.dataset.sessionActive,'false');f.panel.dispose();
}
{
 const f=fixture(true);f.setState({rule:9,phase:'active',expires:Math.floor(Date.now()/1000)-1,remaining:1});await f.panel.refresh();
 assert.equal(f.dialog.dataset.sessionActive,'false');assert.match(f.message.textContent,/expired/);assert.equal(f.end.hidden,false);assert.ok(f.calls.some(x=>x[0]==='stop'));f.panel.dispose();
}
console.log('Stale grant, expiry and invalidated identity panel regressions passed');
