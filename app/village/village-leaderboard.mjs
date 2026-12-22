import {readReferral,readReferralRewards,referralRealmSupported} from "../chain/referral-v013.mjs";
import {categories} from "../chain/world-contract.mjs";
import {stationIcon} from "./village-directory.mjs";
import {getReferralView} from "../chain/referral-view.mjs";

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
 return (board?.rows??[]).map((row,index)=>({rank:index+1,points:row.points,name:row.owner===account?"You":row.name||"Player "+row.owner.slice(-6),self:row.owner===account}));
}
export function mountLeaderboard(root,{services=null,extended=false,separateReferral=false,realm,submit=()=>{},canSubmit=()=>false}={}){
 const doc=root.ownerDocument,options=rankingCategories.filter(c=>extended||c.available).map(c=>(services||referralRealmSupported(realm))?{...c,available:true,...(c.id==="Weekly Earnings"?{detail:"Weekly operating cash flow (not profit)"}:{})}:c);
 let rankKey="",remote=null,rankError=false;
 let category=options[0].id,snapshot={},period="Weekly",referralView="rank",referralKey="",referral=null,rewards=null,referralError=false;
 function loadReferral(account,height){const key=account&&(services||referralRealmSupported(realm))?account+":"+height:"";if(key===referralKey)return;referralKey=key;referral=null;rewards=null;referralError=false;if(!key)return;void (services?Promise.resolve().then(async()=>[await services().referral(),null]):Promise.all([readReferral(account,{realm}),readReferralRewards(account,undefined,realm)])).then(([r,w])=>{if(referralKey!==key)return;referral=r;rewards=w;render(snapshot);},()=>{if(referralKey!==key)return;referralError=true;render(snapshot);});}
 const make=(tag,cls,copy)=>{const node=doc.createElement(tag);if(cls)node.className=cls;if(copy!==undefined)node.textContent=copy;return node;};
 function button(label,active,fn){const b=make("button","",label);b.type="button";b.setAttribute("aria-pressed",String(active));b.onclick=fn;return b;}
 function select(id){if(!options.some(c=>c.id===id))return;category=id;referralView="rank";render(snapshot);}
 function render({boards=null,account=null,error=false,loading=false,height=0}={}){
  const previousTabs=root.querySelector(".rank-tabs"),scrollLeft=previousTabs?.scrollLeft??0;
  snapshot={boards,account,error,loading,height};
  if(services){
   const name=category==="Referral"?(period==="Weekly"?"Weekly Referral":"All-time Referral"):category;
   const key=account&&!(category==="Referral"&&referralView==="mine")?[account,height,name].join(":"):"";
   if(rankKey!==key){
    rankKey=key;remote=null;rankError=false;
    if(key)void Promise.resolve().then(()=>services().ranking(name)).then(board=>{
     if(rankKey===key){remote=board;render(snapshot);}
    },()=>{if(rankKey===key){rankError=true;render(snapshot);}});
   }
   boards=remote?[remote]:null;loading=!!key&&!remote&&!rankError;error=rankError;
  }
  if(category==="Referral"&&referralView==="mine")loadReferral(account,height);
  const def=options.find(c=>c.id===category),board=def.available?boards?.find(b=>b.category===category):null;
  const frame=make("section","rank-board"),head=make("div","rank-period");
  if(category!=="Referral"){head.append(make("span","rank-period-label",def.detail),make("span","rank-week",board?(def.id==="Wealth"?"All time":"Week "+board.week):def.period));frame.append(head);}
  const tabs=make("div","rank-tabs");tabs.dataset.extended=String(extended);tabs.setAttribute("role","group");tabs.setAttribute("aria-label","Ranking category");
  for(const c of options.filter(c=>!separateReferral||c.id!=="Referral")){
   const b=button(c.label,c.id===category,()=>{select(c.id);root.querySelector('[data-rank-category="'+c.id+'"]')?.focus({preventScroll:true});});
   b.className="rank-tab";b.dataset.rankCategory=c.id;b.dataset.available=String(c.available);tabs.append(b);
  }
  const tabWrap=make("div","rank-tabs-wrap");tabWrap.append(tabs);
  const updateFade=()=>{tabWrap.dataset.more=String(tabs.scrollWidth-tabs.clientWidth-tabs.scrollLeft>2);};
  tabs.addEventListener("scroll",updateFade,{passive:true});
  if(!separateReferral||category!=="Referral")frame.append(tabWrap);
  function rankingTable(rows,metric,label,empty){
   const table=make("table","rank-table");table.setAttribute("aria-label",label);
   const th=make("thead"),hr=make("tr");for(const name of ["Rank","Player",metric]){const h=make("th","",name);h.scope="col";hr.append(h);}th.append(hr);table.append(th);
   const body=make("tbody");
   for(const row of rows){const tr=make("tr");if(row.self)tr.dataset.self="true";
    const rank=make("td","rank-position"),number=make("span","rank-number",String(row.rank));if(row.rank<=3)number.dataset.medal=String(row.rank);rank.append(number);
    tr.append(rank,make("td","rank-player",row.name),make("td","rank-points",String(row.points)));body.append(tr);}
   if(!rows.length&&empty){const tr=make("tr"),td=make("td"),state=make("div","rank-empty rank-unreleased");td.colSpan=3;state.append(stationIcon(doc,"home"),make("strong","",empty.title),make("p","",empty.detail));td.append(state);tr.append(td);body.append(tr);}
   table.append(body);return table;
  }
  if(category==="Referral"){
   const model=getReferralView({stellar:!!services,account,period,view:referralView,realm,boards,referral,rewards,base:globalThis.location?new URL("./",globalThis.location.href).href:undefined});
   if(!model.available){const state=make("div","rank-empty rank-unreleased");state.append(stationIcon(doc,"home"),make("strong","","Invitations coming soon"),make("p","","Invite friends when invitations open."));frame.append(state);root.replaceChildren(frame);if(tabs.isConnected)updateFade();return;}
   function segment(label,choices,active,change){const row=make("div","rank-subtabs");row.dataset.referralControl=label==="Referral period"?"period":"view";row.setAttribute("role","group");row.setAttribute("aria-label",label);for(const [id,copy] of choices)row.append(button(copy,id===active,()=>{change(id);render(snapshot);}));return row;}
   frame.append(segment("Referral view",[["rank","Rankings"],["mine","My invitations"]],referralView,id=>referralView=id));
   frame.append(segment("Referral period",[["Weekly","Weekly"],["All time","All time"]],period,id=>period=id));
   if(referralView==="mine"){
    const section=make("div","rank-invitations");section.append(make("h3","","Your invite link"));
    const stats=make("dl","rank-invite-stats");for(const [label,key] of ((services||referralRealmSupported(realm))?[["Registered","registered"],["Qualified","qualified"]]:[["Registered","registered"],["Pending","pending"],["Qualified","qualified"]])){const cell=make("div");cell.append(make("dt","",label),make("dd","",String(model.invite[key]??"—")));stats.append(cell);}section.append(stats);
    if((services||referralRealmSupported(realm))){section.append(make("p","",!account?services?"Connect your wallet to see your invitation code.":"Connect Adena to see your invitation code.":referralError?"Referral unavailable. Refresh the village.":!referral?"Reading invitations…":!model.profile?"Create your character to receive a code.":"Status: "+model.profile.status));if(model.rewards){const w=model.rewards;section.append(make("p","","Referral points: "+w.points+" · Weekly: "+w.weekly+" · Non-spendable rewards"));for(const [kind,n,id] of [["referral_banner",10,w.banner],["referral_crest",25,w.crest]]){const b=button(id?"Claimed #"+id:"Claim "+kind.replace("referral_","")+" ("+n+" referrals)",false,()=>{if(canSubmit())submit({action:"ClaimReferralCosmetic",args:[kind]});});b.disabled=!!id||w.valid<n||!w.rewardsEnabled||!canSubmit();section.append(b);}if(model.profile?.parent&&model.profile.status==="Pending"){const b=button("Request qualification",false,()=>{if(canSubmit())submit({action:"QualifyReferral",args:[]});});b.disabled=!w.qualificationEnabled||!canSubmit();section.append(make("p","","Requires completed starter, primary production, eligible orders and a fresh manual review."),b);}}for(const r of model.history??[])section.append(make("p","","Player #"+r.id+" · "+r.status));}
    section.append(make("div","rank-code",model.invite.link??model.invite.code??"Your link is coming soon"));
    const actions=make("div","rank-subtabs");actions.dataset.referralControl="actions";actions.setAttribute("role","group");actions.setAttribute("aria-label","Invite actions");
    const copy=make("button","","Copy link");copy.type="button";copy.disabled=!model.invite.link||!globalThis.navigator?.clipboard;copy.onclick=()=>void globalThis.navigator.clipboard.writeText(model.invite.link);
    const share=make("button","","Share");share.type="button";share.disabled=!model.invite.link||!globalThis.navigator?.share;share.onclick=()=>void globalThis.navigator.share({url:model.invite.link}).catch(()=>{});
    actions.append(copy,share);section.append(actions);frame.append(section);
   }
   frame.append(rankingTable(model.rows,"Qualified","Referral "+period,model.empty));
  }else if(!def.available){
   const state=make("div","rank-empty rank-unreleased");state.append(stationIcon(doc,"ranks"),make("strong","","Coming soon"),make("p","","The village is preparing this ranking. Check back after the next update."));frame.append(state);
  }else if(error||!board||!board.rows.length){
   const state=make("div","rank-empty");state.append(stationIcon(doc,"ranks"));
   state.append(make("strong","",error?"Rankings unavailable":!board&&loading?"Loading rankings":!board?"Rankings unavailable":"The board is waiting"));
   state.append(make("p","",error||(!board&&!loading)?"Use refresh to try again.":!board?"Reading weekly standings…":"Make your mark in the village this week."));frame.append(state);
  }else{
   frame.append(rankingTable(rankingRows(board,account),def.metric,category+" weekly rankings"));
  }
  root.replaceChildren(frame);
  if(tabs.isConnected){tabs.scrollLeft=scrollLeft;const active=tabs.querySelector('[aria-pressed="true"]');if(active){const left=active.offsetLeft-tabs.offsetLeft,right=left+active.offsetWidth;if(left<tabs.scrollLeft)tabs.scrollLeft=left;else if(right>tabs.scrollLeft+tabs.clientWidth)tabs.scrollLeft=right-tabs.clientWidth;}updateFade();}
 }
 return {render,select,openInvitations:()=>{if(!extended)return;category="Referral";referralView="mine";render(snapshot);},reset:()=>{category=options[0].id;period="Weekly";referralView="rank";}};
}
