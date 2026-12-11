import test from "node:test";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {mkdtempSync,readFileSync,writeFileSync,rmSync,readdirSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
test("unsigned V0.1 bundle excludes fixtures, binds exact source and rejects tampering",()=>{
 const temp=mkdtempSync(join(tmpdir(),"gh-release-"));
 const bundle=join(temp,"release"),script="release-tools/prepare/prepare-v01-release.py";
 const run=(...args)=>execFileSync("python3",[script,...args],{stdio:"pipe"});
 try{
  run(bundle);run("--verify",bundle);
  const manifest=JSON.parse(readFileSync(join(bundle,"manifest.json"),"utf8"));
  assert.equal(manifest.release,"growhavenV0.1");
  assert.equal(manifest.broadcast_authorized,false);
  assert.equal(manifest.simulation_verified,false);
  assert.equal(manifest.packages.length,2);
  assert.equal(Object.keys(manifest.packages[0].files).length,26);
  assert.equal(Object.keys(manifest.packages[1].files).length,7);
  for(const name of ["growhaven_v0_1","growhaven_market_v0_1"]){
   assert.ok(readdirSync(join(bundle,name)).every(n=>!n.endsWith("_test.gno")&&!n.startsWith("local_")));
  }
  const p=join(bundle,"growhaven_market_v0_1","market.gno");
  writeFileSync(p,readFileSync(p,"utf8")+"\n// modified\n");
  assert.throws(()=>run("--verify",bundle));
 }finally{rmSync(temp,{recursive:true,force:true});}
});
