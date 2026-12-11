import {mkdtemp,readFile,writeFile,copyFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {validAddress,GNO_CHAIN_ID,GNO_RPC} from "../../../app/chain/gno-rpc.mjs";
const address=process.argv[2],key=process.argv[3]??"growhaven";
if(!validAddress(address)||!/^[a-zA-Z0-9_-]+$/.test(key??"")) {
  console.error("Usage: node tools/release/prepare/prepare-gno.mjs <public-g1-address> [gnokey-name]");
  process.exit(1);
}
const realm="gno.land/r/"+address+"/valley";
const dir=await mkdtemp(join(tmpdir(),"growhaven-realm-"));
for(const name of ["farm.gno","valley.gno","valley_test.gno"])await copyFile(new URL("../../../contracts/gno/legacy/realm/"+name,import.meta.url),join(dir,name));
const module=await readFile(new URL("../../../contracts/gno/legacy/realm/gnomod.toml",import.meta.url),"utf8");
await writeFile(join(dir,"gnomod.toml"),module.replace(/^module\s*=.*$/m,'module = "'+realm+'"'));
const quote=s=>"'"+s.replaceAll("'","'\\''")+"'";
console.log("Prepared realm: "+realm+"\nSource directory: "+dir+"\nOriginal repository unchanged. No transaction sent.");
console.log("\nTest locally: (cd "+quote(dir)+" && gno test -v .)");
console.log("Check funds: gnokey query bank/balances/"+address+" -remote "+GNO_RPC);
console.log("Use the official addpkg workflow with your chosen testnet gas and deposit limits:");
console.log("gnokey maketx addpkg -pkgpath "+realm+" -pkgdir "+quote(dir)+" -chainid "+GNO_CHAIN_ID+" -remote "+GNO_RPC+" -gas-fee <fee-in-ugnot> -gas-wanted <gas-limit> "+key);
