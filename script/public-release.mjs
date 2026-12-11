// Production is beta V0.1.3 only. V0.1.2 is available solely in an isolated regression build.
export function canonicalPublicSearch(path,search,version="v013"){
 const p=new URLSearchParams(search);
 if(path==="app/index.html"){p.delete("release");p.set("release",version);}
 else if(path==="app/play.html"){p.delete("mode");p.set("mode","world-"+version);}
 else if(path==="app/village.html"){p.delete("realm");p.set("realm",version);}
 return p.toString();
}
const home="./#account-setup";
function redirect(destination,version){return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Growhaven</title><meta http-equiv="refresh" content="0;url='+destination.replaceAll("&","&amp;")+'"></head><body><a href="'+destination.replaceAll("&","&amp;")+'">Open Growhaven '+(version==="v013"?"V0.1.3":"V0.1.2")+'</a></body></html>\n';}
export function publicReleaseHtml(path,html,{version="v013"}={}){
 if(!["v012","v013"].includes(version))throw Error("Invalid public release");
 const retired=new Map([["app/world-play.html",home],["app/world.html",home],["app/network.html",home],["app/asset-catalog.html","./village.html?realm="+version+"&station=assets&view=registry"]]);
 if(retired.has(path))return redirect(retired.get(path),version);
 if(path==="app/index.html"){
  const remove=(pattern)=>{if(!pattern.test(html))throw Error("Missing public launcher section: "+pattern);html=html.replace(pattern,"");};
  remove(/<details class="legacy-appearance">[\s\S]*?<\/details>/);
  remove(/<a id="local-start"[\s\S]*?<\/a>/);
  remove(/<details class="advanced">[\s\S]*?<\/details>/);
  remove(/<script type="module" src="\.\/pages\/launcher\.mjs"><\/script>/);
  html=html.replace(". New-world gates and map; separate blockchain progress.","");
  html=html.replaceAll("mode=world-v012","mode=world-"+version).replaceAll("realm=v012","realm="+version);
  if(version==="v013")html=html.replace('id="release-label">Onyx testnet','id="release-label">Onyx · V0.1.3');
  // The launcher supplies its own wallet help dialog and secondary navigation.
 }
 if(["app/index.html","app/play.html","app/village.html"].includes(path)){
  // Before modules or RPC: reject all old realm routes, preserving unrelated parameters.
  const guard="<script>(()=>{const canonical="+canonicalPublicSearch.toString()+";const next=canonical("+JSON.stringify(path)+",location.search,"+JSON.stringify(version)+");if(location.search.slice(1)!==next)history.replaceState(null,\"\",location.pathname+\"?\"+next+location.hash);})();</script>";
  html=html.replace("<head>","<head>"+guard);
  if(path==="app/play.html")html=html.replace(/href="\.\/world-play\.html(?:\?realm=full)?"/g,'href="./#account-setup"');
 }
 return html;
}
