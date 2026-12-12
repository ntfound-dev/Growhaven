import {createLocalPresenceGateway} from "../../../server/realtime/local-gateway.mjs";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
const exec=promisify(execFile);
const store=async command=>{const {stdout}=await exec("redis-cli",["-h","127.0.0.1","-p","6379","--json",...command.map(String)],{timeout:4000,maxBuffer:1048576});return JSON.parse(stdout);};
const gateway=createLocalPresenceGateway({store});
const port=await gateway.listen(Number(process.env.REALTIME_PORT??4175));
console.log("Local presence gateway: ws://127.0.0.1:"+port+"/presence");
for(const signal of ["SIGINT","SIGTERM"])process.once(signal,async()=>{await gateway.close();});
