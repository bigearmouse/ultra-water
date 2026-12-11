import http from 'node:http';
import {readFileSync,readdirSync} from 'node:fs';
import {extname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {harborMiddleware} from './harbor-server.js';

const root=fileURLToPath(new URL('./dist/',import.meta.url)),files=new Map();
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.glb':'model/gltf-binary','.md':'text/plain; charset=utf-8'};
for(const entry of readdirSync(root,{recursive:true,withFileTypes:true})){
  if(!entry.isFile())continue;
  const path=join(entry.parentPath,entry.name);
  const key='/'+path.slice(root.length).replaceAll('\\','/');
  files.set(key,{body:readFileSync(path),type:types[extname(path)]||'application/octet-stream'});
}
files.set('/',files.get('/index.html'));
const harbor=harborMiddleware();
function serve(req,res){
  harbor(req,res,()=>{
    const file=files.get(req.url.split('?')[0]);
    if(!file||!['GET','HEAD'].includes(req.method)){res.writeHead(404);res.end();return;}
    res.writeHead(200,{'Content-Type':file.type,'Cache-Control':req.url.startsWith('/assets/')?'public,max-age=31536000,immutable':'no-cache','X-Content-Type-Options':'nosniff'});
    res.end(req.method==='HEAD'?undefined:file.body);
  });
}
function listen(port,host){http.createServer({requestTimeout:15000,headersTimeout:10000},serve).listen(port,host,()=>console.log('Harbor listening on',host,port));}
listen(5199,'127.0.0.1');
if(process.argv[2])listen(5198,process.argv[2]);

