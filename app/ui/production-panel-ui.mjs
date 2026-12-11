export function createProductionPanelUI({doc,body,button,render,artFor,line}){
  function chefNav(items,current,change){
   const nav=doc.createElement("nav");nav.className="chef-tabs";nav.setAttribute("aria-label","Facility views");
   for(const [id,label] of items){const btn=button(label,()=>{change(id);render();});btn.setAttribute("aria-pressed",String(current===id));btn.dataset.chefTab=id;nav.append(btn);}body.append(nav);
  }
  function chefTile(parent,item,title,detail,action){
   const tile=doc.createElement("article"),copy=doc.createElement("div"),name=doc.createElement("strong");
   tile.className="chef-tile";if(item)tile.append(artFor(item));name.textContent=title;copy.append(name);line(copy,detail);tile.append(copy);if(action)tile.append(action);parent.append(tile);
  }
 return {chefNav,chefTile};
}
