import {marketArt} from "../market/market-art.mjs";
// Presentation-only adventure guide. No wallet requests, fees, or contract writes.
const step=(title,tip,actions=[])=>Object.freeze({title,tip,actions:Object.freeze(actions)});
const lessons=Object.freeze({
 Farmer:Object.freeze([
  step("Sow your first crop","Walk to an empty field, choose a seed, then use Interact.",["Plant","PlantBatch","PlantCorn","PlantVegetables","PlantNamedCrop","PlantLandCrop","PlantLandCropBatch","PlantFarmerBatch"]),
  step("Care for your crop","Return to a growing crop and water it. Refill at the water source if needed.",["Water","WaterBatch","WaterFarmerCrop","WaterFarmerBatch","WaterLandCrop","WaterLandCropBatch"]),
  step("Bring in the harvest","Wait until your crop is ready, then harvest. Visit the Market Hall to trade your produce.",["Harvest","HarvestBatch","HarvestCorn","HarvestVegetables","HarvestFarmerBatch","HarvestLandCrop","HarvestLandCropBatch","HarvestWheatWithStraw"])
 ]),
 Rancher:Object.freeze([
  step("Feed your animals","Visit your barn, coop or apiary. Refill water and water thirsty animals first, then feed an animal or colony.",["FeedHen","FeedCow","FeedBatch","FeedLivestock","FeedBeeColony","SupplementBeeColony"]),
  step("Care for your ranch","Supply water or clean an animal's area using its own care panel.",["WaterLivestock","CleanLivestock","CollectAnimalManure","CollectManure","FillLivestockWater","FillApiaryWater","WaterBeeColony","CleanHive"]),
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
export function adventureReferenceRole({scope,profile}={}){if(!scope?.account||profile?.account!==scope.account||profile.snapshot?.claimed!==true||profile.inventory?.claimed!==true)return null;const role=profile.inventory.role;return Object.hasOwn(lessons,role)?role:!role?"Starter":null;}
export function advanceAdventure(role,index,command,receipt){
 const lesson=lessons[role]?.[index];
 return receipt?.status==="confirmed"&&lesson?.actions.includes(command?.action)&&!(command.action==="SetCafeOpen"&&command.args?.[0]!==true)?index+1:index;
}
// Short objectives are shown in the HUD; the journal contains the full instructions.
const objectiveArt=Object.freeze({
 Starter:[["wheat","Starter Farm","Plant and harvest wheat"],["coins","Market Hall","Sell your own wheat"],["tool","Main menu","Choose a profession"]],
 Farmer:[["seed","Farmland","Plant a seed"],["water","Growing crops","Water a crop"],["wheat","Farmland","Harvest a ripe crop"]],
 Rancher:[["grass","Barn or coop","Feed an animal"],["water","Animal care","Water or clean"],["eggs","Barn, coop or apiary","Collect produce"]],
 Chef:[["wheat","Kitchen workstation","Start a recipe"],["bread","Pickup counter","Collect a meal"],["coins","Café","Open for service"]],
 Craftsman:[["wood","Timber yard","Gather wood"],["tool","Workshop","Start crafting"],["parts","Pickup counter","Collect goods"]]
});
export function adventureObjective(role,index){
 const steps=objectiveArt[role];
 if(!steps)return null;
 if(index>=steps.length)return {art:"coins",location:"Journey complete",action:"All objectives complete"};
 const [art,location,action]=steps[index];return {art,location,action};
}
export function mountAdventureTutorial(doc,{getContext}){
 const win=doc.defaultView,make=(tag,cls,copy)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(copy)n.textContent=copy;return n;};
 const css=make("link");css.rel="stylesheet";css.href=new URL("../styles/adventure-tutorial.css?v=guide-menu4",import.meta.url).href;doc.head.append(css);
 const root=make("aside","adventure-tutorial");root.id="adventure-tutorial";root.hidden=true;root.setAttribute("aria-label","Adventure guide");
 const toggle=make("button","adventure-guide-toggle");toggle.type="button";toggle.setAttribute("aria-expanded","false");
 const art=make("img","adventure-guide-art");art.alt="";
 const summary=make("span","adventure-guide-summary"),eyebrow=make("small","adventure-guide-eyebrow"),objective=make("strong","adventure-guide-objective"),location=make("small","adventure-guide-location");
 summary.append(eyebrow,objective,location);
 const end=make("span","adventure-guide-end"),count=make("span","adventure-guide-count"),arrow=make("span","adventure-guide-arrow","⌄");arrow.setAttribute("aria-hidden","true");end.append(count,arrow);toggle.append(art,summary,end);
 const meter=make("div","adventure-guide-meter");meter.setAttribute("role","progressbar");meter.setAttribute("aria-label","Tutorial progress");meter.setAttribute("aria-valuemin","0");meter.setAttribute("aria-valuemax","3");
 const segments=Array.from({length:3},()=>make("span","adventure-guide-segment"));meter.append(...segments);
 const panel=make("div","adventure-guide-panel");panel.id="adventure-guide-journal";toggle.setAttribute("aria-controls",panel.id);
 const heading=make("div","adventure-guide-heading"),name=make("strong","adventure-guide-name"),label=make("small","adventure-guide-label","ADVENTURE JOURNAL");heading.append(label,name);
 const title=make("strong","adventure-guide-title"),tip=make("p","adventure-guide-tip"),list=make("ol","adventure-guide-steps"),controls=make("div","adventure-guide-controls");
 const hide=make("button","","Close"),skip=make("button","","Skip guide"),restart=make("button","","Restart");for(const b of [hide,skip,restart])b.type="button";
 controls.append(skip,restart,hide);panel.append(heading,title,tip,list,controls);root.append(toggle,meter,panel);doc.body.append(root);
 let current=null,lastKey=null,record={index:0,skipped:false},expanded=false,active=false,signature="",memory=new Map();
 const load=key=>{if(memory.has(key))return {...memory.get(key)};try{const item=JSON.parse(win.localStorage.getItem(key));if(Number.isInteger(item?.index)&&item.index>=0&&item.index<=3&&typeof item.skipped==="boolean")return item;}catch{/* Optional local preferences. */}return memory.get(key)??{index:0,skipped:false};};
 const save=()=>{if(!current)return;memory.set(current.key,{...record});try{win.localStorage.setItem(current.key,JSON.stringify(record));}catch{/* Presentation only. */}};
 function render(){
  const next=getContext();if(!next){current=null;root.hidden=true;signature="";return;}
  if(next.key!==lastKey){record=load(next.key);expanded=false;active=!record.skipped&&(next.role==="Starter"||record.active===true);lastKey=next.key;signature="";}
  current=next;const isLegacy=next.role==="Starter",steps=isLegacy?legacy:lessons[next.role],index=isLegacy?(next.legacyStep??0):record.index,done=index>=steps.length;
  const open=expanded&&!record.skipped,stamp=JSON.stringify([next.key,index,open,record.skipped,next.legacyStep]);
  root.hidden=record.skipped||(!active&&!expanded)||(done&&!expanded);if(stamp===signature)return;signature=stamp;
  root.dataset.complete=String(done);root.dataset.expanded=String(open);
  const meta=adventureObjective(next.role,index);
  art.src=marketArt(meta.art);eyebrow.textContent=done?"JOURNEY COMPLETE":isLegacy?"FIRST ADVENTURE":next.role.toUpperCase()+" · FIRST JOURNEY";
  objective.textContent=meta.action;location.textContent=meta.location;count.textContent=done?"3/3":(index+1)+"/3";
  toggle.setAttribute("aria-expanded",String(open));panel.hidden=!open;arrow.textContent=open?"⌃":"⌄";
  meter.setAttribute("aria-valuenow",String(index));segments.forEach((node,i)=>{node.dataset.state=i<index?"done":i===index?"active":"next";});
  name.textContent=isLegacy?"First adventure":next.role+" journey";
  title.textContent=done?"Your adventure begins!":steps[index].title;
  tip.textContent=done?"Explore at your own pace. Trade at the Market Hall and visit the Quest Board.":isLegacy&&next.legacyStep===null?"Sync your farm to check your first harvest and sale. "+steps[index].tip:steps[index].tip;
  list.replaceChildren();steps.forEach((item,i)=>{const li=make("li"),mark=make("span","adventure-guide-step-mark",i<index?"✓":String(i+1)),copy=make("span","",item.title);li.dataset.state=i<index?"done":i===index?"active":"next";li.append(mark,copy);list.append(li);});
  restart.hidden=isLegacy;skip.hidden=done;
 }
 toggle.onclick=()=>{if(!current)return;expanded=!expanded;render();};
 hide.onclick=()=>{expanded=false;render();};skip.onclick=()=>{if(!current)return;record.skipped=true;record.active=false;active=false;expanded=false;save();render();};
 function reopen(reset=false){render();if(!current)return false;if(reset&&current.role!=="Starter")record.index=0;record.skipped=false;record.active=true;active=true;expanded=true;save();render();toggle.focus?.({preventScroll:true});return !root.hidden&&!panel.hidden;}
 restart.onclick=()=>reopen(true);
 return {sync:render,open:reopen,confirmed(command,receipt,context){const next=getContext();if(!next||!context||next.key!==context.key||next.role==="Starter")return;if(next.key!==current?.key)render();if(!active||record.skipped)return;const index=advanceAdventure(next.role,record.index,command,receipt);if(index!==record.index){record.index=index;if(index>=3){expanded=false;active=false;record.active=false;}save();render();}},context:()=>getContext()};
}
