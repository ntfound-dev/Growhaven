// Build a local operator-only harness from the existing village dialog.
// No changes to the active Gno or Stellar game pages.
import {build} from 'esbuild';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const out=resolve(process.argv[2]??'session-lab-results/browser');
const village=await readFile(resolve(root,'app/village.html'),'utf8');
let dialog=village.match(/<dialog\b[^>]*id="village-session-dialog"[^>]*>[\s\S]*?<\/dialog>/)?.[0];
if(!dialog)throw Error('Shared village auto-sign dialog missing');
const replacements=[
 ['Supported actions skip repeated approvals. Other actions need Adena.','Only Rest, Sleep and Drink may use this Testnet session. Other actions require wallet approval.'],
 ['Spending limit','Action limit'],['0.5 GNOT','2 recovery actions'],
 ['<li><strong>Realm-wide access:</strong> not just gameplay.</li>','<li><strong>Recovery only:</strong> no asset transfers or purchases.</li>'],
 ['<li>Leaked keys can move assets and Coin.</li>','<li>A leaked session key can use the remaining recovery allowance.</li>'],
 ['<li>GROW and Marketplace excluded.</li>','<li>GROW, marketplace and production actions excluded.</li>'],
 ['Leaving or reloading deletes the local key, not the grant. It lasts until expiry or revocation in Adena.','Reloading loses the local key, not the grant. End the session on-chain to revoke it.'],
 ['I understand the risks and approve realm-wide access.','I approve the limited recovery session.'],
 ['Connect Adena','Connect Stellar wallet']
];
for(const [from,to] of replacements){if(!dialog.includes(from))throw Error('Shared dialog content changed: '+from);dialog=dialog.replace(from,to);}
dialog=dialog.replace('id="v012-session" hidden','id="v012-session"').replace('id="village-session-message" role="status" hidden','id="village-session-message" role="status"').replace('id="village-session-connect" type="button"','id="village-session-connect" type="button" hidden');
dialog=dialog.replace('</div>\n</dialog>','<button type="button" id="lab-check-grant">Check session</button></div>\n</dialog>');
if(!dialog.includes('lab-check-grant')||/Adena|GNOT|realm-wide access/i.test(dialog))throw Error('Stellar panel text incomplete');
await mkdir(out,{recursive:true});
await build({absWorkingDir:root,entryPoints:[resolve(root,'labs/stellar-session-policy/wallet_lab_entry.mjs')],
 outfile:resolve(out,'wallet-lab.mjs'),bundle:true,format:'esm',platform:'browser',target:'es2022',
 nodePaths:process.env.STELLAR_SDK_DIR?[resolve(process.env.STELLAR_SDK_DIR,'node_modules')]:[resolve(root,'packages/wallet/stellar/node_modules')],logLevel:'warning'});
const css=await Promise.all(['game-ui.css','village-session-ui.css'].map(n=>readFile(resolve(root,'app/styles',n),'utf8')));
await writeFile(resolve(out,'shared.css'),css.join('\n'));
await writeFile(resolve(out,'index.html'),`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Growhaven Stellar session lab</title><link rel="stylesheet" href="/shared.css"><style>body{font:16px system-ui;margin:20px;max-width:540px;color:#222;background:#f9f5e8}label,button,input{display:block;margin:8px 0;max-width:100%}button,input{min-height:44px}dialog{max-width:calc(100vw - 32px);box-sizing:border-box}p{overflow-wrap:anywhere}</style></head><body><h1>Growhaven · Stellar Testnet</h1><p>Operator-only wallet test. Use an enrolled disposable smart account with a character. Existing player accounts are not migrated.</p><label>Lab access token<input id="lab-token" type="password" autocomplete="off"></label><button id="lab-connect" disabled>Connect wallet</button><button id="lab-open" disabled>Auto-sign</button><p id="lab-status" role="status">Initializing…</p><section id="lab-recovery" hidden><h2>Recovery</h2><button data-recovery="Rest">Rest</button><button data-recovery="Sleep">Sleep</button><button data-recovery="Drink">Drink</button><button id="lab-receipt">Check recovery receipt</button></section>${dialog}<script type="module" src="/wallet-lab.mjs"></script></body></html>`);
console.log('Local wallet lab built');
