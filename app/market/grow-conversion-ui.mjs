import {formatMicro} from "../chain/market-v012-reader.mjs";
import {marketArt} from "./market-art.mjs";

export const growArt="data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><circle cx="48" cy="48" r="33" fill="#56734B" stroke="#1F3A16" stroke-width="5"/><circle cx="48" cy="48" r="27" fill="none" stroke="#A6BC79" stroke-width="2"/><path d="M48 68V39" stroke="#FBEFC9" stroke-width="5" stroke-linecap="round"/><path d="M48 53Q24 52 27 31Q49 29 48 53M48 44Q47 23 68 26Q72 47 48 49" fill="#D4E4AA"/></svg>');
export function renderGrowConversion(root,{quote,busy,locked,walletConnected,onReview}){
 const doc=root.ownerDocument;
 const make=(tag,cls,text)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
 const panel=make("div","exchange-conversion");
 const amount=(value)=>new Intl.NumberFormat("en-US").format(value);
 function metric(label,value,key){
  const row=make("div","conversion-metric"),v=make("strong","",value);v.dataset.conversion=key;row.append(make("span","",label),v);return row;
 }
 function currency(label,value,unit,src,key){
  const row=make("div","conversion-currency"),img=make("img"),copy=make("div","conversion-copy"),v=make("strong","",value);
  img.src=src;img.alt="";v.dataset.conversion=key;copy.append(make("span","",label),v);row.append(img,copy,make("span","conversion-unit",unit));return row;
 }
 // Amounts are returned by the existing scoped quote reader. No rate is shown before it responds.
 const quoted=Number.isSafeInteger(quote?.quoteCoins)&&quote.quoteCoins>0&&typeof quote.quoteMicroGrow==="string"&&/^[1-9][0-9]*$/.test(quote.quoteMicroGrow);
 const valid=!!quote?.command&&quoted&&!busy&&!locked;
 panel.append(metric("Your Coin",quote?amount(quote.coins):"—","coins"),currency("You exchange",quoted?amount(quote.quoteCoins):"—","Coin",marketArt("coins"),"send"));
 const arrow=make("div","conversion-direction","↓");arrow.setAttribute("aria-hidden","true");panel.append(arrow,currency("You receive",quoted?formatMicro(quote.quoteMicroGrow):"—","GROW",growArt,"receive"),metric("Available pool",quote?formatMicro(quote.reserve)+" GROW":"— GROW","pool"));
 let hint="";
 if(busy)hint="Checking exchange…";
 else if(!quote)hint=walletConnected?"Refresh to check the exchange.":"Refresh to sync your wallet.";
 else if(BigInt(quote.reserve)===0n)hint="The exchange pool is empty. Your Coin stays in your bag.";
 else if(!quote.eligible)hint="Complete the starter requirements to unlock conversion.";
 else if(quoted&&quote.coins<quote.quoteCoins)hint="You need at least "+amount(quote.quoteCoins)+" Coin.";
 else if(!quote.command)hint="Conversion limit or pool balance is insufficient.";
 else if(locked)hint="Finish the current wallet request first.";
 if(hint)panel.append(make("p","conversion-note",hint));
 const action=make("button","conversion-action exchange-primary","Convert Coin");action.type="button";action.disabled=!valid;action.onclick=()=>{if(valid)onReview(quote.command);};panel.append(action);
 root.append(panel);
}
