import {categories} from "../chain/world-contract.mjs";
import {stationIcon} from "./village-directory.mjs";

// The reader owns all scores and ordering. This module only formats the view.
export function rankingRows(board,account){
 return (board?.rows??[]).map((row,index)=>({rank:index+1,points:row.points,name:row.owner===account?"You":"Player "+row.owner.slice(-6),self:row.owner===account}));
}
export function mountLeaderboard(root){
 const doc=root.ownerDocument;
 let category=categories[0],snapshot=null;
 const element=(tag,cls,copy)=>{const node=doc.createElement(tag);if(cls)node.className=cls;if(copy!==undefined)node.textContent=copy;return node;};
 function render({boards=null,account=null,error=false,loading=false}={}){
  snapshot={boards,account,error,loading};
  const board=boards?.find(b=>b.category===category);
  const frame=element("section","rank-board");
  const head=element("div","rank-period");
  head.append(element("span","rank-period-label","Weekly standings"),element("span","rank-week",board?"Week "+board.week:"Current week"));
  frame.append(head);
  const tabs=element("div","rank-tabs");tabs.setAttribute("role","group");tabs.setAttribute("aria-label","Ranking category");
  for(const c of categories){
   const b=element("button","rank-tab",c);b.type="button";b.dataset.rankCategory=c;b.setAttribute("aria-pressed",String(c===category));
   b.onclick=()=>{category=c;render(snapshot);root.querySelector('[data-rank-category="'+c+'"]')?.focus({preventScroll:true});};tabs.append(b);
  }
  frame.append(tabs);
  if(error||!board||!board.rows.length){
   const state=element("div","rank-empty");state.append(stationIcon(doc,"ranks"));
   state.append(element("strong","",error?"Rankings unavailable":!board&&loading?"Loading rankings":!board?"Rankings unavailable":"No scores yet"));
   state.append(element("p","",error||(!board&&!loading)?"Use refresh to try again.":!board?"Reading the current weekly standings…":"Be the first to earn points this week."));
   frame.append(state);
  }else{
   const table=element("table","rank-table");table.setAttribute("aria-label",category+" weekly rankings");
   const th=element("thead"),hr=element("tr");for(const name of ["Rank","Player","Points"]){const h=element("th","",name);h.scope="col";hr.append(h);}th.append(hr);table.append(th);
   const body=element("tbody");for(const row of rankingRows(board,account)){
    const tr=element("tr");if(row.self)tr.dataset.self="true";
    const rank=element("td","rank-position",String(row.rank));const player=element("td","rank-player",row.name);const points=element("td","rank-points",String(row.points));
    tr.append(rank,player,points);body.append(tr);
   }table.append(body);frame.append(table);
  }
  root.replaceChildren(frame);
 }
 return {render,reset:()=>{category=categories[0];}};
}
