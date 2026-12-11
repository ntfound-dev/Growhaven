// The same facial pose works for every character appearance.
export function buildAvatarEyes(body,box){
 const eyes=[],lids=[];
 for(const side of [-1,1]){
  eyes.push(box(body,side*.12,1.46,.277,.045,.065,.035,0x47392d));
  const lid=box(body,side*.12,1.46,.283,.065,.014,.024,0x664735);lid.rotation.z=side*.10;lid.visible=false;lids.push(lid);
 }
 let closed=false;
 return {setClosed(value){value=!!value;if(value===closed)return;closed=value;for(const eye of eyes)eye.visible=!value;for(const lid of lids)lid.visible=value;}};
}
export function sleepBlend(elapsed,remaining,settled,confirmed){
 const smooth=v=>{const t=Math.max(0,Math.min(1,v));return t*t*(3-2*t);};
 return smooth(elapsed/.65)*(settled&&confirmed?smooth(remaining/.55):1);
}
