import http from 'node:http';
import {readFile,realpath} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url));
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2'};
http.createServer(async(req,res)=>{
 try {
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);return res.end();}
  const url=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  const rel=url==='/'?'index.html':url.slice(1);
  if(rel.split('/').some(s=>s.startsWith('.'))||!(rel==='index.html'||rel.startsWith('assets/'))) throw Error('not found');
  const target=await realpath(path.resolve(root,rel));
  if(!target.startsWith(root+path.sep)||!types[path.extname(target)]) throw Error('not found');
  const bytes=await readFile(target);res.writeHead(200,{'Content-Type':types[path.extname(target)],'X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:bytes);
 }catch{res.writeHead(404);res.end('Not found');}
}).listen(Number(process.env.PORT)||3000,process.env.HOST||'0.0.0.0');
