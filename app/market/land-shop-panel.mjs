export function renderLandShopPanel({doc,s,section,line,button,submit,locked,task,session}){

   const offer=s.land;
   const sec=section("Farmland");sec.className="village-land-shop";
   const hero=doc.createElement("div");hero.className="land-shop-hero";
   const art=doc.createElement("img");art.src="./assets/nft/land.svg";art.alt="";
   const detail=doc.createElement("div"),title=doc.createElement("strong");title.textContent="One extra field";detail.append(title);line(detail,"Property NFT");hero.append(art,detail);sec.append(hero);
   if(offer){
    const price=doc.createElement("strong");price.className="land-shop-price";price.textContent=offer.cost+" Coin";detail.append(price);
    const meter=doc.createElement("meter");meter.min=0;meter.max=offer.max;meter.value=offer.owned;meter.setAttribute("aria-label","Owned fields");line(sec,offer.owned+" / "+offer.max+" fields owned");sec.append(meter);line(sec,"Balance: "+offer.coins+" Coin");
    if(!offer.enabled)line(sec,offer.owned>=offer.max?"All fields unlocked":"Need "+offer.missing+" more Coin");
   }else line(sec,"Refresh to check your land allowance.");
   sec.append(button(offer?.enabled?"Buy land for "+offer.cost+" Coin":offer&&offer.owned>=offer.max?"Land limit reached":offer?"Not enough Coin":"Buy land",()=>{if(offer?.enabled)void submit({action:"ExpandLand",args:[],expectedCost:offer.cost,expectedOwned:offer.owned});},locked||!offer?.enabled));
   const refresh=button("Refresh offer",()=>void task(()=>session.readLand()),locked);refresh.className="land-shop-refresh";sec.append(refresh);return;
}
