// Node-only test lab adapter. No key, RPC, passkey or transaction submission.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFileSync} from 'node:fs';

export async function loadKitDigest(directory){
  if(!directory)throw Error('Pinned SDK directory required');
  const root=resolve(directory,'node_modules/smart-account-kit');
  const manifest=JSON.parse(readFileSync(resolve(root,'package.json'),'utf8'));
  if(manifest.version!=='0.11.1'||manifest.name!=='smart-account-kit')
    throw Error('Unexpected Smart Account Kit version');
  const {computeEntryAuthDigest}=await import(pathToFileURL(resolve(root,'dist/index.js')).href);
  if(typeof computeEntryAuthDigest!=='function')throw Error('Smart Account Kit digest helper unavailable');
  return (passphrase,entry,expiration,ruleIds,scheme)=>{
    if(passphrase!=='Test SDF Network ; September 2015'||scheme!=='preimage-v1'||
      !Array.isArray(ruleIds)||ruleIds.length!==1||!Number.isInteger(ruleIds[0])||ruleIds[0]<=0)
      throw Error('Unsupported Smart Account Kit scope');
    return new Uint8Array(computeEntryAuthDigest(passphrase,entry,expiration,ruleIds,scheme).authDigest);
  };
}
