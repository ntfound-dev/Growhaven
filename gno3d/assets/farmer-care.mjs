import {createRpc,WORLD_V012_REALM} from "../chain/gno-rpc.mjs";
const toolKinds=["hoe","sickle","wateringCan","sprayer","irrigationKit"];
const label=s=>s.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,x=>x.toUpperCase());
function parts(raw,version){const m=/^\("([^"\\]*)" string\)$/.exec(raw.trim());if(!m)throw Error("Invalid Farmer response");const p=m[1].split("|");if(p.shift()!==version)throw Error("Unsupported Farmer response");return p;}
function integer(s,max=Number.MAX_SAFE_INTEGER){if(!/^\d+$/.test(s)||!Number.isSafeInteger(Number(s))||Number(s)>max)throw Error("Invalid Farmer number");return Number(s);}
function bool(s){if(!["true","false"].includes(s))throw Error("Invalid Farmer flag");return s==="true";}
export function starterLandTitle(p){return p?.starter?.state==="CLAIMED"&&p.starter.role==="Farmer"&&Number.isSafeInteger(p.propertyId)&&p.propertyId>0?{id:p.propertyId,plots:6}:null;}
export function parseWeather(raw){const p=parts(raw,"v1");if(p.length!==2||!["sunny","rain","drought","heavyRain"].includes(p[0]))throw Error("Invalid weather");return {kind:p[0],until:integer(p[1])};}
export function parseFieldCare(raw){const p=parts(raw,"v1");if(p.length!==7)throw Error("Invalid field care");return {ready:integer(p[0]),moisture:integer(p[1],100),fertility:integer(p[2],100),pests:bool(p[3]),disease:bool(p[4]),sprayed:bool(p[5]),treated:bool(p[6])};}
export function parseFarmEquipment(raw){const p=parts(raw,"v2"),ids=new Set(),kinds=new Set();if(p.length>5)throw Error("Invalid equipment count");return p.map(row=>{const a=row.split(",");if(a.length!==5||!toolKinds.includes(a[1]))throw Error("Invalid tool");const id=integer(a[0],1000000000),max=integer(a[3],100),uses=integer(a[2],max);if(!id||max!==(a[1]==="irrigationKit"?24:50)||ids.has(id)||kinds.has(a[1]))throw Error("Invalid tool ownership");ids.add(id);kinds.add(a[1]);return {id,kind:a[1],uses,max,listed:bool(a[4])};});}
export function careCommands({care,bed,stock,now,index}){if(!care||!bed?.job?.ready||care.ready!==bed.job.ready||bed.source!=="land")return [];const out=[];if(!care.sprayed&&stock?.pesticide>0)out.push({label:"Spray crop",action:"SprayCrop",args:["land",index]});if(!care.treated&&stock?.cropMedicine>0)out.push({label:"Treat crop",action:"TreatCrop",args:["land",index]});if(bed.kind==="wheat"&&care.ready*1000<=now)out.push({label:"Harvest with straw",action:"HarvestWheatWithStraw",args:[index]});return out;}
export function mountFarmerCare({root,dialog,getState,getIndex,getBed,submit,rpc=createRpc()}){
 let request=0;
 function reset(){request++;root.hidden=true;root.replaceChildren();}
 async function refresh(){
  reset();const s=getState(),index=getIndex(),scope=s?.scope,bed=getBed(index);
  if(scope?.realm!==WORLD_V012_REALM||!starterLandTitle(s.profile))return;
  const ticket=request,doc=root.ownerDocument;root.hidden=false;
  const add=(tag,text,parent=root)=>{const el=doc.createElement(tag);el.textContent=text;parent.append(el);return el;};
  add("h3","Field care & equipment");add("p","Reading Onyx…");
  const query=(method,arg)=>rpc.queryRealm(scope.realm,method,arg);
  const results=await Promise.allSettled([query("WeatherState").then(parseWeather),bed?.source==="land"?query("FieldCareState",[scope.account,"land",index]).then(parseFieldCare):Promise.resolve(null),query("FarmEquipmentState",scope.account).then(parseFarmEquipment)]);
  const current=getState();if(ticket!==request||!dialog.open||current?.scope?.account!==scope.account||current.scope.realm!==scope.realm||getIndex()!==index)return;
  const value=i=>results[i].status==="fulfilled"?results[i].value:null,weather=value(0),care=value(1),tools=value(2);root.replaceChildren();
  add("h3","Field care");add("p",weather?"Weather: "+label(weather.kind):"Weather unavailable");
  if(care){add("p","Moisture "+care.moisture+"% · Fertility "+care.fertility+"%");add("p",care.ready?(care.pests?"Pests detected":"No pests")+" · "+(care.disease?"Disease detected":"No disease"):"Empty field");}else add("p","Field care unavailable");
  const stock=current.profile?.business?.stock;
  function button(command,parent=root){const b=add("button",command.label,parent);b.type="button";b.disabled=!!current.busy||!!current.pending;b.onclick=()=>{const latest=getState();if(ticket!==request||!dialog.open||latest?.scope?.account!==scope.account||latest.scope.realm!==scope.realm||latest.busy||latest.pending||!starterLandTitle(latest.profile)||getIndex()!==index)return;if(command.action!=="RepairFarmTool"&&getBed(index)?.job?.ready!==care?.ready)return;submit({action:command.action,args:command.args});};}
  for(const cmd of careCommands({care,bed,stock,index,now:Date.now()}))button(cmd);
  add("h3","Equipment NFTs");
  if(!tools){add("p","Equipment unavailable");return;}
  if(!tools.length)add("p","No Farmer equipment owned");
  for(const t of tools){const row=add("div","");row.className="farmer-care-row";add("span",label(t.kind)+" #"+t.id+" · "+t.uses+"/"+t.max+(t.listed?" · Listed":""),row);if(!t.listed&&t.uses<t.max&&stock?.parts>0)button({label:"Repair · 1 Parts",action:"RepairFarmTool",args:[t.id]},row);}
 }
 return {refresh,reset};
}
