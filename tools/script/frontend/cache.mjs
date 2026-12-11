import {createHash} from "node:crypto";

// Public static bytes only. Revalidate every use to avoid stale release modules.
export const publicCacheControl="public, max-age=0, must-revalidate";
export function staticCacheHeaders(body){
 return {"cache-control":publicCacheControl,etag:'"'+createHash("sha256").update(body).digest("hex")+'"'};
}
export function matchesETag(value,etag){
 return typeof value==="string"&&value.split(",").some(part=>{
  const tag=part.trim().replace(/^W\//,"");
  return tag==="*"||tag===etag;
 });
}
export function sendStatic(req,res,body,contentType){
 const headers={...staticCacheHeaders(body),"content-type":contentType,"x-content-type-options":"nosniff"};
 if((req.method==="GET"||req.method==="HEAD")&&matchesETag(req.headers["if-none-match"],headers.etag)){res.writeHead(304,headers).end();return;}
 res.writeHead(200,headers).end(req.method==="HEAD"?undefined:body);
}
