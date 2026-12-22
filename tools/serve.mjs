// npm start : a small local server (PORT=8080 to change the port)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const P=+process.env.PORT||4177;
const T={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.wasm':'application/wasm','.webm':'video/webm','.mp4':'video/mp4','.woff2':'font/woff2'};
http.createServer((q,r)=>{let p;try{p=path.join(root,decodeURIComponent(q.url.split('?')[0]))}catch{r.writeHead(400);return r.end()}
if(p!==root&&!p.startsWith(root+path.sep)){r.writeHead(403);return r.end()}
if(fs.existsSync(p)&&fs.statSync(p).isDirectory()){if(!q.url.split('?')[0].endsWith('/')){r.writeHead(302,{Location:q.url+'/'});return r.end()}p=path.join(p,'index.html')}
if(!fs.existsSync(p)){r.writeHead(404);return r.end('not found')}
r.writeHead(200,{'Content-Type':T[path.extname(p)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(p).pipe(r)}).listen(P,'127.0.0.1',()=>console.log(`http://localhost:${P}/src/`));
