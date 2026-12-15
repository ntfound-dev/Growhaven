const guides=Object.freeze({
 Farmer:Object.freeze({
  title:"Farmer tutorial",
  intro:"On the current V0.1.3 world, your first successful wheat harvest and sale unlocks profession selection.",
  steps:Object.freeze([
   "Choose Wheat seeds and plant them in the Starter Farm plot.",
   "Water the crop and wait until it is ready to harvest.",
   "Harvest the wheat, then sell it through the Village Market.",
   "After choosing Farmer, claim the free Farmer starter pack and grow crops for the other professions."
  ])
 }),
 Rancher:Object.freeze({
  title:"Rancher tutorial",
  intro:"Your ranch supplies food and materials that other professions need.",
  steps:Object.freeze([
   "Use the Ranch Gate to enter your ranch and visit the cattle barn, chicken coop or apiary.",
   "Feed and water your livestock or colonies; inspect their condition and keep their areas clean.",
   "Collect products when ready, including milk, eggs, honey and beeswax.",
   "Trade surplus products with the village and keep enough supplies for the next care cycle."
  ])
 }),
 Chef:Object.freeze({
  title:"Chef tutorial",
  intro:"Your kitchen turns ingredients from other professions into meals and drinks.",
  steps:Object.freeze([
   "Stock your pantry with ingredients from Farmers, Ranchers or the Market.",
   "Open the kitchen, choose a recipe and an available production slot, then start cooking.",
   "Collect finished meals or drinks when the production timer is complete.",
   "Set your café menu and prices, open the café and serve waiting customers."
  ])
 }),
 Craftsman:Object.freeze({
  title:"Craftsman tutorial",
  intro:"Your workshop turns raw materials into tools, equipment and useful goods for the village.",
  steps:Object.freeze([
   "Gather wood at the timber yard and obtain stone, iron, leather and fiber through NPCs or trade.",
   "Process raw materials into planks, iron ingots, cloth and leather straps.",
   "Choose a workshop recipe and produce tools, parts or other crafted goods.",
   "Supply other professions through the Market, requests and player trades."
  ])
 })
});

export function professionTutorial(role){
 return guides[role]??null;
}

export function renderProfessionTutorial(root,role,doc=root?.ownerDocument){
 if(!root||!doc)return false;
 root.replaceChildren();
 const guide=professionTutorial(role);
 if(!guide)return false;
 root.className="profession-tutorial";
 const heading=doc.createElement("h3");
 heading.textContent=guide.title;
 const intro=doc.createElement("p");
 intro.textContent=guide.intro;
 const list=doc.createElement("ol");
 for(const step of guide.steps){
  const item=doc.createElement("li");
  item.textContent=step;
  list.append(item);
 }
 root.append(heading,intro,list);
 if(doc.getElementById?.("adventure-tutorial")){const launch=doc.createElement("button");launch.type="button";launch.textContent="Open interactive guide";launch.onclick=()=>{root.closest("dialog")?.close();doc.dispatchEvent(new Event("growhaven:open-tutorial"));};root.append(launch);}
 return true;
}
