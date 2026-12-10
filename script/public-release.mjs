// Public release only. Legacy fixtures are retained in the source tree for regression tests.
export function canonicalPublicSearch(path,search){
 const p=new URLSearchParams(search);
 if(path==="gno3d/play.html"){const mode=p.get("mode")==="world-v013"?"world-v013":"world-v012";p.delete("mode");p.set("mode",mode);}
 else if(path==="gno3d/village.html"){const realm=p.get("realm")==="v013"?"v013":"v012";p.delete("realm");p.set("realm",realm);}
 return p.toString();
}
const home="./#account-setup";
const retired=new Map([["gno3d/world-play.html",home],["gno3d/world.html",home],["gno3d/network.html",home],["gno3d/asset-catalog.html","./village.html?realm=v012&station=assets&view=registry"]]);
function redirect(destination){return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Growhaven</title><meta http-equiv="refresh" content="0;url='+destination.replaceAll("&","&amp;")+'"></head><body><a href="'+destination.replaceAll("&","&amp;")+'">Open Growhaven V0.1.2</a></body></html>\n';}
export function publicReleaseHtml(path,html){
 if(retired.has(path))return redirect(retired.get(path));
 if(path==="gno3d/index.html"){
  const remove=(pattern)=>{if(!pattern.test(html))throw Error("Missing public launcher section: "+pattern);html=html.replace(pattern,"");};
  remove(/<details class="legacy-appearance">[\s\S]*?<\/details>/);
  remove(/<a id="local-start"[\s\S]*?<\/a>/);
  remove(/<details class="advanced">[\s\S]*?<\/details>/);
  remove(/<script type="module" src="\.\/launcher\.mjs"><\/script>/);
  html=html.replace(" Previous World Full progress is separate.","").replace(". New-world gates and map; separate blockchain progress.","").replace("</section>\n <p><a href=\"./village.html?realm=v012\">","</section>\n <p><a href=\"./village.html?realm=v012\">");
  html=html.replace("<footer>","<details class=\"advanced\"><summary>Wallet help</summary><div class=\"links\"><a href=\"./?release=v013#account-setup\">Try V0.1.3 (new world)</a><a href=\"./?release=v012#account-setup\">V0.1.2 character and farm</a><a href=\"https://adena.app/\" target=\"_blank\" rel=\"noopener noreferrer\">Get Adena</a><a href=\"https://faucet.gno.land/\" target=\"_blank\" rel=\"noopener noreferrer\">Testnet faucet</a></div></details><footer>");
 }
 if(["gno3d/play.html","gno3d/village.html"].includes(path)){
  // Synchronous, before any module or RPC runs. No legacy realm reads or writes.
  const guard="<script>(()=>{const canonical="+canonicalPublicSearch.toString()+";const next=canonical("+JSON.stringify(path)+",location.search);if(location.search.slice(1)!==next)history.replaceState(null,\"\",location.pathname+\"?\"+next+location.hash);})();</script>";
  html=html.replace("<head>","<head>"+guard);
  if(path==="gno3d/play.html")html=html.replace(/href="\.\/world-play\.html(?:\?realm=full)?"/g,'href="./#account-setup"');
 }
 return html;
}
