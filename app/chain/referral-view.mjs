import {inviteLink,referralRealmSupported} from "./referral-v013.mjs";
// Read model for supported referral ABIs. Older realms remain unavailable.
export function getReferralView({stellar=false,account=null,period="Weekly",view="rank",realm,boards,referral=null,rewards=null,base}={}){
 if(stellar||referralRealmSupported(realm)){
  const board=boards?.find(b=>b.category===(period==="Weekly"?"Weekly Referral":"All-time Referral"));
  const rows=(board?.rows??[]).map((r,i)=>({rank:i+1,points:r.points,name:r.owner===account?"You":r.name||"Player "+r.owner.slice(-6),self:r.owner===account}));
  const code=referral?.profile?.code??null;
  return {available:true,account,period,view,rows,history:referral?.rows??[],rewards,profile:referral?.profile??null,invite:{code,link:code&&base?stellar?new URL("?network=stellar&invite="+encodeURIComponent(code)+"#account-setup",base).href:inviteLink(code,base,realm):null,registered:referral?.total??null,pending:null,qualified:rewards?.valid??null},empty:{title:board?"No qualified invitations yet":"Rankings unavailable",detail:"Invite friends and complete the on-chain activity and review requirements."}};
 }
 return {available:false,account,period,view,rows:[],invite:{code:null,link:null,registered:null,pending:null,qualified:null},empty:{title:"Invitations coming soon",detail:view==="mine"?"Your personal invite link will appear here when invitations open.":"Bring friends to the village and see who welcomes the most new neighbours."}};
}
