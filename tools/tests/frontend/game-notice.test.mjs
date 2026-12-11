import test from "node:test";
import assert from "node:assert/strict";
import {createGameNotice} from "../../../app/ui/game-notice.mjs";
function fixture(){
 let sequence=0;
 const jobs=new Map(),classes=new Set();
 const element={textContent:"",classList:{add:k=>classes.add(k),remove:k=>classes.delete(k)}};
 const notice=createGameNotice(element,{schedule:(fn,ms)=>{const id=++sequence;jobs.set(id,{fn,ms});return id;},cancel:id=>jobs.delete(id)});
 return {notice,element,jobs,classes};
}
test("wallet success notice expires without a gameplay UI update",()=>{
 const {notice,element,jobs,classes}=fixture();
 notice.show("Wallet reviewed · farm refreshed.");
 assert.equal(element.textContent,"Wallet reviewed · farm refreshed.");
 assert.ok(classes.has("visible"));
 const job=[...jobs.values()][0];assert.equal(job.ms,3200);job.fn();
 assert.equal(classes.has("visible"),false);assert.equal(jobs.size,0);
});
test("long messages get more reading time and old timers cannot hide new notices",()=>{
 const {notice,element,jobs,classes}=fixture();
 notice.show("Confirm in Adena to continue.");const old=[...jobs.values()][0];
 const long="Review the wallet transaction before taking another action. ".repeat(4);
 notice.show(long);assert.equal(jobs.size,1);assert.equal([...jobs.values()][0].ms,5500);
 old.fn();assert.ok(classes.has("visible"));assert.equal(element.textContent,long.trim());
 [...jobs.values()][0].fn();assert.equal(classes.has("visible"),false);
});
test("empty messages and explicit hide clear scheduled work",()=>{
 const {notice,jobs,classes}=fixture();notice.show("Saved");notice.show("");assert.equal(jobs.size,0);assert.equal(classes.has("visible"),false);
 notice.show("Welcome",4500);assert.equal([...jobs.values()][0].ms,4500);notice.hide();assert.equal(jobs.size,0);
});
