// Earlier-world cafe presentation. Modern production uses the shared estate renderer.
export function renderCafePanel({doc,body,d,inv,selected,full,locked,isAtRoom,submit,section,line,button,render,renderWarehouse,itemName,chefNav,chefTile,state,stock}){
  const plannedFood=[["Pancake","Wheat · eggs · milk"],["Omelette","Eggs · bell pepper"],["Tomato Soup","Tomato · milk"],["Cabbage Rolls","Cabbage · wheat"],["Carrot Soup","Carrot · milk"],["Garden Salad","Lettuce · tomato · carrot"],["Stuffed Pepper","Bell pepper · corn"],["Pumpkin Pie","Pumpkin · wheat · eggs"],["Corn Soup","Corn · milk"],["Vegetable Stew","Vegetables · carrot · cabbage"],["Pizza","Wheat · tomato · bell pepper · milk"],["Sandwich","Bread · lettuce · eggs"]];
  const plannedDrinks=[["Carrot Juice","Carrot · water"],["Tomato Juice","Tomato · water"],["Vegetable Smoothie","Lettuce · carrot · tomato"],["Pumpkin Milkshake","Pumpkin · milk"],["Corn Milk","Corn · milk"],["Herbal Tea","Herbs · water"],["Honey Milk","Honey · milk"],["Coffee","Coffee beans · water"]];
  function futureList(parent,rows){line(parent,"Planned recipes · not available on the current realm.");for(const [name,detail] of rows)chefTile(parent,null,name,detail,null);}
  if(!full&&selected.id==="well"){
   const sec=section(full?"Café menu":"Take a break");const n=d.needs;const meters=doc.createElement("div");meters.className="rest-meters";for(const [name,key] of [["Energy","energy"],["Food","satiety"],["Water","hydration"]]){const row=doc.createElement("div"),label=doc.createElement("strong"),meter=doc.createElement("meter");label.textContent=name+" · "+n[key]+"/100";meter.min=0;meter.max=100;meter.value=n[key];meter.setAttribute("aria-label",name);row.append(label,meter);meters.append(row);}sec.append(meters);
   for(const [a,title] of [...(!full?[["rest","Rest"],["sleep","Sleep"]]:[]),["water","Drink water"],["basicMeal","Basic meal"],["egg","Eat egg"],["milk","Drink milk"]])sec.append(button(title,()=>{if(!full||isAtRoom("well"))void submit({action:"Recover",args:[a]});},locked||(full&&!isAtRoom("well"))||(a==="egg"&&!inv.eggs)||(a==="milk"&&!inv.milk)));
   if(full){sec.append(button("Eat breakfast",()=>{if(isAtRoom("well"))void submit({action:"EatMeal",args:[]});},locked||!isAtRoom("well")||!(d.business?.stock?.breakfast>0)));line(sec,"Walk to the café to eat or drink. Prepared breakfast is consumed from your shared bag.");}
  }
  if(full&&selected.id==="well"){
   if(!isAtRoom("well")){line(body,"Walk inside the café.");return;}
   chefNav([["cook","Kitchen"],["food","Food"],["drinks","Drinks"],["stock","Warehouse"]],state.cafeTab,v=>{state.cafeTab=v;});
   if(state.cafeTab==="stock"){
    const sec=section("Café warehouse");sec.className="chef-content";line(sec,"Your shared warehouse. Ingredients and prepared food are available across your workplaces.");
    const view=doc.createElement("div");sec.append(view);renderWarehouse(view,d,{locked,canAct:()=>isAtRoom("well"),submit:c=>void submit(c),doc});return;
   }
   if(state.cafeTab!=="cook"){
   const sec=section(state.cafeTab==="food"?"Today's menu":"Drinks");sec.className="chef-content";
   const n=d.needs;
   if(n){const metrics=doc.createElement("div");metrics.className="chef-needs";for(const [label,key] of [["Hunger","satiety"],["Hydration","hydration"]]){const cell=doc.createElement("div"),meter=doc.createElement("meter");meter.min=0;meter.max=100;meter.value=n[key];meter.setAttribute("aria-label",label);line(cell,label+" · "+n[key]+"/100");cell.append(meter);metrics.append(cell);}sec.append(metrics);}
   if(state.cafeTab==="food"){
    chefTile(sec,null,"Basic meal","Free recovery · cooldown applies",button("Eat",()=>{if(isAtRoom("well"))void submit({action:"Recover",args:["basicMeal"]});},locked||!n||n.satiety>=100));
    for(const [item,benefit] of [["bread","+30 hunger"],["breakfast","+35 hunger · +15 hydration"],["soup","+40 hunger · +30 hydration"]])chefTile(sec,item,itemName(item),stock(inv,item)+" in pantry · "+benefit,button("Eat",()=>{if(isAtRoom("well"))void submit({action:"EatFood",args:[item]});},locked||!stock(inv,item)||!n||(n.satiety>=100&&(item==="bread"||n.hydration>=100))));
    chefTile(sec,"eggs","Egg","From your pantry · +30 hunger",button("Eat",()=>{if(isAtRoom("well"))void submit({action:"Recover",args:["egg"]});},locked||!inv.eggs||!n||n.satiety>=100));
   }else{
    chefTile(sec,null,"Water","Free recovery · cooldown applies",button("Drink",()=>{if(isAtRoom("well"))void submit({action:"Recover",args:["water"]});},locked||!n||n.hydration>=100));
    chefTile(sec,"milk","Fresh milk",stock(inv,"milk")+" in pantry · +40 hydration",button("Drink",()=>{if(isAtRoom("well"))void submit({action:"Recover",args:["milk"]});},locked||!inv.milk||!n||(n.satiety>=100&&n.hydration>=100)));
    const future=doc.createElement("details"),summary=doc.createElement("summary");summary.textContent="Upcoming beverage menu";future.append(summary);futureList(future,plannedDrinks);sec.append(future);
   }
   line(sec,"Customer orders and café income require the next contract release.");return;
   }
  }
  if(full&&selected.id==="well"&&state.cafeTab==="cook"){
   if(!isAtRoom("well"))return;
   const b=d.business,info=d.kitchen??(b?.facilities?.Chef&&b.mealJobs?{slots:b.facilities.Chef.length,jobs:b.mealJobs,terms:b.terms}:null);
   if(!info||!b){line(body,"Kitchen status unavailable. Sync your bag.");return;}
   const kitchen=section("Recipe book");kitchen.className="chef-content";
   const chef=b.primary==="Chef"||b.secondary==="Chef",veg=(b.stock?.vegetables??0)+["tomato","cabbage","carrot","lettuce","bellPepper","pumpkin"].reduce((sum,k)=>sum+(b.stock?.[k]??0),0);
   const costs={breakfast:[["Wheat",1,inv.wheat],["Eggs",1,inv.eggs],["Milk",1,inv.milk]],bread:[["Wheat",2,inv.wheat]],soup:[["Vegetables",2,veg],["Milk",1,inv.milk]]};
   line(kitchen,(chef?"Chef kitchen":"Basic kitchen")+" · "+info.slots+" cooking stations");
   state.chefSlot=Math.max(0,Math.min(info.slots-1,state.chefSlot));
   const stations=doc.createElement("nav");stations.className="chef-slots";stations.setAttribute("aria-label","Cooking stations");
   for(let i=0;i<info.slots;i++){const job=info.jobs[i],status=!job?"Unknown":!job.ready?"Empty":job.ready<=Math.floor(Date.now()/1000)?"Ready":"Cooking",btn=button((i+1)+" · "+status,()=>{state.chefSlot=i;render();});btn.setAttribute("aria-pressed",String(i===state.chefSlot));stations.append(btn);}kitchen.append(stations);
   const job=info.jobs[state.chefSlot],i=state.chefSlot;
   if(!job)line(kitchen,"Station status unavailable.");
   else if(job.ready){const ready=job.ready<=Math.floor(Date.now()/1000);chefTile(kitchen,job.item,itemName(job.item),ready?"Ready to collect":"Cooking",button("Collect",()=>{if(isAtRoom("well"))void submit({action:"FinishMeal",args:[i]});},locked||!ready||b.used>=b.capacity));}
   else for(const item of chef?["bread","breakfast","soup"]:["bread","breakfast"]){
    const fee=b.secondary==="Chef"&&i>0?(info.terms?.fee??Infinity):0,enough=costs[item].every(([,n,have])=>have>=n)&&inv.coins>=fee;
    chefTile(kitchen,item,itemName(item),costs[item].map(([label,n,have])=>label+" "+have+"/"+n).join(" · ")+(Number.isFinite(fee)&&fee?" · "+fee+" Coin fee":""),button(enough?"Cook":"Missing supplies",()=>{if(isAtRoom("well"))void submit({action:"StartRecipe",args:[i,item]});},locked||!enough));
   }
   if(b.primary==="Chef"&&b.rules)kitchen.append(button("Upgrade kitchen · "+b.rules.facilityCost+" Coin",()=>{if(isAtRoom("well"))void submit({action:"UpgradeFacility",args:["Chef"]});},locked||info.slots>=b.rules.maxFacility||inv.coins<b.rules.facilityCost));
   const future=doc.createElement("details"),summary=doc.createElement("summary");summary.textContent="Upcoming food recipes";future.append(summary);futureList(future,plannedFood);kitchen.append(future);
  }
}
