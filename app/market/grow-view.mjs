import {GROW_UNIT} from "../chain/grow-contract.mjs";
export function formatUnits(value){
 if(typeof value!=="bigint"||value<0n)throw Error("Invalid token amount");
 const whole=value/GROW_UNIT,frac=String(value%GROW_UNIT).padStart(6,"0").replace(/0+$/,"");
 return whole.toLocaleString("en-US")+(frac?"."+frac:"");
}
export function growControls({available,scope,state,busy,pending,quote,quantity,reviewed=false}){
 const ready=!!(available&&scope&&state&&!busy&&!pending);
 const offer=!!(ready&&state.decision==="pending"&&state.presale.price>0n&&!state.grant);
 return {
  connect:!!(available&&!busy&&!pending),refresh:!!(available&&scope&&!busy&&!pending),
  quantity:offer,quote:offer,buy:!!(offer&&quote&&quote.whole===quantity&&reviewed),
  claim:!!(ready&&state.decision==="finalized"&&state.grant?.available>0n),
  refund:!!(ready&&state.decision==="canceled"&&state.refundable>0n),
  receipt:!!(available&&scope&&!busy&&pending?.state==="hash"),
  recovery:!!(available&&scope&&pending?.state==="request")
 };
}
export function growSummary(state){
 if(!state)return null;
 return {balance:formatUnits(state.balance),supply:formatUnits(state.supply),
  decision:state.presale.price===0n?"Not configured":({pending:"Awaiting sale decision",finalized:"Finalized",canceled:"Canceled"}[state.decision]),
  unitPrice:state.presale.price.toLocaleString("en-US")+" ugnot",
  limit:state.presale.limit.toLocaleString("en-US"),
  grant:formatUnits(state.grant?.total??0n),released:formatUnits(state.grant?.released??0n),
  claimable:formatUnits(state.grant?.available??0n),refundable:state.refundable.toLocaleString("en-US")+" ugnot"};
}
