// Inline checkout for the existing account setup. The verified release
// controller injects its already-bound manual wallet and confirmation sheet.
const formatGrow=amount=>{const whole=amount/1000000n,part=String(amount%1000000n).padStart(6,"0").replace(/0+$/,"");return String(whole)+(part?"."+part:"")+" GROW";};
export function checkoutAction(quote){
 return ({ "review-approval":["Approve exact amount","approve"],"review-payment":["Buy package","purchase"],"revoke-existing-allowance":["Revoke existing allowance","revoke"] })[quote?.status]??null;
}
export function mountPackCheckout(root,{wallet,confirm,onRefresh=()=>{},onStatus=()=>{}}={}){
 if(!root)return {open(){},reset(){}};
 let epoch=0,quote=null,id=null,busy=false,request=null,message="";
 const el=(tag,copy)=>{const n=document.createElement(tag);n.textContent=copy;return n;};
 function reset(){epoch++;id=null;quote=null;request=null;busy=false;message="";root.hidden=true;root.replaceChildren();}
 async function run(fn){
  if(busy)return;busy=true;const token=epoch;draw();
  try{await fn(token);}catch(e){if(token===epoch){message="Could not finish this step. Review your wallet or refresh the quote.";onStatus(String(e.message||e));}}
  finally{if(token===epoch){busy=false;draw();}}
 }
 async function refresh(token){const q=await wallet.quote(id);if(token!==epoch)return;quote=q;message="";}
 function draw(){
  root.replaceChildren();root.hidden=!id;if(!id)return;
  root.append(el("h3",quote?.pack.title??"Review GROW package"));
  if(quote){root.append(el("p",formatGrow(quote.amount)),el("p","Treasury: "+quote.treasury),el("p","Network fees apply. Each wallet request requires your approval."));}
  const status=el("p",message||(busy?"Checking your request…":""));status.setAttribute("role","status");root.append(status);
  const pending=wallet.pending();
  function button(label,fn,disabled=false){const b=el("button",label);b.type="button";b.className="v015-action";b.disabled=busy||disabled;b.onclick=fn;root.append(b);}
  if(pending?.state==="hash"){
   button("Check transaction",()=>run(async token=>{
    const result=await wallet.receipt();if(token!==epoch)return;
    if(result.status==="pending"){message="Waiting for confirmation.";return;}
    if(result.status==="failed"){request=null;message="Transaction failed. Refresh your quote before trying again.";quote=null;return;}
    if(request?.kind==="purchase"){
     await wallet.verifyDelivery(request.id,request.amount,result);if(token!==epoch)return;
     message="Package received. Refreshing your profile…";quote=null;request=null;await onRefresh();return;
    }
    request=null;quote=null;message="Transaction confirmed. Refresh the quote to continue.";
   }));
  }else if(pending?.state==="request"){
   root.append(el("p","Review Adena activity. The previous request may already have been sent."));
   button("Review wallet history",()=>run(async token=>{
    if(!await confirm("Only continue after checking Adena and resolving the previous request."))return;
    if(token!==epoch)return;await wallet.acknowledgeUnknown(true);if(token!==epoch)return;request=null;quote=null;message="Refresh your quote before continuing.";
   }));
  }else{
   const action=checkoutAction(quote);
   if(quote?.status==="insufficient-balance")root.append(el("p","Not enough GROW."));
   if(action){const [label,kind]=action;button(label,()=>run(async token=>{
    const reviewed=quote;if(!reviewed||!await confirm(label+" for "+reviewed.pack.title+" ("+formatGrow(reviewed.amount)+")."))return;
    if(token!==epoch)return;
    request={kind,id,amount:reviewed.amount};
    if(kind==="revoke")await wallet.revoke(true);
    else await wallet[kind](id,true,reviewed.amount);
    if(token===epoch)message="Request submitted. Check the transaction before continuing.";
   }));}
   button("Refresh quote",()=>run(refresh));
  }
  button("Close",()=>reset(),!!pending);
 }
 return {open(packId){if(!wallet||typeof confirm!=="function")return;if(wallet.pending()||busy)return;reset();id=packId;void run(refresh);},reset};
}
