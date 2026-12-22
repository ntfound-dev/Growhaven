// Browser fixture for the real shared panel; lifecycle/RPC are deliberately mocked.
import {mountStellarAutoSignPanel} from '../../../packages/wallet/stellar/session-panel.mjs';
const $=id=>document.getElementById(id);
let state={rule:null,phase:'stopped'},pending=null,stops=0,starts=[],ends=0,hold=null,now=Date.now();
const lifecycle={
 pending:()=>pending,
 inspect:async()=>{if(hold){const gate=hold;await gate.promise;}return {...state};},
 stop:()=>{stops++;if(state.phase==='active')state={rule:state.rule,phase:'requires-revoke'};},
 start:async(minutes,max,opts)=>{if(!await opts.confirm({method:'grant'}))throw Error('cancelled');starts.push([minutes,max]);pending={method:'grant'};return {status:'PENDING'};},
 end:async opts=>{lifecycle.stop();if(!await opts.confirm({method:'end_session'}))throw Error('cancelled');ends++;pending={method:'end_session'};return {status:'PENDING'};},
 receipt:async()=>{if(!pending)throw Error('No pending');if(pending.method==='grant')state={rule:1,phase:'active',expires:Math.floor(now/1000)+starts.at(-1)[0]*60,remaining:2};else state={rule:null,phase:'stopped'};pending=null;return {status:'SUCCESS'};}
};
const dialog=$('village-session-dialog');
const panel=mountStellarAutoSignPanel(dialog,{lifecycle,consent:$('village-session-consent'),start:$('v012-session-enable'),end:$('v012-session-end'),check:$('fixture-check'),message:$('village-session-message'),maxOperations:2,maxFeeStroops:10000n,sponsorReady:true,clock:()=>now,confirm:async()=>true});
window.fixture={
 refresh:()=>panel.refresh(),expire:()=>{now+=3600000;panel.tick();},invalidate:()=>panel.invalidate('Wallet changed'),
 hold:()=>{let release;const promise=new Promise(r=>release=r);hold={promise,release};},
 release:()=>{const h=hold;hold=null;h.release();},
 stats:()=>({starts,ends,stops}),dispose:()=>panel.dispose()
};
dialog.showModal();await panel.refresh();window.fixtureReady=true;
