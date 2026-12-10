// V015 candidate ABI helpers. Not registered in production routes or autosign.
export const WORLD_V015_REALM="gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/growhaven_v0_1_5";
export const MARKET_V015_REALM="gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/growhaven_market_v0_1_5";
const roles=["Farmer","Rancher","Chef","Craftsman"];
const ids=["village-style","adventurer","founder",...roles.flatMap(r=>["basic","plus","pro"].map(t=>r.toLowerCase()+"-"+t))];
const fail=()=>{throw Error("Invalid V0.1.5 response");};
const positive=(s,max=1000000000)=>{if(!/^[1-9][0-9]*$/.test(s)||!Number.isSafeInteger(Number(s))||Number(s)>max)fail();return Number(s);};
export function parseProfessionStart(raw){
 if(raw==="uncreated")return {state:"uncreated",role:null,claimed:false};
 const p=raw.split("|");
 if(p.length!==4||p[0]!=="v1")fail();
 const [,state,role,claimed]=p;
 if(state==="AVAILABLE"&&role===""&&claimed==="false")return {state,role:null,claimed:false};
 if(roles.includes(role)&&((state==="SELECTED"&&claimed==="false")||(state==="CLAIMED"&&claimed==="true")))return {state,role,claimed:claimed==="true"};
 return fail();
}
function items(raw){
 if(raw==="")return [];
 const seen=new Set();
 return raw.split(";").map(s=>{const p=s.split(",");if(p.length!==2||!/^[A-Za-z][A-Za-z0-9]{0,31}$/.test(p[0])||seen.has(p[0]))fail();seen.add(p[0]);return {kind:p[0],quantity:positive(p[1],240)};});
}
export function parseGrowPackCatalog(raw){
 const [head,...rows]=raw.split("\n");
 const [version,availability,...extra]=head.split("|");
 if(version!=="v1"||!["AVAILABLE","COMING_SOON"].includes(availability)||extra.length||rows.length!==15)fail();
 const seen=new Set();
 const packs=rows.map(row=>{
  const p=row.split("|");if(p.length!==8)fail();
  const [id,category,role,title,price,count,nftText,stockText]=p;
  if(!ids.includes(id)||seen.has(id)||!title||title.length>64)fail();seen.add(id);
  if(category==="cosmetic"){if(role||!ids.slice(0,3).includes(id))fail();}
  else if(category!=="productive"||!roles.includes(role)||!id.startsWith(role.toLowerCase()+"-"))fail();
  const nfts=items(nftText),stock=items(stockText),nftCount=positive(count,64);
  if(nfts.reduce((sum,x)=>sum+x.quantity,0)!==nftCount||(category==="cosmetic"&&stock.length))fail();
  return {id,category,role:role||null,title,microGrow:positive(price),nftCount,nfts,stock};
 });
 return {version:1,availability,packs};
}
export function parseCosmeticPortfolio(raw){
 if(raw==="uncreated")return {created:false,items:[]};
 const [version,...rows]=raw.split("|");if(version!=="v1"||rows.length>64)fail();
 const seen=new Set(),equipped=new Set();
 const items=rows.map(row=>{
  const p=row.split(",");if(p.length!==4)fail();
  const [n,kind,slot,active]=p,id=positive(n);
  if(seen.has(id)||!/^([A-Za-z][A-Za-z0-9]{0,31})$/.test(kind)||!/^([A-Za-z][A-Za-z0-9]{0,31})$/.test(slot)||!["true","false"].includes(active))fail();
  seen.add(id);if(active==="true"){if(equipped.has(slot))fail();equipped.add(slot);}
  return {id,kind,slot,equipped:active==="true"};
 });
 return {created:true,items};
}
// Pure read-state gate: activation alone is not permission to sign.
export function candidateReleaseReady({world,market,marketInitialized}={}){
 return world==="live"&&market==="live"&&marketInitialized===true;
}
