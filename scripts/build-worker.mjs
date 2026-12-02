// Package the existing buildless atlas and its same-origin Ember endpoint as one worker.
import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises';
import {extname,relative,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gzipSync} from 'node:zlib';
const root=fileURLToPath(new URL('../',import.meta.url)),dist=join(root,'dist');
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json','.jpg':'image/jpeg','.LICENSE':'text/plain'};
const assets=Object.create(null);
async function collect(dir){
  for(const f of await readdir(dir,{withFileTypes:true})){
    if(f.name==='server'||f.name.startsWith('.'))continue;
    const path=join(dir,f.name);
    if(f.isDirectory()){await collect(path);continue;}
    if(!f.isFile())continue;
    const name='/'+relative(dist,path);
    assets[name]=[types[extname(name)]||'application/octet-stream',gzipSync(await readFile(path),{level:9}).toString('base64')];
  }
}
await collect(dist);
const source=await readFile(join(dist,'studio/scan.mjs'),'utf8');
const api=(await readFile(join(root,'worker/scan.mjs'),'utf8')).replace(/^import [^\n]*\n/,'');
const entry=`
const assets=${JSON.stringify(assets)};
export default {async fetch(request){
  const url=new URL(request.url);
  if(url.pathname==='/api/scan')return scanBatch(request);
  if(request.method!=='GET'&&request.method!=='HEAD')return new Response(null,{status:405});
  const path=url.pathname==='/'?(url.searchParams.has('work')?'/index.html':'/library.html'):url.pathname;
  const asset=assets[path==='/custom.html'?'/index.html':path];
  if(!asset)return new Response('Not found',{status:404});
  const headers={'Content-Type':asset[0],'Cache-Control':'private, max-age=0, must-revalidate','X-Content-Type-Options':'nosniff'};
  if(request.method==='HEAD')return new Response(null,{headers});
  const raw=Uint8Array.from(atob(asset[1]),c=>c.charCodeAt(0));
  return new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip')),{headers});
}};
`;
await mkdir(join(dist,'server'),{recursive:true});
await writeFile(join(dist,'server/index.js'),source+'\n'+api+'\n'+entry);
console.log('Packaged '+Object.keys(assets).length+' atlas assets and the scan endpoint.');
