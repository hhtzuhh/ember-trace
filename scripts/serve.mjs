import http from 'node:http';
import {parseEnv} from 'node:util';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {scanBatch} from '../worker/scan.mjs';
const root=fileURLToPath(new URL('../dist/',import.meta.url));
let scanKey = process.env.META_API_KEY?.trim();
if (!scanKey) {
  try {
    const envFile = await readFile(new URL('../.env', import.meta.url), 'utf8');
    scanKey = parseEnv(envFile).META_API_KEY?.trim();
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.jpg':'image/jpeg'};
const port=Number(process.env.PORT||8127);
http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://'+req.headers.host);
    if(url.pathname==='/api/scan'){
      if (!['127.0.0.1', 'localhost'].includes(url.hostname)) {
        res.writeHead(403);
        return res.end('Use the loopback address for local scans.');
      }
      const request = new Request(url, {method:req.method, headers:req.headers, ...(req.method==='POST'?{body:req,duplex:'half'}:{})});
      const result = await scanBatch(request, scanKey);
      res.writeHead(result.status,Object.fromEntries(result.headers));return res.end(Buffer.from(await result.arrayBuffer()));
    }
    const page=url.pathname==='/'?(url.searchParams.has('work')?'/index.html':'/library.html'):url.pathname;
    const path=resolve(root,'.'+decodeURIComponent(page==='/custom.html'?'/index.html':page));
    if(!path.startsWith(resolve(root)+sep)||path.includes('/server/'))throw Error();
    const file=await readFile(path);res.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream'});res.end(file);
  }catch{res.writeHead(404);res.end('Not found');}
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/'));
