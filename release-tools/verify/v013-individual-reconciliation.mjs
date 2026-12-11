// Read-only migration inventory and token adoption probe. No signing or secrets.
import {writeFile} from "node:fs/promises";
const rpcURL="https://rpc.onyx.testnets.gno.land:443";
const chain="onyx-1";
const prefix="gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/";
const world=prefix+"growhaven_v0_1_2", market=prefix+"growhaven_market_v0_1_2";
const anchored=process.argv.includes("--anchored");
const result={chain,mode:anchored?"height-pinned public snapshot probe; not migration authorization":"bounded individual reconciliation, not migration authorization",players:[],errors:[]};
let queryHeight=0;
let verifiedHeightResponses=0;
async function rpc(method,params={}){
 const res=await fetch(rpcURL,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method,params}),signal:AbortSignal.timeout(12000)});
 if(!res.ok)throw Error("HTTP "+res.status);
 const b=await res.json();if(b.error||!b.result)throw Error("RPC "+method+" failed");return b.result;
}
async function height(){
 const s=await rpc("status");if(s.node_info?.network!==chain||s.sync_info?.catching_up!==false)throw Error("Wrong or unsynced network");
 const n=Number(s.sync_info.latest_block_height);if(!Number.isSafeInteger(n)||n<1)throw Error("Invalid height");return n;
}
// Gno ResultBlock places the block ID under block_meta, unlike newer Tendermint RPCs.
async function blockIdentity(height){
 const b=await rpc("block",{height:String(height)});
 const header=b.block_meta?.header??b.block?.header;
 const hash=b.block_meta?.block_id?.hash??b.block_id?.hash;
 if(String(header?.height)!==String(height)||header?.chain_id!==chain||typeof hash!=="string"||!hash)throw Error("Snapshot block identity unavailable: Gno block metadata");
 if(b.block?.header&&String(b.block.header.height)!==String(height))throw Error("Inconsistent block headers");
 return {height,blockHash:hash};
}
async function query(path,data){
 const r=await rpc("abci_query",{path,data:Buffer.from(data).toString("base64"),height:String(queryHeight),prove:false});
 if(anchored){
  const reported=r.response?.Height??r.response?.height??r.response?.ResponseBase?.Height;
  if(String(reported)!==String(queryHeight))throw Error("Historical response height not independently confirmed");
  verifiedHeightResponses++;
 }
 const b=r.response?.ResponseBase;
 if(!b||b.Error!==null||typeof b.Data!=="string")throw Error("Query rejected: "+path);
 return Buffer.from(b.Data,"base64").toString("utf8").trim();
}

const read=async(realm,expr)=>{try{return await query("vm/qeval",realm+"."+expr);}catch(e){throw Error("Read failed: "+expr.split("(")[0]+": "+e.message);}};
function scalar(v,type){
 const m=v.match(new RegExp("^\\((\\d+) "+type+"\\)$"));
 if(!m||!Number.isSafeInteger(Number(m[1])))throw Error("Invalid scalar: "+type);
 return Number(m[1]);
}
function str(v){
 const m=v.match(/^\("(.*)" string\)$/s);
 if(!m)throw Error("Unexpected string response");return m[1];
}
// qeval can render named address types differently from ordinary strings.
 // Accept one and only one complete, checksummed Onyx address; profile/ledger
 // ownership is independently compared by the caller.
