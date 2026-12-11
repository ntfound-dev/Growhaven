// Market presentation only. Reads and signed commands remain in village-trade.
function node(doc,tag,className,text){
 const el=doc.createElement(tag);if(className)el.className=className;if(text!==undefined)el.textContent=text;return el;
}
function metric(doc,label,value,unit,className=""){
 const card=node(doc,"div","market-metric "+className),amount=node(doc,"strong","market-metric-value",String(value));
 if(unit)amount.append(node(doc,"small","market-unit",unit));
 card.append(node(doc,"span","market-metric-label",label),amount);return card;
}
export function renderMarketBalance(doc,inv,business,pending){
 const root=node(doc,"div","market-balance market-ledger");
 root.append(metric(doc,"Balance",inv.coins,"Coin","market-balance-coin"),metric(doc,"Bag",business?business.used+" / "+business.capacity:"—","","market-balance-bag"));
 if(inv.locked||pending)root.append(node(doc,"small","market-ledger-note",[inv.locked?inv.locked+" reserved":"",pending?"Read-only":""].filter(Boolean).join(". ")));
 return root;
}
export function renderMarketQuota(doc,{quota,left,buying}){
 const root=node(doc,"div","npc-quota");
 root.dataset.quota=left===null?"unknown":left===0?"empty":"available";
 const header=node(doc,"div","quota-heading");
 header.append(node(doc,"strong","","Daily "+(buying?"purchases":"sales")),node(doc,"span","quota-count",left===null?"Unavailable":left+" / 12 remaining"));
 root.append(header);
 if(left!==null){
  const meter=node(doc,"meter","quota-meter");meter.min=0;meter.max=12;meter.value=left;meter.setAttribute("aria-label","Remaining daily "+(buying?"purchase":"sale")+" units");root.append(meter);
  const reset=new Intl.DateTimeFormat("en-GB",{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(new Date(quota.reset*1000));
  root.append(node(doc,"p","quota-reset","Resets "+reset+" (local time)"));
  if(left===0)root.append(node(doc,"p","quota-message",buying?"Purchase limit reached.":"Daily limit reached. Trade with players at Quest Board."));
 }else root.append(node(doc,"p","quota-message","Refresh to check your limit."));
 return root;
}
export function renderConversionSummary(doc,{state:c,coins,command,working,formatGrow}){
 const root=node(doc,"div","conversion-summary"),pair=node(doc,"div","conversion-pair");
 pair.append(metric(doc,"You spend",c?.quote&&!c.quote.settled?c.quote.coins:"—","Coin"),node(doc,"span","conversion-arrow","→"),metric(doc,"You receive",c?.quote&&!c.quote.settled?formatGrow(c.quote.amount):"—","GROW"));
 root.append(pair);
 const balances=node(doc,"div","conversion-balances");
 balances.append(node(doc,"span","","Available: "+coins+" Coin"),node(doc,"span","","Wallet: "+(c?formatGrow(c.growBalance):"—")+" GROW"));root.append(balances);
 const status=node(doc,"div","conversion-status");status.dataset.ready=String(!!command);
 let title,detail;
 if(!c){title=working?"Checking quote":"Check your quote";detail="Read your current on-chain eligibility.";}
 else if(!c.season){title="Season closed";detail="No conversion season is currently open.";}
 else if(!c.policy?.open||!c.policy.rate){title="Not available yet";detail="This season has no active conversion policy.";}
 else if(!c.quote){title="No quote";detail="Your account has no approved quote for this season.";}
 else if(c.quote.settled){title="Already converted";detail="Your quote for this season has been used.";}
 else if(!c.eligible){title="Finish the tutorial";detail="Complete farming milestones and choose a profession.";}
 else if(c.coins<c.quote.coins){title="Insufficient Coin";detail="Earn more Coin to use your quote.";}
 else if(command){title="Ready to convert";detail="Approved quote for season "+c.season;}
 else {title="Quote unavailable";detail="Refresh to check eligibility.";}
 status.append(node(doc,"strong","",title),node(doc,"p","",detail));root.append(status);return root;
}
