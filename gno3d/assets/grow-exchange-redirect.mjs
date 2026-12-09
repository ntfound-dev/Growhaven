// Compatibility for old bookmarks; no separate marketplace page.
const tab=new URLSearchParams(location.search).get("tab");
const station=tab==="nft"?"assets":tab==="orders"?"quests":"ranks";
location.replace("./village.html?realm=v012&station="+station+(station==="assets"?"&view=registry":""));
