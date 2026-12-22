import {build} from 'esbuild';
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import assert from 'node:assert/strict';
const dir=await mkdtemp(join(tmpdir(),'stellar-browser-'));
const sdkDir=process.env.STELLAR_SDK_DIR;
if(!sdkDir)throw Error('Missing isolated SDK directory');
const options={bundle:true,format:'esm',platform:'browser',target:'es2022',nodePaths:[resolve(sdkDir,'node_modules')],logLevel:'warning'};
await build({...options,entryPoints:['packages/wallet/stellar/browser-entry.mjs'],outfile:join(dir,'stellar-wallet.mjs')});
await build({...options,entryPoints:['tools/tests/wallet/stellar-browser-fixture.mjs'],outfile:join(dir,'fixture.mjs')});
await build({...options,entryPoints:['tools/tests/wallet/stellar-browser-session-fixture.mjs'],outfile:join(dir,'session-fixture.mjs')});
const village=await readFile(resolve('app/village.html'),'utf8');
let sessionDialog=village.match(/<dialog\b[^>]*id="village-session-dialog"[^>]*>[\s\S]*?<\/dialog>/)?.[0];
if(!sessionDialog)throw Error('Shared dialog missing');
sessionDialog=sessionDialog.replace('id="v012-session" hidden','id="v012-session"').replace('id="village-session-message" role="status" hidden','id="village-session-message" role="status"').replace('</dialog>','<button id="fixture-check" type="button">Check session</button></dialog>');
const sessionHTML='<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>'+sessionDialog+'<script type="module" src="/session-fixture.mjs"></script></body></html>';
const html='<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><button id="run" disabled>Run wallet test</button><p id="status"></p><script type="module" src="/fixture.mjs"></script></body></html>';
const server=createServer(async(req,res)=>{
  try{if(req.url==='/'){res.setHeader('Content-Type','text/html');res.end(html);}
  else if(req.url==='/session'){res.setHeader('Content-Type','text/html');res.end(sessionHTML);}
  else if(req.url==='/session-fixture.mjs'){res.setHeader('Content-Type','text/javascript');res.end(await readFile(join(dir,'session-fixture.mjs')));}
  else if(req.url==='/fixture.mjs'){res.setHeader('Content-Type','text/javascript');res.end(await readFile(join(dir,'fixture.mjs')));}
  else{res.statusCode=404;res.end();}}catch{res.statusCode=500;res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
  for(const viewport of [{width:1280,height:800},{width:390,height:844}]){
    const page=await browser.newPage({viewport,isMobile:viewport.width<500,hasTouch:viewport.width<500});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto('http://127.0.0.1:'+server.address().port);
    // Wait for fixture initialization; report module errors rather than a misleading timeout.
    await page.waitForFunction(()=>!document.getElementById('run').disabled,{}, {timeout:30000}).catch(error=>{throw Error('Browser fixture failed to initialize: '+(errors.join('; ')||error.message));});
    await page.locator('#run').click();
    await page.waitForFunction(()=>!!window.browserResult,{},{timeout:30000});
    const result=await page.evaluate(()=>window.browserResult);
    assert.equal(result.error,undefined,result.error);
    assert.equal(result.checks.length,9);
    assert.deepEqual(errors,[]);
    console.log('Browser '+viewport.width+': '+result.checks.length+' checks passed');
    await page.goto('http://127.0.0.1:'+server.address().port+'/session');
    await page.waitForFunction(()=>window.fixtureReady===true);
    const start=page.locator('#v012-session-enable'),end=page.locator('#v012-session-end'),check=page.locator('#fixture-check'),consent=page.locator('#village-session-consent'),duration=page.locator('.session-duration select');
    assert.deepEqual(await duration.locator('option').evaluateAll(es=>es.map(e=>e.value)),['20','30','60']);
    assert.equal(await start.isDisabled(),true);
    await consent.check();await duration.selectOption('30');assert.equal(await consent.isChecked(),false);
    await consent.check();await start.click();await check.waitFor({state:'visible'});
    assert.deepEqual((await page.evaluate(()=>window.fixture.stats())).starts,[[30,2]]);
    await check.click();await end.waitFor({state:'visible'});
    assert.match(await page.locator('#village-session-message').textContent(),/2 recovery actions/);
    await page.evaluate(()=>window.fixture.expire());assert.match(await page.locator('#village-session-message').textContent(),/expired/);assert.equal(await end.isEnabled(),true);
    await end.click();await check.waitFor({state:'visible'});await check.click();await start.waitFor({state:'visible'});
    assert.equal(await start.isDisabled(),true);
    // A delayed inspection must never resurrect state after an identity change.
    await page.evaluate(()=>{window.fixture.hold();void window.fixture.refresh();});
    await page.evaluate(()=>{window.fixture.invalidate();window.fixture.release();});
    await page.waitForFunction(()=>document.getElementById('fixture-check').disabled===false);
    assert.match(await page.locator('#village-session-message').textContent(),/Wallet changed/);
    assert.equal(await start.isDisabled(),true);
    assert.equal((await page.evaluate(()=>window.fixture.stats())).ends,1);
    assert.deepEqual(errors,[]);
    console.log('Browser '+viewport.width+': session panel consent, grant receipt, expiry, revoke, stale response passed');
    await page.close();
  }
}finally{await browser?.close();server.close();await rm(dir,{recursive:true,force:true});}
