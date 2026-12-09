// Referral read-model boundary. No contract ABI is enabled yet.
// A future reader can return this same shape without changing the Quest Board markup.
export function getReferralView({account=null,period="Weekly",view="rank"}={}){
 return {available:false,account,period,view,rows:[],invite:{code:null,link:null,registered:null,pending:null,qualified:null},empty:{title:"Not available yet",detail:"Referral data will appear after the World contract enables invitations."}};
}
