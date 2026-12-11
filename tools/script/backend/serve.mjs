import {createServer} from "node:http";
import {createLocalApi} from "./local-api.mjs";

const port=Number(process.env.PORT||process.env.BE_PORT||4174);
const api=createLocalApi();
createServer(async(req,res)=>{
 try{
  if(!await api(req,res))res.writeHead(404).end("Not found");
 }catch{
  if(!res.headersSent)res.writeHead(500);
  res.end();
 }
}).listen(port,"127.0.0.1",()=>console.log("Growhaven API: http://127.0.0.1:"+port+"/api/village-presence"));
