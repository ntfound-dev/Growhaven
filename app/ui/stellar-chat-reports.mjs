// A report always references the exact latest displayed message, not user-supplied text.
export function mountStellarChatReports(root,{report}){
 const select=root.querySelector('select[data-report-message]'),reason=root.querySelector('select[data-report-reason]'),button=root.querySelector('button'),status=root.querySelector('[data-report-status]');
 let rows=[],busy=false;
 function update(list){
  const old=select.value;rows=list.filter(v=>v.chat&&v.reportEvidence);
  select.replaceChildren(new Option('Select a message',''));
  for(const v of rows)select.append(new Option(v.chat[1],v.id+':'+v.chat[0]));
  if(rows.some(v=>v.id+':'+v.chat[0]===old))select.value=old;
  button.disabled=busy||!select.value;
 }
 select.onchange=()=>{button.disabled=busy||!select.value;};
 button.onclick=async()=>{
  const v=rows.find(v=>v.id+':'+v.chat[0]===select.value);if(busy||!v)return;
  busy=true;button.disabled=true;
  try{const result=await report(v.id,v.chat[0],reason.value);status.textContent=result==='duplicate'?'Already reported.':'Report received for review.';}
  catch{status.textContent='Report unavailable or message expired.';}
  finally{busy=false;button.disabled=!select.value;}
 };
 update([]);
 return {update,destroy(){update([]);button.onclick=null;select.onchange=null;status.textContent='';}};
}
