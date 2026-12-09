// Referral read-model boundary. No contract ABI is enabled yet.
// A future reader can return this same shape without changing the Quest Board markup.
export function getReferralView({account=null,period="Weekly",view="rank"}={}){
 return {available:false,account,period,view,rows:[],invite:{code:null,link:null,registered:null,pending:null,qualified:null},empty:{title:"Invitations coming soon",detail:view==="mine"?"Your personal invite link will appear here when invitations open.":"Bring friends to the village and see who welcomes the most new neighbours."}};
}
