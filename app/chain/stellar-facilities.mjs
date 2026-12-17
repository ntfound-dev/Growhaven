import {groupsFor,actorReads} from './stellar-actions.mjs';
// Forms are generated from the typed, reviewed catalog, not arbitrary contract method input.
const make=(tag,text)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;return el;};
const pretty=v=>typeof v==='bigint'?v.toString():Array.isArray(v)?v.map(pretty).join(' · '):v&&typeof v==='object'?Object.entries(v).map(([k,val])=>k+': '+pretty(val)).join('\n'):String(v??'Not found');
export function mountStellarFacilities(root,{read,submit,account}){
 const tabs=make('div'),title=make('h3'),form=make('form'),select=make('select'),fields=make('div'),result=make('pre'),action=make('button','Continue');
 tabs.className='facility-tabs';tabs.setAttribute('aria-label','Facilities');select.setAttribute('aria-label','Choose activity');action.type='submit';result.setAttribute('role','status');result.className='facility-result';fields.className='facility-fields';
 form.append(select,fields,action);root.append(tabs,title,form,result);
 let role=null,group=null,controls=[],busy=false;
 function showFields(){
  fields.replaceChildren();controls=[];result.textContent='';
  const item=group.rows[Number(select.value)];if(!item)return;
  for(const f of item.fields){
   const label=make('label',f.label);let input;
   if(f.options){input=make('select');for(const value of f.options){const option=make('option',value.replace(/([a-z])([A-Z])/g,'$1 $2'));option.value=value;input.append(option);}input.value=f.value;}
   else{input=make('input');if(f.type==='bool'){input.type='checkbox';input.checked=f.value;}else if(f.type==='u32'||f.type==='u64'){input.type='number';input.min='0';input.max=f.type==='u32'?'4294967295':'9007199254740991';input.step='1';input.value=String(f.value);input.required=true;}else{input.value=f.value;input.required=true;input.autocomplete='off';input.maxLength=f.type==='Address'?56:32;if(f.type==='Symbol')input.pattern='[A-Za-z0-9_]{1,32}';if(f.type==='Address')input.pattern='[GC][A-Z2-7]{55}';}}
   label.append(input);fields.append(label);controls.push({input,type:f.type});
  }
  action.textContent=item.read?'Read from Stellar':'Review transaction';setBusy(busy);
 }
 function open(id){const next=groupsFor(role).find(g=>g.id===id);if(!next)return false;group=next;title.textContent=next.label;select.replaceChildren();next.rows.forEach((r,i)=>{const o=make('option',r.label);o.value=String(i);select.append(o);});for(const button of tabs.children)button.setAttribute('aria-pressed',String(button.dataset.facility===id));showFields();return true;}
 function setBusy(value){busy=value;for(const el of root.querySelectorAll('button,input,select'))el.disabled=value;}
 select.onchange=showFields;
 form.onsubmit=async event=>{
  event.preventDefault();if(busy||!group||!form.reportValidity())return;
  const item=group.rows[Number(select.value)],args=controls.map(({input,type})=>type==='bool'?input.checked:type==='u32'?Number(input.value):type==='u64'?BigInt(input.value):input.value.trim());
  if(item.read){try{const value=await read(item.operation,actorReads.has(item.operation)?[account(),...args]:args);result.textContent=pretty(value);}catch{result.textContent='Unable to read this information. Refresh and try again.';}return;}
  await submit(item.label,item.operation,args);
 };
 return {setRole(next){if(role===next)return;role=next;tabs.replaceChildren();for(const g of groupsFor(role)){const button=make('button',g.label);button.type='button';button.dataset.facility=g.id;button.onclick=()=>open(g.id);tabs.append(button);}open(groupsFor(role)[0].id);},open,setBusy};
}
