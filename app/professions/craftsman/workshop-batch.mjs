// Existing on-chain business batch limit: three slots, six-bit mask.
const limit=3;
const validJobs=jobs=>Array.isArray(jobs)&&jobs.length>0&&jobs.length<=6;
const result=indices=>indices.length>=2?{count:indices.length,mask:indices.reduce((m,i)=>m|(1<<i),0)}:null;

// Parts use two wood per job. Include the selected free slot first; never
// silently start a different recipe or reserve a busy station.
export function partsBatch(jobs,slot,wood){
 if(!validJobs(jobs)||!Number.isSafeInteger(slot)||slot<0||slot>=jobs.length||jobs[slot]?.ready!==0||!Number.isSafeInteger(wood)||wood<4)return null;
 const count=Math.min(limit,Math.floor(wood/2));
 const indices=[slot,...jobs.flatMap((j,i)=>i!==slot&&j?.ready===0?[i]:[])].slice(0,count);
 return result(indices);
}

// Only known non-NFT outputs may share FinishCraftBatch. Capacity is checked
// for the entire batch before constructing a command.
export function pickupBatch(jobs,now,free,eligible){
 if(!validJobs(jobs)||!Number.isSafeInteger(now)||!Number.isSafeInteger(free)||free<2)return null;
 const indices=jobs.flatMap((j,i)=>Number.isSafeInteger(j?.ready)&&j.ready>0&&j.ready<=now&&eligible(j.item)?[i]:[]).slice(0,Math.min(limit,free));
 return result(indices);
}
