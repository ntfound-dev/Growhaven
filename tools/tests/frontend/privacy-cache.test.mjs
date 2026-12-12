import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {noticeKey,noticeAcknowledged,acknowledgeNotice,resetNotice} from "../../../app/ui/privacy-notice.mjs";
import {staticCacheHeaders,matchesETag,sendStatic,publicCacheControl} from "../../script/frontend/cache.mjs";

test("privacy acknowledgement only modifies its own key",()=>{
 const data=new Map([["pending-wallet","pending"],["save","player"]]);
 const storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
 assert.equal(noticeAcknowledged(storage),false);
 acknowledgeNotice(storage);assert.equal(noticeAcknowledged(storage),true);assert.equal(data.get(noticeKey),"1");
 resetNotice(storage);assert.equal(noticeAcknowledged(storage),false);assert.deepEqual([...data],[["pending-wallet","pending"],["save","player"]]);
 const blocked={getItem(){throw Error("blocked");},setItem(){throw Error("blocked");},removeItem(){throw Error("blocked");}};
 assert.equal(noticeAcknowledged(blocked),false);assert.doesNotThrow(()=>acknowledgeNotice(blocked));assert.doesNotThrow(()=>resetNotice(blocked));
});
test("static cache revalidates changed bytes and never serves stale ETags",()=>{
 const old=Buffer.from("old"),next=Buffer.from("new");
 const a=staticCacheHeaders(old),b=staticCacheHeaders(next);
 assert.equal(a["cache-control"],publicCacheControl);assert.notEqual(a.etag,b.etag);
 assert.equal(matchesETag("W/"+a.etag,a.etag),true);assert.equal(matchesETag(a.etag,b.etag),false);
 const request=(body,etag,method="GET")=>{const result={};const res={writeHead(status,headers){Object.assign(result,{status,headers});return this;},end(value){result.body=value;}};sendStatic({method,headers:{"if-none-match":etag}},res,body,"text/javascript");return result;};
 assert.equal(request(old,a.etag).status,304);assert.equal(request(next,a.etag).status,200);assert.deepEqual(request(next,a.etag).body,next);assert.equal(request(next,undefined,"HEAD").body,undefined);
 const config=JSON.parse(readFileSync(new URL("../../../vercel.json",import.meta.url),"utf8"));
 assert.equal(config.headers.find(h=>h.source==="/app/:path*").headers.find(h=>h.key==="Cache-Control").value,publicCacheControl);
 assert.equal(config.headers.find(h=>h.source==="/api/:path*").headers.find(h=>h.key==="Cache-Control").value,"no-store");
});

test("privacy notice separates acknowledgment from wallet and tracking consent",()=>{
 const html=readFileSync(new URL("../../../app/index.html",import.meta.url),"utf8");
 assert.match(html,/id="storage-dismiss" type="button"><span data-menu-text="privacyContinue">Continue<\/span><\/button>/);
 assert.match(html,/id="storage-details" type="button"><span data-menu-text="privacySettings">Storage settings<\/span><\/button>/);
 assert.match(html,/does not authorize optional tracking or wallet transactions/);
 assert.match(html,/docs\/privacy\.md/);
});

test("privacy controls belong to Home only",()=>{
 const html=readFileSync(new URL("../../../app/index.html",import.meta.url),"utf8");
 const home=html.match(/<main id="main-menu"[\s\S]*?<\/main>/)?.[0];
 const account=html.match(/<main class="shell"[\s\S]*?<\/main>/)?.[0];
 assert.ok(home&&account);
 for(const id of ["privacy-open","storage-notice","storage-dismiss","storage-details"]){
  const marker='id="'+id+'"';assert.ok(home.includes(marker),id);assert.ok(!account.includes(marker),id);assert.equal(html.split(marker).length-1,1,id);
 }
});
