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

// Canonical recipe/product card. Network adapters supply only item data and actions.
export function createEstateRecipeCard({doc,artFor,item,title,description="",requirements=[],type="",pick=null,selected=false}){
 const make=(tag,text,cls)=>{const e=doc.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
 const human=value=>String(value).replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,c=>c.toUpperCase());
 const row=make("article",undefined,"estate-recipe"),copy=make("div",undefined,"estate-recipe-copy"),top=make("div",undefined,"estate-recipe-title");
 if(item)row.append(artFor(item));if(title)top.append(make("strong",title));if(type)top.append(make("small",type,"estate-recipe-tag"));
 copy.append(top);if(description)copy.append(make("p",description));
 if(requirements.length){const needs=make("div",undefined,"estate-ingredients");for(const r of requirements){const chip=make("span",human(r.item)+" "+r.owned+"/"+r.required);chip.dataset.available=String(r.owned>=r.required);needs.append(chip);}copy.append(needs);}
 row.append(copy);if(pick){pick.className="estate-recipe-select";pick.setAttribute("aria-pressed",String(selected));row.append(pick);row.dataset.selected=String(selected);}
 return row;
}
