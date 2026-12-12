import {pricedScene} from "../chain/village-session.mjs";
import {ranchEstateOffers} from "../chain/ranch-estate-v013.mjs";
import {validAddress} from "../chain/gno-rpc.mjs";
import {stationCommands,labels} from "./station-commands.mjs";

export function renderLivestockShopPanel({doc,full,selectedAnimal,section,line,button,d,inv,s,submit,locked,task,session,msg}){

   const sec=section(full?"Bring your animal home":"Productive hens");
   if(full){const cow=selectedAnimal==="cow",price=cow?24:12,art=doc.createElement("img");art.className="animal-checkout-art";art.src="./assets/nft/"+selectedAnimal+".svg";art.alt="";sec.className="animal-checkout";sec.append(art);line(sec,(cow?"Cow":"Hen")+" for "+price+" Coin");line(sec,"Your balance: "+inv.coins+" Coin");sec.append(button("Buy "+selectedAnimal+" for "+price+" Coin",()=>void submit({action:cow?"BuyCow":"BuyHen",args:[]}),locked||inv.coins<price));line(sec,"Care for your animals back at your farm.");}
   else sec.append(button(labels.BuyHen,()=>void submit({action:"BuyHen",args:[]}),locked||inv.coins<12));
   if(pricedScene(s.scope?.realm)&&inv.role==="Rancher"){
    const ranch=section("Ranch property & animals");ranch.className="village-land-shop";
    if(d.ranchEstate&&d.starter?.state==="CLAIMED"){
     for(const c of d.ranchEstate.capacity){const row=doc.createElement("article");line(row,c.label+" · "+c.used+" / "+c.capacity+" slots");if(c.reserved)line(row,"An expansion is listed. Extra capacity is reserved.");const m=doc.createElement("meter");m.min=0;m.max=c.capacity;m.value=c.used;m.setAttribute("aria-label",c.label+" capacity");row.append(m);ranch.append(row);}
     line(ranch,"Hives "+d.ranchEstate.hives+" · Colonies "+d.ranchEstate.colonies);
     const offers=ranchEstateOffers(d.ranchEstate,inv.coins);
     for(const [title,actions] of [["Breeding animals",["BuyBreedingMale"]],["Beekeeping",["BuyBeehive","BuyBeeColony"]],["Ranch expansion",["BuyRanchExpansion"]]]){
      const available=offers.filter(o=>actions.includes(o.command.action));if(!available.length)continue;
      const group=doc.createElement("div");group.className="livestock-offer-group";const heading=doc.createElement("h4");heading.textContent=title;group.append(heading);
      for(const o of available){const b=button(o.label+" · "+o.cost+" Coin",()=>{if(o.enabled)void submit(o.command);},locked||!o.enabled);group.append(b);}ranch.append(group);
     }
     line(ranch,"NFTs appear in your ranch after confirmation. Assign colonies at your apiary.");
    }else line(ranch,"Claim your Rancher starter and sync to view verified capacity.");
   }
   for(const a of full?[]:d.assets){const row=doc.createElement("article");line(row,"Hen #"+a.id+" · "+(a.owner===s.scope.account?"Yours":a.owner)+" · "+(a.ready?"Production active":"Idle"));
    for(const c of stationCommands("assets",a,inv,s.scope.account,Math.floor(Date.now()/1000))){
     if(c.action==="TransferAsset"){const input=doc.createElement("input");input.placeholder="Recipient Onyx address";input.setAttribute("aria-label","Recipient Onyx address");input.autocomplete="off";row.append(input,button(labels[c.action],()=>{const to=input.value.trim();if(!validAddress(to)||to===s.scope.account){msg("Enter a different valid Onyx recipient.");return;}if(confirm("Transfer hen #"+a.id+" to "+to+"?"))void submit({action:c.action,args:[a.id,to]});},locked));}
     else row.append(button(labels[c.action],()=>void submit(c),locked));
    }sec.append(row);}
   if(!full)sec.append(button("Latest",()=>void task(()=>session.refresh()),locked),button("Older",()=>void task(()=>session.refresh(undefined,d.nextAsset)),locked||!d.nextAsset));
}
