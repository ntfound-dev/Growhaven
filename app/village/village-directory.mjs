// One directory for Public Village and profession estates. Navigation remains owned by the scene.
const NS="http://www.w3.org/2000/svg";
const icons={
 market:"M3 9l2-5h14l2 5M3 9v3a3 3 0 0 0 6 0V9m0 3a3 3 0 0 0 6 0V9m0 3a3 3 0 0 0 6 0V9M5 15v5h14v-5M10 20v-5h4v5",
 quests:"M5 3h14v18H5zM8 8h8M8 12h8M8 16h5",
 ranks:"M8 4h8v5a4 4 0 0 1-8 0zM8 6H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4M12 13v5M8 21h8M10 18h4",
 assets:"M4 9l8-5 8 5v10l-8 2-8-2zM4 9l8 5 8-5M12 14v7M8 6l8 5",
 home:"M3 11l9-8 9 8M5 10v11h14V10M10 21v-7h4v7",
 farm:"M3 11l9-7 9 7M5 10v11h14V10M9 21v-7h6v7M9 14l6 7m0-7l-6 7",
 ranch:"M4 21V7l8-4 8 4v14M4 9h16M8 21V12h8v9M2 21h20",
 well:"M4 3v6a3 3 0 0 0 6 0V3M7 3v18M18 3c-3 3-4 7-3 10h3m0-10v18",
 workshop:"M14 6l4-4 4 4-4 4-4-1-9 12-3-3 12-9z",
 warehouse:"M3 9l9-5 9 5v12H3zM7 21V12h10v9M7 16h10",
 gate:"M4 21V7l8-4 8 4v14M4 8h16M9 21V11h6v10",
 arrow:"M9 6l6 6-6 6",
 navigate:"M3 11l18-8-8 18-2-8z",
 pin:"M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0zM12 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6"
};
const copy={home:["Home","Rest & recover"],market:["Market","Buy, sell & convert"],quests:["Quest Board","Requests & barter"],ranks:["Leaderboard","Weekly village scores"],well:["Village Café","Meals, drinks & kitchen"],workshop:["Craftsman Workshop","Craft goods & tools"],warehouse:["Warehouse","Shared stock & capacity"],assets:["Livestock Exchange","Animals, land & trading"],farm:["Farm Gate","Your homestead"],ranch:["Ranch Gate","Animal homestead"]};
const serviceOrder=["market","quests","ranks","assets","well","workshop","home","warehouse"];
const gateOrder=["farm","ranch","well","workshop"];
const isGate=s=>s.portal||s.id==="farm"||s.id==="ranch";
export function directoryGroups(stations,{estate=false}={}){
 const order=(list,ids)=>list.slice().sort((a,b)=>(ids.includes(a.id)?ids.indexOf(a.id):ids.length)-(ids.includes(b.id)?ids.indexOf(b.id):ids.length));
 return [{label:estate?"Your estate":"Village services",stations:order(stations.filter(s=>!isGate(s)),serviceOrder)},{label:estate?"Travel":"Profession gates",stations:order(stations.filter(isGate),gateOrder)}].filter(g=>g.stations.length);
}
export function directoryCopy(s,{estate=false,v012=false}={}){
 if(v012&&s.id==="market")return ["Market","Seeds & supplies"];
 if(v012&&s.id==="ranks")return ["Civic Hall","GROW exchange"];
 if(v012&&s.id==="quests")return ["Quest Board","Requests, rankings & referrals"];
 if(s.id==="farm")return estate?["Village Gate","Return to Public Village"]:copy.farm;
 if(s.portal&&s.id==="well")return ["Chef Gate","Culinary estate"];
 if(s.portal&&s.id==="workshop")return ["Craftsman Gate","Workshop estate"];
 const [title,subtitle]=copy[s.id]??[s.name,"Visit this destination"];
 return [s.room?s.name:title,subtitle];
}
export function stationIcon(doc,key){const svg=doc.createElementNS(NS,"svg");svg.setAttribute("viewBox","0 0 24 24");svg.setAttribute("fill","none");svg.setAttribute("stroke","currentColor");svg.setAttribute("stroke-width","1.6");svg.setAttribute("stroke-linecap","round");svg.setAttribute("stroke-linejoin","round");svg.setAttribute("aria-hidden","true");const path=doc.createElementNS(NS,"path");path.setAttribute("d",icons[key]??icons.pin);svg.append(path);return svg;}
export function mountVillageDirectory(root,stations,choose,options={}){
 const doc=root.ownerDocument,groups=directoryGroups(stations,options);
 const tabs=doc.createElement("div");tabs.className="directory-tabs";tabs.setAttribute("role","group");tabs.setAttribute("aria-label","Destination categories");
 const buttons=[],sections=[],tabButtons=[];
 const activate=index=>{for(let i=0;i<sections.length;i++){sections[i].hidden=i!==index;tabButtons[i].setAttribute("aria-pressed",String(i===index));}root.dataset.category=String(index);};
 root.replaceChildren(tabs);
 for(const [index,group] of groups.entries()){
  const tab=doc.createElement("button");tab.type="button";tab.dataset.directoryTab=String(index);tab.textContent=index===0?(options.estate?"Estate":"Village"):(options.estate?"Travel":"Gates");tab.setAttribute("aria-controls","directory-group-"+index);tab.onclick=()=>activate(index);tabs.append(tab);tabButtons.push(tab);
  const section=doc.createElement("section");section.className="directory-group";section.id="directory-group-"+index;section.setAttribute("aria-label",group.label);
  for(const s of group.stations){const b=doc.createElement("button"),icon=doc.createElement("span"),copy=doc.createElement("span"),title=doc.createElement("strong"),sub=doc.createElement("small"),arrow=doc.createElement("span");
   b.type="button";b.className="directory-row";b.dataset.station=s.id;b.setAttribute("aria-pressed","false");
   icon.className="directory-emblem";icon.append(stationIcon(doc,s.id));copy.className="directory-copy";[title.textContent,sub.textContent]=directoryCopy(s,options);copy.append(title,sub);
   arrow.className="directory-chevron";arrow.append(stationIcon(doc,options.v012?"navigate":"arrow"));if(options.v012)b.setAttribute("aria-label","Navigate to "+title.textContent);b.append(icon,copy,arrow);b.onclick=()=>choose(s);section.append(b);buttons.push(b);
  }
  root.append(section);sections.push(section);
 }
 tabs.hidden=groups.length<2;activate(0);
 return {reset:()=>activate(0),select:id=>{for(const b of buttons)b.setAttribute("aria-pressed",String(b.dataset.station===id));}};
}
