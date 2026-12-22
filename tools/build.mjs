// npm run build -> dist/ : one bundled page that works from any path on any static host
import * as es from 'esbuild';import fs from 'node:fs';import path from 'node:path';
fs.rmSync('dist',{recursive:true,force:true});fs.mkdirSync('dist');
let h=fs.readFileSync('src/index.html','utf8').replace(/<script type="importmap">[\s\S]*?<\/script>/,'');
const r=await es.build({entryPoints:[path.resolve('src/main.js')],bundle:true,minify:true,format:'esm',target:'es2022',write:false,logLevel:'error',legalComments:'eof'});
fs.writeFileSync('dist/app.js',r.outputFiles[0].contents);
h=h.replace('<script type="module" src="main.js"></script>','<script type="module" src="./app.js"></script>');
fs.writeFileSync('dist/index.html',h);fs.cpSync('src/public','dist',{recursive:true});
console.log('dist/',(r.outputFiles[0].contents.length/1024|0)+'KB');
