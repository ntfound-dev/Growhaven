import {categories} from "../chain/world-contract.mjs";
import {stationIcon} from "./village-directory.mjs";

// Presentation categories are deliberately separate from the supported chain ABI.
export const rankingCategories=Object.freeze([
 ["Farmer","Farmer","Weekly","Points","Crop production"],
 ["Rancher","Rancher","Weekly","Points","Livestock production"],
 ["Chef","Chef","Weekly","Points","Meals & drinks"],
 ["Craftsman","Craftsman","Weekly","Points","Tools & goods"],
 ["Community","Community","Weekly","Points","Village activity"],
 ["Wealth","Wealth","All time","Coin","Coin balance"],
 ["Weekly Earnings","Earnings","Weekly","Coin","Net business earnings"],
 ["Referral","Referral","Weekly / all time","Invites","Qualified invitations"]
].map(([id,label,period,metric,detail])=>Object.freeze({id,label,period,metric,detail,available:categories.includes(id)})));
export function rankingRows(board,account){
 return (board?.rows??[]).map((row,index)=>({rank:index+1,points:row.points,name:row.owner===account?"You":"Player "+row.owner.slice(-6),self:row.owner===account}));
}
export function mountLeaderboard(root,{extended=false,separateReferral=false}={}){
 const doc=root.ownerDocument,options=rankingCategories.filter(c=>extended||c.available);
 let category=options[0].id,snapshot={},period="Weekly",referralView="rank";
 const make=(tag,cls,copy)=>{const node=doc.createElement(tag);if(cls)node.className=cls;if(copy!==undefined)node.textContent=copy;return node;};
 function button(label,active,fn){const b=make("button","",label);b.type="button";b.setAttribute("aria-pressed",String(active));b.onclick=fn;return b;}
 function select(id){if(!options.some(c=>c.id===id))return;category=id;referralView="rank";render(snapshot);}
 function render({boards=null,account=null,error=false,loading=false}={}){
  snapshot={boards,account,error,loading};
  const def=options.find(c=>c.id===category),board=def.available?boards?.find(b=>b.category===category):null;
  const frame=make("section","rank-board"),head=make("div","rank-period");
  head.append(make("span","rank-period-label",def.detail),make("span","rank-week",board?"Week "+board.week:def.period));
  frame.append(head);
  const tabs=make("div","rank-tabs");tabs.dataset.extended=String(extended);tabs.setAttribute("role","group");tabs.setAttribute("aria-label","Ranking category");
  for(const c of options.filter(c=>!separateReferral||c.id!=="Referral")){
   const b=button(c.label,c.id===category,()=>{select(c.id);root.querySelector('[data-rank-category="'+c.id+'"]')?.focus({preventScroll:true});});
   b.className="rank-tab";b.dataset.rankCategory=c.id;b.dataset.available=String(c.available);tabs.append(b);
  }
  if(!separateReferral||category!=="Referral")frame.append(tabs);
  if(!def.available){
   if(category==="Referral"){
    const views=make("div","rank-subtabs");views.setAttribute("aria-label","Referral view");views.setAttribute("role","group");
    for(const [id,label] of [["rank","Rankings"],["mine","My invitations"]])views.append(button(label,referralView===id,()=>{referralView=id;render(snapshot);}));
    frame.append(views);
    if(referralView==="mine"){
     const section=make("div","rank-invitations");section.append(make("h3","","Invite a neighbour"),make("p","","Invitations open after the next World contract update."));
     const stats=make("dl","rank-invite-stats");for(const label of ["Registered","Pending","Qualified"]){const cell=make("div");cell.append(make("dt","",label),make("dd","","—"));stats.append(cell);}section.append(stats);
     const code=make("div","rank-code","Referral code not issued");section.append(code);
     const actions=make("div","rank-subtabs");for(const label of ["Copy link","Share"]){const b=make("button","",label);b.type="button";b.disabled=true;actions.append(b);}section.append(actions,make("p","","Register, complete the tutorial and start working to qualify when referrals become available."));frame.append(section);root.replaceChildren(frame);return;
    }
    const periods=make("div","rank-subtabs");periods.setAttribute("role","group");periods.setAttribute("aria-label","Referral period");
    for(const name of ["Weekly","All time"])periods.append(button(name,period===name,()=>{period=name;render(snapshot);}));
    frame.append(periods);
   }
   const state=make("div","rank-empty rank-unreleased");state.append(stationIcon(doc,"ranks"),make("strong","","Not available yet"),make("p","","Requires a future World contract update. No ranking data is available."));frame.append(state);
  }else if(error||!board||!board.rows.length){
   const state=make("div","rank-empty");state.append(stationIcon(doc,"ranks"));
   state.append(make("strong","",error?"Rankings unavailable":!board&&loading?"Loading rankings":!board?"Rankings unavailable":"No scores yet"));
   state.append(make("p","",error||(!board&&!loading)?"Use refresh to try again.":!board?"Reading weekly standings…":"Be the first to earn points this week."));frame.append(state);
  }else{
   const table=make("table","rank-table");table.setAttribute("aria-label",category+" weekly rankings");
   const th=make("thead"),hr=make("tr");for(const name of ["Rank","Player",def.metric]){const h=make("th","",name);h.scope="col";hr.append(h);}th.append(hr);table.append(th);
   const body=make("tbody");for(const row of rankingRows(board,account)){
    const tr=make("tr");if(row.self)tr.dataset.self="true";
    const rank=make("td","rank-position"),number=make("span","rank-number",String(row.rank));if(row.rank<=3)number.dataset.medal=String(row.rank);rank.append(number);
    tr.append(rank,make("td","rank-player",row.name),make("td","rank-points",String(row.points)));body.append(tr);
   }table.append(body);frame.append(table);
  }
  root.replaceChildren(frame);
 }
 return {render,select,openInvitations:()=>{if(!extended)return;category="Referral";referralView="mine";render(snapshot);},reset:()=>{category=options[0].id;period="Weekly";referralView="rank";}};
}
