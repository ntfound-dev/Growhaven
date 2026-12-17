// Local, read-only handbook. No fake transactions, tutorial rewards, or chain writes.
const common=[['home','Check your needs','Rest, eat and drink at Home & care.'],['warehouse','Manage storage','Check confirmed goods, reserved capacity and equipment. Upgrade storage when needed.'],['market','Trade supplies','Inspect the NPC price before buying or selling.'],['orders','Trade with players','Post an order or barter, or inspect a known record ID.'],['quests','Daily requests','Read today’s request before completing it.']];
const lessons={
 Farmer:[['field','Plant and care','Choose a crop, then plant, water and harvest when the chain says it is ready.'],['equipment','Maintain tools','Inspect NFT IDs and repair used tools.']],
 Rancher:[['barn','Care for animals','Water and feed the owned animal before collecting its produce.'],['apiary','Keep bees','Buy and assign owned hive and colony NFTs; maintain water and health.'],['feed','Prepare feed','Prepare a batch and collect it after its ready time.']],
 Chef:[['prep','Prepare ingredients','Review the recipe ingredients before choosing a job slot.'],['oven','Bake a meal','Start a recipe and collect when ready.'],['stove','Cook meals','Choose a stove recipe.'],['drinks','Prepare drinks','Use the drinks counter and gather kitchen water.'],['cafe','Serve customers','Set prices, open your café and manage orders.']],
 Craftsman:[['workshop','Craft goods','Inspect a recipe, choose an available job slot, and collect after readiness.'],['equipment','Maintain equipment','Check a repair quote and the NFT before submitting.']]
};
export function stellarLessons(role){return [...(lessons[role]??[]),...common];}
export function mountStellarHandbook(root,{open}){
 let role=null,busy=false;
 return {setRole(next){if(role===next)return;role=next;root.replaceChildren();for(const [facility,title,description] of stellarLessons(role)){const p=document.createElement('p'),heading=document.createElement('strong'),button=document.createElement('button');heading.textContent=title;button.type='button';button.textContent='Open '+title.toLowerCase();button.disabled=busy;button.onclick=()=>open(facility);p.append(heading,document.createElement('br'),document.createTextNode(description),document.createElement('br'),button);root.append(p);}},setBusy(v){busy=v;for(const b of root.querySelectorAll('button'))b.disabled=v;}};
}
