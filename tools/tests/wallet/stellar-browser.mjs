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
const html='<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><button id="run" disabled>Run wallet test</button><p id="status"></p><script type="module" src="/fixture.mjs"></script></body></html>';
const server=createServer(async(req,res)=>{
  try{if(req.url==='/'){res.setHeader('Content-Type','text/html');res.end(html);}
  else if(req.url==='/fixture.mjs'){res.setHeader('Content-Type','text/javascript');res.end(await readFile(join(dir,'fixture.mjs')));}
  else{res.statusCode=404;res.end();}}catch{res.statusCode=500;res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox']});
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
    await page.close();
  }
}finally{await browser?.close();server.close();await rm(dir,{recursive:true,force:true});}
