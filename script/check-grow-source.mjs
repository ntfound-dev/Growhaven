import {auditTarget} from "./audit-onyx-deployments.mjs";
const result=await auditTarget("grow");
if(result.status!=="live"||result.source!=="listed source bytes match"||result.read!=="verified"||!["(0 int64)","(100000000000000 int64)"].includes(result.totalSupply))throw Error("GROW live source/supply proof unavailable");
console.log("GROW listed source bytes and public reads verified; supply:",result.totalSupply);
console.log("No deployment receipt, initialization transaction or wallet compatibility inferred.");