function address(v){
 const matches=v.match(/(?<![a-z0-9])g1[qpzry9x8gf2tvdw0s3jn54khce6mua7l]{38}(?![a-z0-9])/g)||[];
 if(matches.length!==1)throw Error("Invalid address response shape: "+v.replace(/[a-z0-9]{20,}/gi,"[redacted]").slice(0,120));
 const value=matches[0], alphabet="qpzry9x8gf2tvdw0s3jn54khce6mua7l";
 let chk=1;
 for(const x of [3,0,7,...[...value.slice(2)].map(c=>alphabet.indexOf(c))]){
  const top=chk>>>25;
  chk=((chk&0x1ffffff)<<5)^x;
  for(let i=0;i<5;i++)if((top>>>i)&1)chk^=[0x3b6a57b2,0x26508e6d,0x1ea119fa,0x3d4233dd,0x2a1462b3][i];
 }
 if(chk!==1)throw Error("Invalid address checksum");
 return value;
}
function tuple(v,version,min){
 const a=v.split("|");if(a[0]!==version||a.length<min)throw Error("Invalid "+version+" response");return a;
}
const q=JSON.stringify;
async function run(){
 result.startHeight=await height();
 if(anchored){
  queryHeight=result.startHeight;
  result.anchor=await blockIdentity(queryHeight);
 }
 for(const realm of [world,market]){
  if(JSON.parse(await query("vm/qpkgmeta_json",realm)).status!=="live")throw Error("Source not live");
 }
 const count=scalar(await read(world,"CharacterCount()"),"int");
 const farmCount=scalar(await read(world,"FarmCount()"),"int");
 if(count>20||farmCount>count)throw Error("Individual reconciliation scope exceeded");
 const supply=tuple(str(await read(world,"CoinSupply()")),"v1",4);
 const outstanding=Number(supply[3]);
 if(!Number.isSafeInteger(outstanding)||outstanding<0||Number(supply[1])-Number(supply[2])!==outstanding)throw Error("Invalid Coin supply");
 result.totals={count,farmCount,coinOutstanding:outstanding};
 let coins=0,farms=0;
 const owners=new Set(),names=new Set(),tools=new Map(),properties=new Map();
 for(let id=1;id<=count;id++){
  const owner=address(await read(world,"CharacterOwner("+id+")"));
  if(owners.has(owner))throw Error("Duplicate character owner");owners.add(owner);
  const profile=tuple(str(await read(world,"CharacterProfile("+q(owner)+")")),"v1",8);
  if(Number(profile[1])!==id||profile[2]!==owner||names.has(profile[3].toLowerCase()))throw Error("Profile index mismatch");
  names.add(profile[3].toLowerCase());
  const row={id,owner,profile:profile.join("|"),reads:{}};
  result.players.push(row);
  const inventory=str(await read(world,"Inventory("+q(owner)+")"));
  row.reads.Inventory=inventory;
  if(inventory==="unclaimed")continue;
  farms++;
  const v=tuple(inventory,"v2",3)[2].split(",").map(Number);
  if(v.length!==9||v.some(n=>!Number.isSafeInteger(n)||n<0))throw Error("Invalid inventory balances");
  coins+=v[0]+v[1];
  const fns=["TutorialState","StarterPackState","LandState","LandCropState","BusinessState","Needs","RecoveryState","Production","FarmerExtraInventory","KitchenInventory","WorkshopInventory","PropertyPortfolio","FarmEquipmentState","RanchEquipmentState","ChefEquipmentState","CraftsmanEquipmentState","AssetPortfolio","VehicleState","OrderCapacity","BusinessCashFlow"];
  const vals=await Promise.all(fns.map(fn=>read(world,fn+"("+q(owner)+")").then(str)));
  for(let i=0;i<fns.length;i++)row.reads[fns[i]]=vals[i];
  for(const fn of ["FarmEquipmentState","RanchEquipmentState","ChefEquipmentState","CraftsmanEquipmentState"]){
   for(const item of tuple(row.reads[fn],"v2",1).slice(1)){
    const [tid,kind,uses,max,listed]=item.split(",");
    if(!/^[1-9]\d*$/.test(tid)||tools.has(tid)||!kind||Number(uses)<0||Number(uses)>Number(max)||!["true","false"].includes(listed))throw Error("Invalid tool portfolio");
    tools.set(tid,owner);
    if(address(await read(world,"ToolOwnerOf("+q(tid)+")"))!==owner)throw Error("Tool ownership mismatch");
   }
  }
  for(const item of tuple(row.reads.PropertyPortfolio,"v1",1).slice(1)){
   const [tid]=item.split(",");
   if(!/^[1-9]\d*$/.test(tid)||properties.has(tid))throw Error("Invalid property portfolio");
   properties.set(tid,owner);
   if(address(await read(world,"PropertyOwnerOf("+q(tid)+")"))!==owner)throw Error("Property ownership mismatch");
  }
  for(const role of ["Farmer","Rancher","Chef","Craftsman"]){
   row.reads["Facility:"+role]=str(await read(world,"FacilityState("+q(owner)+","+q(role)+")"));
  }
 }
 const toolSupply=scalar(await read(world,"ToolTotalSupply()"),"int64");
 const propertySupply=scalar(await read(world,"PropertyTotalSupply()"),"int64");
 const animalSupply=scalar(await read(world,"TotalSupply()"),"int64");
 const vehicleSupply=scalar(await read(world,"VehicleTotalSupply()"),"int64");
 Object.assign(result.totals,{reconciledFarms:farms,reconciledCoin:coins,toolSupply,propertySupply,animalSupply,vehicleSupply,reconciledTools:tools.size,reconciledProperties:properties.size});
 if(farms!==farmCount||coins!==outstanding||tools.size!==toolSupply||properties.size!==propertySupply||animalSupply!==0||vehicleSupply!==0)throw Error("Asset reconciliation mismatch or unsupported collection");
 for(const [realm,fn] of [[world,"OrderCount"],[world,"BarterCount"],[market,"ListingCount"],[market,"NFTListingCount"],[market,"GrowOrderCount"]]){
  const n=scalar(await read(realm,fn+"()"),"int");
  result.totals[fn]=n;
  if(n!==0)throw Error("Nonempty historical obligations require separate review");
 }
 result.custody=str(await read(market,"GrowCustodyState()"));
 if(result.custody!=="v1|0|0|0|0")throw Error("Nonzero market custody");
 result.endHeight=await height();
 result.stableHeight=result.startHeight===result.endHeight;
 if(anchored){
  const block=await blockIdentity(queryHeight);
  if(block.blockHash!==result.anchor.blockHash)throw Error("Anchor changed");
  result.verifiedHeightResponses=verifiedHeightResponses;
  result.heightPinned=true;
 }
 result.reconciled=true;
 // No automatic import. Multiple latest-state queries are not a state proof,
 // even if both height observations are equal. Full private state not exposed.
}
try{await run();}catch(e){result.errors.push(e.message);}
await writeFile(anchored?"v013-anchored-public-snapshot.json":"v013-individual-reconciliation.json",JSON.stringify(result,null,2)+"\n");
console.log(JSON.stringify({startHeight:result.startHeight,endHeight:result.endHeight,stableHeight:result.stableHeight,anchor:result.anchor,heightPinned:result.heightPinned===true,verifiedHeightResponses,totals:result.totals,reconciled:result.reconciled===true,errors:result.errors},null,2));
if(result.errors.length||result.reconciled!==true)process.exitCode=1;
