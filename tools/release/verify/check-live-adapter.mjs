import {createRpc} from "../../../app/chain/gno-rpc.mjs";
import {DEPLOYED_REALM} from "../../../app/chain/gno.mjs";
const rpc=createRpc();
const address=DEPLOYED_REALM.split("/")[2];
const status=await rpc.status();
const snapshot=await rpc.readFarm(DEPLOYED_REALM,address);
const tx=await rpc.transaction("bDqtN3TDId6Kkqum4Isi5TB94U3E69E0KhqE7WOcC84=");
if(tx.status!=="confirmed"||tx.height!==1553154)throw Error("Deployment receipt not confirmed by frontend transport");
console.log("Live frontend transport verified:",status.chainId,"height",status.height,"snapshot claimed",snapshot.claimed,"deployment receipt",tx.status);
