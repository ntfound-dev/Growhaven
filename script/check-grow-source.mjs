import {auditTarget} from "./audit-onyx-deployments.mjs";
import {fileURLToPath} from "node:url";
import {resolve} from "node:path";
export function assertGrowSource(result,{requireInitialized=false}={}){
 if(result.status!=="live")throw Error("GROW package not live: "+result.status+"; inspect GPAS, never redeploy an existing package");
 if(result.source!=="listed source bytes match")throw Error("GROW source proof unavailable: "+(result.mismatches??[]).join(", "));
 if(result.read!=="verified")throw Error("GROW public read proof unavailable: "+(result.readFailure??result.read));
 if(!["uninitialized","unregistered","ready"].includes(result.tokenReadiness))throw Error("GROW supply/registry proof unavailable: "+result.tokenReadiness);
 if(requireInitialized&&result.tokenReadiness!=="ready")throw Error("GROW must be initialized and registered before World Full simulation");
}
export function assertGrowStage(result,stage){
 assertGrowSource(result,{requireInitialized:stage==="ready"});
 if(!["uninitialized","unregistered","ready"].includes(stage)||result.tokenReadiness!==stage)throw Error("GROW stage mismatch; expected "+stage+", got "+result.tokenReadiness);
}
async function main(){
 const args=process.argv.slice(2);
 if(args.length>1||(args.length===1&&!["--require-initialized","--expect-uninitialized","--expect-unregistered"].includes(args[0])))throw Error("Unexpected verification option");
 const result=await auditTarget("grow");
 // Public fields only; print even when the release gate rejects the result.
 console.log("GROW public verification:",JSON.stringify(result));
 if(args[0]==="--expect-uninitialized")assertGrowStage(result,"uninitialized");
 else if(args[0]==="--expect-unregistered")assertGrowStage(result,"unregistered");
 else assertGrowSource(result,{requireInitialized:args[0]==="--require-initialized"});
 console.log("GROW listed source bytes and public reads verified; supply:",result.totalSupply);
 console.log("GROW token readiness:",result.tokenReadiness);
 console.log("No deployment receipt, initialization transaction or wallet compatibility inferred.");
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await main();
