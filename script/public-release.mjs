// Production is beta V0.1.3 only. V0.1.2 is available solely in an isolated regression build.
export function canonicalPublicSearch(path,search,version="v013"){
 const p=new URLSearchParams(search);
 if(path==="gno3d/index.html"){p.delete("release");p.set("release",version);}
 else if(path==="gno3d/play.html"){p.delete("mode");p.set("mode","world-"+version);}
 else if(path==="gno3d/village.html"){p.delete("realm");p.set("realm",version);}
 return p.toString();
}
const home="./#account-setup";
function redirect(destination,version){return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Growhaven</title><meta http-equiv="refresh" content="0;url='+destination.replaceAll("&","&amp;")+'"></head><body><a href="'+destination.replaceAll("&","&amp;")+'">Open Growhaven '+(version==="v013"?"V0.1.3":"V0.1.2")+'</a></body></html>\n';}
export function publicReleaseHtml(path,html,{version="v013"}={}){
 if(!["v012","v013"].includes(version))throw Error("Invalid public release");
 const retired=new Map([["gno3d/world-play.html",home],["gno3d/world.html",home],["gno3d/network.html",home],["gno3d/asset-catalog.html","./village.html?realm="+version+"&station=assets&view=registry"]]);
 if(retired.has(path))return redirect(retired.get(path),version);
 if(path==="gno3d/index.html"){
  const remove=(pattern)=>{if(!pattern.test(html))throw Error("Missing public launcher section: "+pattern);html=html.replace(pattern,"");};
  remove(/<details class="legacy-appearance">[\s\S]*?<\/details>/);
  remove(/<a id="local-start"[\s\S]*?<\/a>/);
  remove(/<details class="advanced">[\s\S]*?<\/details>/);
  remove(/<script type="module" src="\.\/launcher\.mjs"><\/script>/);
  html=html.replace(". New-world gates and map; separate blockchain progress.","");
  html=html.replaceAll("mode=world-v012","mode=world-"+version).replaceAll("realm=v012","realm="+version);
  if(version==="v013")html=html.replace('id="release-label">Onyx testnet','id="release-label">Onyx · V0.1.3').replace("V0.1.3 starts a new character and farm. Previous progress remains in the previous world.","Welcome to the beta world. Create a character if you are new here.");
  html=html.replace("<footer>",'<details class="advanced"><summary>Wallet help</summary><div class="links"><a href="https://adena.app/" target="_blank" rel="noopener noreferrer">Get Adena</a><a href="https://faucet.gno.land/" target="_blank" rel="noopener noreferrer">Testnet faucet</a></div></details><footer>');
 }
 if(["gno3d/index.html","gno3d/play.html","gno3d/village.html"].includes(path)){
  // Before modules or RPC: reject all old realm routes, preserving unrelated parameters.
  const guard="<script>(()=>{const canonical="+canonicalPublicSearch.toString()+";const next=canonical("+JSON.stringify(path)+",location.search,"+JSON.stringify(version)+");if(location.search.slice(1)!==next)history.replaceState(null,\"\",location.pathname+\"?\"+next+location.hash);})();</script>";
  html=html.replace("<head>","<head>"+guard);
  if(path==="gno3d/play.html")html=html.replace(/href="\.\/world-play\.html(?:\?realm=full)?"/g,'href="./#account-setup"');
 }
 return html;
}
