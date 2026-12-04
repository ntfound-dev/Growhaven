import {validAddress} from "./gno-rpc.mjs";
export const GROW_REALM="gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/grow";
export const GROW_UNIT=1000000n;
export const GROW_MAX=100000000n*GROW_UNIT;
const I64=9223372036854775807n;
// Keep all monetary values exact, including native amounts above JS safe integer.
function amount(value,max=I64){
 if(typeof value!=="string"||!/^(0|[1-9][0-9]{0,18})$/.test(value))throw Error("Invalid GROW amount");
 const n=BigInt(value);if(n>max)throw Error("GROW amount out of range");return n;
}
export function parseGrowAmount(text,max=I64){
 const m=/^\(([0-9]+) int64\)$/.exec(text.trim());if(!m)throw Error("Invalid GROW amount response");return amount(m[1],max);
}
function fields(text){
 const m=/^\("([^"\\]*)" string\)$/.exec(text.trim());if(!m)throw Error("Invalid GROW state response");return m[1].split("|");
}
export function parsePresaleState(text){
 const p=fields(text);if(p.length!==5||p[0]!=="v1")throw Error("Invalid presale state");
 const [price,limit,closes,proceeds]=p.slice(1).map(v=>amount(v));
 if(limit>20000000n||(!price&&(limit||closes||proceeds))||(price&&(!limit||!closes||price>I64/20000000n)))throw Error("Inconsistent presale state");
 return {price,limit,closes,proceeds};
}
export function parsePresaleDecision(text){
 const m=/^\(([012]) int\)$/.exec(text.trim());if(!m)throw Error("Invalid presale decision");return ["pending","finalized","canceled"][Number(m[1])];
}
export function parseSaleGrant(text){
 const p=fields(text);if(p.length===1&&p[0]==="missing")return null;
 if(p.length!==4||p[0]!=="v1")throw Error("Invalid sale grant");
 const [total,released,available]=p.slice(1).map(v=>amount(v,GROW_MAX));
 if(!total||released+available>total)throw Error("Invalid sale accounting");
 return {total,released,available};
}
// Candidate only. No wallet invocation here. A future verified adapter must
// independently obtain the quote, recheck scope and obtain user approval.
export function growCall(account,realm,command){
 if(!validAddress(account)||realm!==GROW_REALM)throw Error("Invalid GROW scope");
 const {action,args}=command??{};if(!Array.isArray(args))throw Error("Invalid GROW arguments");
 let values=[],send="";
 if(action==="BuyPresale"){
  if(args.length!==2)throw Error("Invalid presale arguments");
  const whole=amount(args[0],20000000n),payment=amount(args[1]);
  if(!whole||!payment)throw Error("Zero presale purchase");
  values=[String(whole),String(payment)];send=String(payment)+"ugnot";
 }else if(action==="RefundPresale"){
  if(args.length)throw Error("Unexpected refund arguments");
 }else if(action==="ClaimSale"){
  if(args.length!==1||args[0]!=="public_presale")throw Error("Invalid sale pool");
  values=["public_presale"];
 }else throw Error("Unsupported GROW action");
 return {messages:[{type:"/vm.m_call",value:{caller:account,send,pkg_path:GROW_REALM,func:action,args:values}}]};
}
export function validatePresaleQuote(state,whole,quote){
 const n=amount(whole,20000000n);
 if(!n||n>state.limit||!state.price||typeof quote!=="bigint"||quote<=0n||quote>I64||quote!==n*state.price)throw Error("Invalid or changed presale quote");
 return String(quote);
}
