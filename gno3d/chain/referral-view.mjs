import {WORLD_V013_REALM} from "./gno-rpc.mjs";
import {inviteLink} from "./referral-v013.mjs";
// Referral read-model boundary. No contract ABI is enabled yet.
// A future reader can return this same shape without changing the Quest Board markup.
export function getReferralView({account=null,period="Weekly",view="rank",realm,boards,referral=null,rewards=null,base}={}){
 if(realm===WORLD_V013_REALM){
  const board=boards?.find(b=>b.category===(period==="Weekly"?"Weekly Referral":"All-time Referral"));
  const rows=(board?.rows??[]).map((r,i)=>({rank:i+1,points:r.points,name:r.owner===account?"You":r.name||"Player "+r.owner.slice(-6),self:r.owner===account}));
  const code=referral?.profile?.code??null;
  return {available:true,account,period,view,rows,history:referral?.rows??[],rewards,profile:referral?.profile??null,invite:{code,link:code&&base?inviteLink(code,base):null,registered:referral?.total??null,pending:null,qualified:rewards?.valid??null},empty:{title:board?"No qualified invitations yet":"Rankings unavailable",detail:"Invite friends and complete the on-chain activity and review requirements."}};
 }
 return {available:false,account,period,view,rows:[],invite:{code:null,link:null,registered:null,pending:null,qualified:null},empty:{title:"Invitations coming soon",detail:view==="mine"?"Your personal invite link will appear here when invitations open.":"Bring friends to the village and see who welcomes the most new neighbours."}};
}
