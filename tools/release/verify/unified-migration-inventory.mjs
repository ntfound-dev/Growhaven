// Aggregate read-only release inventory. Not a migration snapshot or import.
import {writeFile} from "node:fs/promises";
import {readOnyxRpc} from "./read-onyx-rpc.mjs";
import {WORLD_V013_REALM,MARKET_V013_REALM,MARKET_V013_ACTOR,GROW_REALM} from "../../../app/chain/gno-rpc.mjs";
const candidate=WORLD_V013_REALM.replace(/_3$/,"_5_5");
const out=process.argv[2];if(!out)throw Error("Expected output file");
const report={chain:"onyx-1",sourceCommit:process.env.GITHUB_SHA??null,mode:"aggregate height-pinned observations, not migration authorization",broadcastAuthorized:false,migrationAuthorized:false,errors:[],reads:{},meta:{}};
const rpc=readOnyxRpc;
function scalar(raw){const m=raw.match(/^\((\d+) int(?:64)?\)$/);if(!m)throw Error("Invalid scalar");return m[1];}
function wire(raw){const m=raw.match(/^\("([^"\\]*)" string\)$/);if(!m)throw Error("Invalid wire response");return m[1];}
function numbers(raw,length){const p=wire(raw).split("|");if(p.length!==length+1||p.shift()!=="v1"||p.some(x=>!/^\d+$/.test(x)))throw Error("Invalid accounting tuple");return p.map(BigInt);}
async function main(){
 const status=await rpc("status");
 if(status.node_info?.network!==report.chain||status.sync_info?.catching_up!==false)throw Error("Wrong or unsynced network");
 const height=String(status.sync_info.latest_block_height);
 if(!/^[1-9]\d*$/.test(height))throw Error("Invalid height");
 report.requestedHeight=height;
 const block=await rpc("block",{height});
 const header=block.block_meta?.header??block.block?.header;
 const hash=block.block_meta?.block_id?.hash??block.block_id?.hash;
 if(String(header?.height)!==height||header?.chain_id!==report.chain||typeof hash!=="string"||!hash)throw Error("Block identity unavailable");
 report.blockHash=hash;report.confirmedResponseHeights=0;report.unconfirmedResponseHeights=0;
 async function query(path,data){
  const r=await rpc("abci_query",{path,data:Buffer.from(data).toString("base64"),height,prove:false});
  const reported=r.response?.Height??r.response?.height??r.response?.ResponseBase?.Height;
  if(reported===undefined||reported===null||String(reported)==="0")report.unconfirmedResponseHeights++;
  else if(String(reported)!==height)throw Error("Query returned a different height");
  else report.confirmedResponseHeights++;
  const b=r.response?.ResponseBase;
  if(!b||b.Error!==null||typeof b.Data!=="string")throw Error("Rejected "+path);
  return Buffer.from(b.Data,"base64").toString("utf8").trim();
 }
 for(const [label,realm,expected] of [["world",WORLD_V013_REALM,"live"],["market",MARKET_V013_REALM,"live"],["grow",GROW_REALM,"live"],["candidate",candidate,"absent"]]){
  const status=JSON.parse(await query("vm/qpkgmeta_json",realm)).status;
  report.meta[label]={realm,status};if(status!==expected)throw Error("Unexpected package state: "+label);
 }
 async function read(label,realm,fn){
  try{const v=await query("vm/qeval",realm+"."+fn+"()");report.reads[label+"."+fn]=v;return v;}
  catch(e){report.errors.push({label,fn,error:e.message});return null;}
 }
 // Fixed aggregate functions, no account enumeration and no signing.
 for(const fn of ["CharacterCount","FarmCount","CoinSupply","TotalSupply","ToolTotalSupply","PropertyTotalSupply","VehicleTotalSupply","OrderCount","BarterCount"])await read("world",WORLD_V013_REALM,fn);
 for(const fn of ["MarketActor","GrowCustodyState","ConversionPoolState","ListingCount","NFTListingCount","GrowOrderCount"])await read("market",MARKET_V013_REALM,fn);
 await read("grow",GROW_REALM,"TotalSupply");
 if(report.errors.length)throw Error("Incomplete aggregate inventory");
 const q=report.reads;
 const [issued,spent,outstanding]=numbers(q["world.CoinSupply"],3);
 if(issued-spent!==outstanding)throw Error("Coin accounting mismatch");
 const [pool,orders,balance,surplus]=numbers(q["market.GrowCustodyState"],4);
 if(pool+orders+surplus!==balance)throw Error("Market custody mismatch");
 const [,available,,funded,paid]=numbers(q["market.ConversionPoolState"],5);
 if(available!==pool||funded-paid!==pool)throw Error("Conversion accounting mismatch");
 if(wire(q["market.MarketActor"])!==MARKET_V013_ACTOR)throw Error("Market actor mismatch");
 if(BigInt(scalar(q["world.FarmCount"]))>BigInt(scalar(q["world.CharacterCount"])))throw Error("Farm count mismatch");
 for(const key of ["world.TotalSupply","world.ToolTotalSupply","world.PropertyTotalSupply","world.VehicleTotalSupply","world.OrderCount","world.BarterCount","market.ListingCount","market.NFTListingCount","market.GrowOrderCount","grow.TotalSupply"])scalar(q[key]);
 report.completeAggregateReads=true;
 report.heightIndependentlyConfirmed=report.unconfirmedResponseHeights===0;
 report.note="Outstanding balances and rights stay in their original realm. Aggregate totals do not identify individual owners, active order rows, or authorize migration. If response heights are not confirmed, do not treat this as an anchored snapshot.";
}
try{await main();}catch(e){report.errors.push({error:e.message});process.exitCode=1;}
console.log(JSON.stringify(report,null,2));await writeFile(out,JSON.stringify(report,null,2)+"\n");
