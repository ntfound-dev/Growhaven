import {WORLD_V013_REALM,validAddress} from "./gno-rpc.mjs";
import {chefRecipes} from "./production-v012-catalog.mjs";
const fail=()=>{throw Error("Invalid estate service state");};
const rows=raw=>{const m=/^\("([^"\\]*)" string\)$/.exec(String(raw).trim());if(!m)fail();const [v,...p]=m[1].split("|");if(v!=="v1")fail();return p;};
const n=(s,max=Number.MAX_SAFE_INTEGER)=>{if(!/^(0|[1-9]\d*)$/.test(s)||!Number.isSafeInteger(Number(s))||Number(s)>max)fail();return Number(s);};
const large=s=>{if(!/^(0|[1-9]\d{0,18})$/.test(s)||BigInt(s)>9223372036854775807n)fail();return s;};
const flag=s=>{if(!["true","false"].includes(s))fail();return s==="true";};
const item=s=>{if(!Object.hasOwn(chefRecipes,s))fail();return s;};
export function parseCafeState(raw){const p=rows(raw);if(p.length!==7)fail();return {open:flag(p[0]),reputation:n(p[1],100),revenue:large(p[2]),playerOrders:large(p[3]),npcCount:n(p[4],6),npcRevenue:n(p[5],60),nextNPC:n(p[6])};}
export function parseCafeMenu(raw){const seen=new Set();return rows(raw).map(row=>{const a=row.split(",");if(a.length!==4)fail();const name=item(a[0]),price=n(a[1],100),stock=n(a[2],1000000000),cap=n(a[3],100);if(!price||!cap||seen.has(name))fail();seen.add(name);return {item:name,price,stock,cap};});}
export function parseCafeQueue(raw){const [cap,used,next,...tickets]=rows(raw),capacity=n(cap,12),occupied=n(used,12);if(tickets.length!==occupied||!capacity)fail();const ids=new Set(),seats=new Set();return {capacity,occupied,nextArrival:n(next),tickets:tickets.map(row=>{const a=row.split(",");if(a.length!==8)fail();const [seat,id]=[n(a[0],11),n(a[1],1000000000)],guest=a[2],name=item(a[3]),price=n(a[4],100),ready=n(a[5]),until=n(a[6]),served=flag(a[7]);if(!id||ids.has(id)||seats.has(seat)||ready>=until||guest&&!validAddress(guest)||guest&&!served||!guest&&!price)fail();ids.add(id);seats.add(seat);return {seat,id,guest,item:name,price,ready,until,served};})};}
export function parseCafeDemand(raw){const p=rows(raw);if(p.length!==4)fail();const [limit,coinLimit,remaining,interval]=p.map(v=>n(v));if(!limit||!coinLimit||!interval)fail();return {limit,coinLimit,remaining,interval};}
export function parseInstallations(raw){const p=rows(raw);if(p.length!==3)fail();return Object.fromEntries(p.map((row,i)=>{const a=row.split(",");if(a.length!==2)fail();const installed=flag(a[0]),capacity=n(a[1],18);if(i<2&&capacity!==(installed?18:12)||i===2&&(capacity>12||capacity%2!==0))fail();return [["henTrough","cowTrough","cafeTable"][i],{installed,capacity}];}));}
export async function readEstateServices(query,account,role){
 if(!validAddress(account)||!["Chef","Craftsman","Rancher"].includes(role))fail();
 if(role==="Chef"){const [state,menu,queue,demand,installations]=await Promise.all([query("CafeState",account).then(parseCafeState),query("CafeMenu",account).then(parseCafeMenu),query("CafeQueue",account).then(parseCafeQueue),query("CafeDemand").then(parseCafeDemand),query("WorkshopInstallationState",account).then(parseInstallations)]);return {state,menu,queue,demand,installations};}
 if(role==="Rancher")return {installations:await query("WorkshopInstallationState",account).then(parseInstallations)};
 return {};
}
export function canQueueCafe(cafe,row,now){const {state,queue,demand}=cafe;return state.open&&row.stock>0&&row.price<=row.cap&&state.npcCount<demand.limit&&queue.occupied<queue.capacity&&now>=queue.nextArrival&&!queue.tickets.some(t=>!t.served&&t.item===row.item&&t.until>now);}
export function canServeCafe(cafe,t,now){const row=cafe.menu.find(r=>r.item===t.item),{state,demand}=cafe;return state.open&&!t.served&&!t.guest&&now>=t.ready&&now<t.until&&now>=state.nextNPC&&!!row&&row.price===t.price&&row.stock>0&&t.price<=row.cap&&state.npcCount<demand.limit&&state.npcRevenue+t.price<=demand.coinLimit&&demand.remaining>=t.price;}

 // Only fungible workshop recipe outputs; professional equipment and V013 NFT fences use the NFT market.
export const workshopOrderItems=Object.freeze(["tool","parts","furniture","plank","ironIngot","cloth","leatherStrap","henTrough","cowTrough","cafeTable"]);
export function parseWorkshopRepairQuote(raw,maker,id){
 if(!validAddress(maker)||!Number.isSafeInteger(id)||id<1||id>1000000000)fail();
 if(String(raw).trim()==='("unavailable" string)')return null;
 const p=rows(raw);if(p.length!==6||p[0]!==maker||n(p[1],1000000000)!==id)fail();
 const price=n(p[2],100),nonce=n(p[3],999999999),uses=n(p[4],1000000000),maxUses=n(p[5],1000000000);
 if(!price||!maxUses||uses>=maxUses)fail();
 return {maker,id,price,nonce,uses,maxUses};
}
export function repairQuoteCommand(quote){
 if(!quote)fail();
 return {action:"BuyWorkshopRepair",args:[quote.maker,quote.id,quote.price,quote.nonce,quote.uses]};
}
