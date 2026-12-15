// Presentation-only adventure guide. No wallet requests, fees, or contract writes.
const step=(title,tip,actions=[])=>Object.freeze({title,tip,actions:Object.freeze(actions)});
const lessons=Object.freeze({
 Farmer:Object.freeze([
  step("Sow your first crop","Walk to an empty field, choose a seed, then use Interact.",["Plant","PlantBatch","PlantCorn","PlantVegetables","PlantNamedCrop","PlantLandCrop","PlantLandCropBatch","PlantFarmerBatch"]),
  step("Care for your crop","Return to a growing crop and water it. Refill at the water source if needed.",["Water","WaterBatch","WaterFarmerCrop","WaterFarmerBatch","WaterLandCrop","WaterLandCropBatch"]),
  step("Bring in the harvest","Wait until your crop is ready, then harvest. Visit the Market Hall to trade your produce.",["Harvest","HarvestBatch","HarvestCorn","HarvestVegetables","HarvestFarmerBatch","HarvestLandCrop","HarvestLandCropBatch","HarvestWheatWithStraw"])
 ]),
 Rancher:Object.freeze([
  step("Feed your animals","Visit your own barn, chicken coop or apiary. Use the care panel to feed an animal or colony.",["FeedHen","FeedCow","FeedBatch","FeedLivestock","FeedBeeColony"]),
  step("Care for your ranch","Supply water or clean an animal's area using its own care panel.",["WaterLivestock","CleanLivestock","CollectAnimalManure","CollectManure","FillLivestockWater","FillApiaryWater"]),
  step("Collect your first product","Wait until production is ready and collect milk, eggs or honey. Trade surplus in the Village.",["CollectHen","CollectCow","CollectBatch","CollectHoney","CollectBeeswax"])
 ]),
 Chef:Object.freeze([
  step("Cook your first recipe","Check your Pantry for ingredients. Walk to a recipe's workstation and use Interact to start cooking.",["StartRecipe","StartRecipeBatch"]),
  step("Collect a finished meal","Return to the workstation or pickup area when the timer is complete.",["FinishMeal","FinishMealBatch"]),
  step("Open your café","Set your menu and prices at the Café, then open for service.",["SetCafeOpen"])
 ]),
 Craftsman:Object.freeze([
  step("Gather your materials","Go to the timber yard and gather wood. Other materials are available from the Market.",["GatherWood"]),
  step("Start a workshop recipe","Walk to the correct workstation and select a recipe with enough materials.",["StartCraft","StartCraftBatch"]),
  step("Collect the finished goods","Return when the production timer is complete. Use the pickup counter and trade your goods.",["FinishCraft","FinishCraftBatch","FinishFarmTool"])
 ])
});
const legacy=Object.freeze([
 step("Your first wheat harvest","V0.1.3 requires a harvest before you can choose a profession. Plant wheat, water it, then harvest when ready."),
 step("Sell your wheat","Follow the Village Gate to the Market Hall and sell your own harvested wheat."),
 step("Choose your profession","Return to the main menu, choose your permanent profession and claim its starter pack.")
]);
export function legacyTutorialState(raw){
 const match= /^(?:\(")?v1\|(true|false)\|(true|false)\|(true|false)(?:" string\))?$/.exec(typeof raw==="string"?raw.trim():"");
 if(!match)return null;
 const harvested=match[1]==="true",sold=match[2]==="true",done=match[3]==="true";
 if(done!==(harvested&&sold))return null;
 return done?2:harvested?1:0;
}
// Scope is derived from a live, verified profile, never from a URL or saved role.
export function adventureContext({release,scope,profile,area}={}){
 if(!scope?.account||!scope?.realm||!scope?.chainId||profile?.account!==scope.account||profile.snapshot?.claimed!==true||profile.inventory?.claimed!==true)return null;
 const role=profile.inventory.role;
 if(!role&&["v012","v013"].includes(release)&&["starter","village"].includes(area))return {key:JSON.stringify(["growhaven-adventure-v1",scope.chainId,scope.realm,scope.account,"Starter"]),role:"Starter",legacyStep:legacyTutorialState(profile.tutorial)};
 if(!Object.hasOwn(lessons,role)||profile.starter?.state!=="CLAIMED"||profile.starter.role!==role||!Number.isSafeInteger(profile.propertyId)||profile.propertyId<1)return null;
 if(({Farmer:"starter",Rancher:"rancher",Chef:"chef",Craftsman:"craftsman"})[role]!==area)return null;
 return {key:JSON.stringify(["growhaven-adventure-v1",scope.chainId,scope.realm,scope.account,role]),role};
}
export function advanceAdventure(role,index,command,receipt){
 const lesson=lessons[role]?.[index];
 return receipt?.status==="confirmed"&&lesson?.actions.includes(command?.action)&&!(command.action==="SetCafeOpen"&&command.args?.[0]!==true)?index+1:index;
}
export function mountAdventureTutorial(doc,{getContext}){
 const win=doc.defaultView,make=(tag,cls,copy)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(copy)n.textContent=copy;return n;};
 const css=make("link");css.rel="stylesheet";css.href=new URL("../styles/adventure-tutorial.css",import.meta.url).href;doc.head.append(css);
 const root=make("aside","adventure-tutorial");root.id="adventure-tutorial";root.hidden=true;root.setAttribute("aria-label","Adventure guide");
 const toggle=make("button","adventure-guide-toggle");toggle.type="button";toggle.setAttribute("aria-expanded","false");
 const panel=make("div","adventure-guide-panel"),heading=make("div","adventure-guide-heading"),crest=make("span","adventure-guide-crest","✦"),headCopy=make("div"),eyebrow=make("small","adventure-guide-eyebrow","GROWHAVEN · FIELD GUIDE"),name=make("strong","adventure-guide-name"),count=make("span","adventure-guide-count");
 headCopy.append(eyebrow,name);heading.append(crest,headCopy,count);
 const meter=make("progress","adventure-guide-meter");meter.max=3;meter.setAttribute("aria-label","Tutorial progress");
 const title=make("strong","adventure-guide-title"),tip=make("p","adventure-guide-tip"),controls=make("div","adventure-guide-controls");
 const hide=make("button","","Hide"),skip=make("button","","Skip tutorial"),restart=make("button","","Restart");for(const button of [hide,skip,restart])button.type="button";
 controls.append(hide,skip,restart);panel.append(heading,meter,title,tip,controls);root.append(toggle,panel);doc.body.append(root);
 let current=null,record={index:0,skipped:false},expanded=true,signature="",memory=new Map();
 const load=key=>{try{const item=JSON.parse(win.localStorage.getItem(key));if(Number.isInteger(item?.index)&&item.index>=0&&item.index<=3&&typeof item.skipped==="boolean")return item;}catch{/* Optional local preferences. */}return memory.get(key)??{index:0,skipped:false};};
 const save=()=>{if(!current)return;memory.set(current.key,{...record});try{win.localStorage.setItem(current.key,JSON.stringify(record));}catch{/* Presentation only; game remains usable. */}};
 function render(){
  const next=getContext();if(!next){current=null;root.hidden=true;signature="";return;}
  if(next.key!==current?.key){record=load(next.key);expanded=!record.skipped&&record.index<3;signature="";}
  current=next;const isLegacy=next.role==="Starter",steps=isLegacy?legacy:lessons[next.role],index=isLegacy?(next.legacyStep??0):record.index,done=index>=steps.length;
  const open=expanded&&!record.skipped,stamp=JSON.stringify([next.key,index,open,record.skipped,next.legacyStep]);
  root.hidden=false;if(stamp===signature)return;signature=stamp;
  toggle.textContent=(done?"✦ Guide complete":"✦ Adventure guide")+(open?" · −":" · +");toggle.setAttribute("aria-expanded",String(open));panel.hidden=!open;
  name.textContent=isLegacy?"First adventure":next.role+" journey";count.textContent=done?"Complete":(index+1)+"/"+steps.length;meter.value=index;
  title.textContent=done?"Your adventure begins!":steps[index].title;
  tip.textContent=done?"Explore at your own pace. Open the Village Market, Quest Board and your inventory whenever you need them.":isLegacy&&next.legacyStep===null?"Sync your farm to check your first harvest and sale. "+steps[index].tip:steps[index].tip;
  skip.hidden=done;restart.hidden=isLegacy||!done;
 }
 toggle.onclick=()=>{if(!current)return;if(record.skipped){record.skipped=false;save();expanded=true;}else expanded=!expanded;render();};
 hide.onclick=()=>{expanded=false;render();};skip.onclick=()=>{if(!current)return;record.skipped=true;expanded=false;save();render();};
 function reopen(reset=false){if(!current)return false;if(reset&&current.role!=="Starter")record.index=0;record.skipped=false;expanded=true;save();render();return true;}
 restart.onclick=()=>reopen(true);
 doc.addEventListener("growhaven:open-tutorial",()=>reopen(true));
 return {sync:render,confirmed(command,receipt,context){const next=getContext();if(!next||!context||next.key!==context.key||next.role==="Starter")return;if(next.key!==current?.key)render();const index=advanceAdventure(next.role,record.index,command,receipt);if(index!==record.index){record.index=index;save();render();}},context:()=>getContext()};
}
