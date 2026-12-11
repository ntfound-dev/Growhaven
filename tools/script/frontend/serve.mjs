import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import {isFrontendFile} from './frontend-files.mjs';
import {retiredFrontendHtml} from './public-release.mjs';
import {resolve, relative, extname, sep} from 'node:path';
const root=resolve(import.meta.dirname,'../../..',process.env.GROWHAVEN_SERVE_DIST==='1'?'dist':'.');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.json':'application/json; charset=utf-8','.webmanifest':'application/manifest+json','.ico':'image/x-icon','.webp':'image/webp','.txt':'text/plain; charset=utf-8'};
const port=Number(process.env.PORT||process.env.FE_PORT||4173);
const localApi=process.env.GROWHAVEN_LOCAL_API==='1'
 ? (await import('../backend/local-api.mjs')).createLocalApi() : null;
createServer(async(req,res)=>{
  if(localApi){
   try{if(await localApi(req,res))return;}
   catch{if(!res.headersSent)res.writeHead(500);res.end();return;}
  }
  let pathname;try{pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);}catch{res.writeHead(400).end('Bad URL');return;}
  if(pathname==='/'){res.writeHead(302,{location:'/app/','cache-control':'no-store'}).end();return;}
  const target=new URL(req.url,'http://localhost');
  if(target.pathname==='/gno3d'||target.pathname.startsWith('/gno3d/')){res.writeHead(302,{location:(target.pathname==='/gno3d'?'/app/':target.pathname.replace(/^\/gno3d\//,'/app/'))+target.search,'cache-control':'no-store'}).end();return;}
  if(process.env.GROWHAVEN_SERVE_DIST!=='1'&&['/app/assets/three.mjs','/app/assets/three-license.txt'].includes(pathname)){
    try{const three=new URL(import.meta.resolve('three'));const license=pathname.endsWith('.txt');const body=await readFile(license?new URL('../LICENSE',three):three);res.writeHead(200,{'content-type':license?'text/plain; charset=utf-8':'text/javascript; charset=utf-8','x-content-type-options':'nosniff','cache-control':'no-cache'}).end(body);}
    catch{res.writeHead(404).end('Install dependencies first');}return;
  }
  const safe=resolve(root,'.'+pathname);if(safe!==root && !safe.startsWith(root+sep)){res.writeHead(403).end('Forbidden');return;}
  let file=safe;if(pathname==='/' || pathname.endsWith('/'))file=resolve(safe,'index.html');
  if(!isFrontendFile(relative(root,file))){res.writeHead(404).end('Not found');return;}
  try{const stats=await stat(file);if(!stats.isFile())throw new Error('not file');const body=await readFile(file);res.writeHead(200,{'content-type':mime[extname(file)]||'application/octet-stream','x-content-type-options':'nosniff','cache-control':'no-cache'});res.end(body);}
  catch{const retired=retiredFrontendHtml(relative(root,file).split(sep).join('/'));if(retired!==null){res.writeHead(200,{'content-type':mime['.html'],'cache-control':'no-store'}).end(retired);return;}res.writeHead(404).end('Not found');}
}).listen(port,localApi?'127.0.0.1':'0.0.0.0',()=>console.log(`Growhaven: http://localhost:${port} (open in Chrome / browser)`));
