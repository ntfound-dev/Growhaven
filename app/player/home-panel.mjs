export function renderHomePanel({doc,d,section,line,button,isAtRoom,submit,locked}){
const sec=section("Take a break"),n=d.needs;sec.className="estate-home-content";if(!n||!isAtRoom("home")){line(sec,"Walk inside to use your home.");return;}
   const meters=doc.createElement("div");meters.className="rest-meters";for(const [name,key] of [["Energy","energy"],["Hunger","satiety"],["Hydration","hydration"]]){const row=doc.createElement("div"),label=doc.createElement("strong"),meter=doc.createElement("meter");label.textContent=name+": "+n[key]+"/100";meter.min=0;meter.max=100;meter.value=n[key];meter.setAttribute("aria-label",name);row.append(label,meter);meters.append(row);}sec.append(meters);
   const controls=doc.createElement("div");controls.className="estate-home-actions";sec.append(controls);
   const actions=[["sleep","Sleep","energy"],["rest","Rest","energy"],["basicMeal","Eat basic meal","satiety"],["water","Drink water","hydration"]];
   const featured=actions.find(([, ,key])=>n[key]<100)?.[0]??"sleep";
   for(const [action,title,key] of actions){const control=button(title,()=>{if(isAtRoom("home"))void submit({action:"Recover",args:[action]});},locked||n[key]>=100);if(action===featured)control.className="home-primary";controls.append(control);}
   line(sec,"Wait for recovery to finish before resting again.");return;
}
