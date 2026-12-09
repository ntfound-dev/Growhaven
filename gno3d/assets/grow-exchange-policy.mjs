// Each feature has exactly one owning station.
export const exchangeStations=Object.freeze({
 ranks:Object.freeze({title:"GROW exchange",tabs:Object.freeze(["goods","convert"])}),
 assets:Object.freeze({title:"NFT marketplace",tabs:Object.freeze(["nft"])}),
 quests:Object.freeze({title:"GROW requests",tabs:Object.freeze(["orders"])}),
 well:Object.freeze({title:"Café services",tabs:Object.freeze(["services"]),service:"cafe"}),
 workshop:Object.freeze({title:"Tool repair",tabs:Object.freeze(["services"]),service:"repair"})
});
export const exchangeStation=id=>Object.hasOwn(exchangeStations,id)?exchangeStations[id]:null;
export const exchangeAllows=(id,tab)=>exchangeStation(id)?.tabs.includes(tab)===true;
