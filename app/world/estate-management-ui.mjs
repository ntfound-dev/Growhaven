import {chefRecipes} from "../chain/production-v012-catalog.mjs";
import {canQueueCafe,canServeCafe} from "../chain/estate-services-v013.mjs";
const human=s=>s.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,c=>c.toUpperCase());
export function renderEstateManagement({doc,section,d,inv,role,view="all",locked,isAtRoom,submit,button,openCafeOffers=()=>false}){
 const chef=role==="Chef",room=chef?"well":"workshop",b=d.business,services=d.estateServices,now=Math.floor(Date.now()/1000);
 const make=(tag,text,parent=section)=>{const el=doc.createElement(tag);if(text!==undefined)el.textContent=text;parent.append(el);return el;};
 const action=(title,command,disabled=false,parent=section)=>{parent.append(button(title,()=>{if(!locked&&!disabled&&isAtRoom(room))submit(command);},locked||disabled));};
 const heading=text=>make("h3",text);
 const priceControl=(label,max,initial,onSave,min=0)=>{const row=make("div");row.className="estate-price-form";const field=make("label",label,row),input=make("input",undefined,field);input.type="number";input.min=String(min);input.max=String(max);input.step="1";input.value=initial===null?"":String(initial);input.placeholder=String(min)+"–"+max;input.disabled=locked;row.append(button("Save",()=>{const v=Number(input.value);if(!locked&&isAtRoom(room)&&input.value.trim()!==""&&Number.isInteger(v)&&v>=min&&v<=max)onSave(v);},locked));};
 const show=sectionId=>!chef||view==="all"||view===sectionId;
 if(!chef)heading("Capacity and facilities");
 const count=b?.facilities?.[role]?.length,rules=b?.rules;
 if(show("manage")&&Number.isInteger(count)&&rules){make("p",count+" / "+rules.maxFacility+" production stations");action("Upgrade facility · "+rules.facilityCost+" Coin",{action:"UpgradeFacility",args:[role]},b.primary!==role||count>=rules.maxFacility||inv.coins<rules.facilityCost);}
 if(!chef){if(Number.isSafeInteger(b?.capacity)&&rules){make("p","Warehouse: "+b.used+" / "+b.capacity);action("Upgrade storage · "+rules.warehouseCost+" Coin",{action:"UpgradeWarehouse",args:[]},b.capacity>=rules.maxWarehouse||inv.coins<rules.warehouseCost);}heading("Repair service");make("p","Restore up to 10 tool charges using 1 part. Set zero to close the service. Current price unavailable.");priceControl("Repair price (Coin)",100,null,v=>submit({action:"SetWorkshopRepairPrice",args:[v]}));make("p","GROW repair offers are managed at the player marketplace.");return;}
 if(!services?.state){make("p","Cafe state unavailable. Sync your bag.");return;}
 const {state,menu,queue,demand,installations}=services;
 make("p",(state.open?"Open":"Closed")+" · Reputation "+state.reputation+"/100");
 if(show("orders"))action(state.open?"Close cafe":"Open cafe",{action:"SetCafeOpen",args:[!state.open]});
 if(show("orders")){make("p","Revenue "+state.revenue+" Coin · Player orders "+state.playerOrders+" · NPC "+state.npcCount+"/"+demand.limit);make("p",queue.occupied+" / "+queue.capacity+" seats occupied");}
 const table=installations?.cafeTable;if(show("manage")&&table){heading("Cafe furniture");make("p",table.installed?"Extra table installed":"Install a crafted cafe table for extra seats.");action(table.installed?"Remove cafe table":"Install cafe table",{action:table.installed?"RemoveWorkshopItem":"InstallWorkshopItem",args:["cafeTable"]},table.installed?b.used>=b.capacity:(inv.cafeTable??0)<1);}
 if(show("menu")){
 heading("Menu prices");
 const select=make("select");select.setAttribute("aria-label","Menu dish");for(const k of Object.keys(chefRecipes)){const o=make("option",human(k),select);o.value=k;}
 const row=make("div"),input=make("input",undefined,row);row.className="estate-price-form";input.type="number";input.min="0";input.max="100";input.step="1";input.setAttribute("aria-label","Menu price in Coin");
 const setPrice=()=>{input.value=String(menu.find(r=>r.item===select.value)?.price??0);};setPrice();select.onchange=setPrice;select.disabled=input.disabled=locked;
 row.append(button("Save menu price",()=>{const v=Number(input.value);if(!locked&&isAtRoom(room)&&input.value.trim()!==""&&Number.isInteger(v)&&v>=0&&v<=100)submit({action:"SetCafeMenu",args:[select.value,v]});},locked));make("p","Set price to zero to remove a dish. NPC demand has a separate price ceiling.");
 }
 if(show("orders")){
 heading("NPC customer queue");make("p","Today's NPC revenue "+state.npcRevenue+"/"+demand.coinLimit+" Coin");
 for(const t of queue.tickets){const card=make("article");card.className="estate-service-row";make("strong",human(t.item)+" (ticket "+t.id+")",card);make("p",t.served?"Dining":now<t.ready?"Preparing order":"Ready to serve",card);if(!t.served&&!t.guest){action("Serve · "+t.price+" Coin",{action:"ServeCafeTicket",args:[t.id]},!canServeCafe(services,t,now),card);action("Cancel ticket",{action:"CancelCafeTicket",args:[t.id]},now>=t.until,card);}}
 for(const r of menu){const card=make("article");card.className="estate-service-row";make("strong",human(r.item)+" — "+r.price+" Coin",card);make("p",r.stock+" in pantry · NPC max "+(r.cap??"—")+" Coin",card);action("Invite customer",{action:"QueueCafeNPC",args:[r.item,r.price]},!canQueueCafe(services,r,now),card);}
 if(!menu.length)make("p","Add a prepared meal to your menu to invite customers.");
 make("p","Reopen or sync the panel to refresh queue timers. Final availability is checked on-chain.");
 }
 if(show("menu")){
 heading("Player marketplace");
 make("p","Trade prepared food with other players using GROW. Coin café sales remain separate.");
 const marketplace=button("Open GROW café offers",()=>{if(!locked&&isAtRoom(room))openCafeOffers();},locked);
 marketplace.className="estate-marketplace-link";section.append(marketplace);
 }
}
