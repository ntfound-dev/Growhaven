const guides=Object.freeze({
 Starter:Object.freeze({
  title:"First adventure",
  intro:"Harvest and sell your first wheat to unlock your permanent profession.",
  steps:Object.freeze(["Plant wheat in the Starter Farm.","Water the wheat and harvest when ripe.","Sell your wheat at the Market Hall.","Choose a profession and claim its starter pack."])
 }),
 Farmer:Object.freeze({
  title:"Farmer tutorial",
  intro:"Grow crops on your own farmland and supply the village economy.",
  steps:Object.freeze([
   "Choose Wheat seeds and plant them in the Starter Farm plot.",
   "Water the crop and wait until it is ready to harvest.",
   "Harvest ripe crops and store or sell them through the Market Hall.",
   "Refill your watering can and use your owned land and equipment to grow more crops."
  ])
 }),
 Rancher:Object.freeze({
  title:"Rancher tutorial",
  intro:"Your ranch supplies food and materials that other professions need.",
  steps:Object.freeze([
   "Use the Ranch Gate to enter your ranch and visit the cattle barn, chicken coop or apiary.",
   "Refill the trough and water thirsty livestock before feeding; inspect health and cleanliness.",
   "Collect products when ready, including milk, eggs, honey and beeswax.",
   "Trade surplus products with the village and keep enough supplies for the next care cycle."
  ])
 }),
 Chef:Object.freeze({
  title:"Chef tutorial",
  intro:"Your kitchen turns ingredients from other professions into meals and drinks.",
  steps:Object.freeze([
   "Stock your pantry with ingredients from Farmers, Ranchers or the Market.",
   "Approach the Prep Table, Stove, Oven or Drinks Counter, use Interact and choose a recipe.",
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
 if(!guide){root.className="profession-tutorial";const note=doc.createElement("p");note.textContent="Connect and sync your character to see your profession guide. Open your own work area for interactive objectives.";root.append(note);return false;}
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
 // Read-only reference when the interactive journal is unavailable.
 return true;
}
