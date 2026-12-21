// Daily request and rank periods are ledger-derived. No local rewards.
export const rankCategories=Object.freeze(['Wealth','Farmer','Rancher','Chef','Craftsman','WeeklyEarnings','Community','WeeklyReferral','AllTimeReferral']);
export function dailyEligibility(request,player){
 if(!request||typeof request.item!=='string'||!Number.isInteger(request.price)||request.price<=0||!Number.isInteger(request.completed)||request.completed<0)return null;
 const day=Number(request.day);if(!Number.isSafeInteger(day)||day<1)return null;
 const owned=player?.inventory?.[request.item]??0;
 const eligible=request.registered===false&&request.completed>=2&&request.traded===true&&owned>=1;
 return {day,item:request.item,price:request.price,completed:request.completed,traded:request.traded===true,registered:request.registered===true,owned,eligible};
}
export function rankPeriod(category,day){
 if(!rankCategories.includes(category))throw Error('Invalid ranking category');
 if(category==='Wealth'||category==='AllTimeReferral')return 0n;
 if(!Number.isSafeInteger(day)||day<1)throw Error('Read current ledger day first');
 return BigInt(Math.floor((day-1)/7));
}
export function dateDay(value){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;
 const stamp=Date.parse(value+'T00:00:00Z');
 if(!Number.isFinite(stamp)||stamp<0||new Date(stamp).toISOString().slice(0,10)!==value)return null;
 return Math.floor(stamp/86400000)+1;
}
