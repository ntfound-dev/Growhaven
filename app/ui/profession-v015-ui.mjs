// Isolated candidate onboarding panel. All actions are injected by a future
// verified adapter; this component never connects a wallet or signs directly.
import {professionOptions} from "../chain/onboarding-v015.mjs";
const roles=[
 ["Farmer","🌾","Grow crops and supply the village."],
 ["Rancher","🐄","Raise animals and produce fresh goods."],
 ["Chef","🍳","Cook meals and serve drinks."],
 ["Craftsman","🔨","Make tools and workshop goods."]
];
const el=(tag,text,cls)=>{const node=document.createElement(tag);if(text)node.textContent=text;if(cls)node.className=cls;return node;};
const pretty=s=>s.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,c=>c.toUpperCase());
const price=n=>new Intl.NumberFormat("en",{maximumFractionDigits:6}).format(n/1000000)+" GROW";
export function renderPackCard(pack,{enabled=false,onReview}={}){
 const details=el("details",null,"v015-pack"),summary=el("summary");
 summary.append(el("strong",pack.title),el("span",price(pack.microGrow),"v015-price"));details.append(summary);
 const list=el("ul");for(const item of pack.nfts)list.append(el("li",item.quantity+" × "+pretty(item.kind)+" NFT"));
 for(const item of pack.stock)list.append(el("li",item.quantity+" × "+pretty(item.kind)));
 details.append(list);
 const review=el("button","Review purchase","v015-action");review.type="button";review.disabled=!enabled||typeof onReview!=="function";review.onclick=()=>onReview?.(pack.id);details.append(review);return details;
}
export function mountProfessionV015(root,{onStart,onClaim,onReviewPack}={}){
 let selected=null;
 function render({state,catalog,ready=false,busy=false}){
  if(!state||!catalog)throw Error("Candidate profile and catalogue required");
  selected=state.role||selected;
  root.replaceChildren();root.classList.add("profession-v015");
  root.append(el("h2","Choose your profession"),el("p","Your profession is permanent. Trade with other villagers for what you need.","v015-muted"));
  const group=el("div",null,"v015-roles");group.setAttribute("role","group");group.setAttribute("aria-label","Professions");
  for(const [role,icon,description] of roles){
   const b=el("button",null,"v015-role");b.type="button";
   b.setAttribute("aria-pressed",String(selected===role));b.disabled=busy||state.state==="uncreated"||!!state.role&&state.role!==role;
   const art=el("span",icon,"v015-role-art");art.setAttribute("aria-hidden","true");
   b.append(art,el("strong",role),el("small",description));
   b.onclick=()=>{selected=role;render({state,catalog,ready,busy});root.querySelector(".v015-role[aria-pressed=true]")?.focus();};
   group.append(b);
  }
  root.append(group);
  if(state.state==="uncreated"){root.append(el("p","Create your character first."));return;}
  if(!selected){root.append(el("p","Choose a role to compare your starting options."));return;}
  const option=professionOptions(state,catalog,selected);
  const choices=el("div",null,"v015-choices");
  const free=el("section",null,"v015-choice");
  free.append(el("h3","Free starter"),el("strong","0 GROW","v015-price"),el("p","Your profession's starting property NFT, equipment and supplies. Network fees apply."));
  const start=el("button",option.free.claimed?"Starter claimed":state.state==="SELECTED"?"Claim free starter":"Start as "+selected,"v015-action");start.type="button";
  start.disabled=busy||!ready||option.free.claimed||!(option.free.available||state.state==="SELECTED")||typeof (state.state==="SELECTED"?onClaim:onStart)!=="function";
  start.onclick=()=>state.state==="SELECTED"?onClaim?.():onStart?.(selected);
  free.append(start);
  const paid=el("section",null,"v015-choice");
  paid.append(el("h3","GROW packages"),el("p","Optional upgrades after your free starter. No extra profession or passive Coin bonus."));
  for(const pack of option.upgrades){
   paid.append(renderPackCard(pack,{enabled:!busy&&ready&&pack.available,onReview:onReviewPack}));
  }
  choices.append(free,paid);root.append(choices);
  const note=el("p",!ready?"This release is awaiting activation. No transaction can be submitted.":option.free.claimed?"Paid packs are optional. Check your inventory capacity before buying.":"Confirm your permanent role in your wallet before buying upgrades.","v015-muted");note.setAttribute("role","status");root.append(note);
 }
 return {render,destroy:()=>root.replaceChildren()};
}
