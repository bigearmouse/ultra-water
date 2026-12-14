import http from 'node:http';
import {readFileSync,readdirSync} from 'node:fs';
import {extname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {brotliCompressSync,constants} from 'node:zlib';
import {harborMiddleware} from './harbor-server.js';

const root=fileURLToPath(new URL('./dist/',import.meta.url)),files=new Map();
const types={'.svg':'image/svg+xml','.wasm':'application/wasm','.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.glb':'model/gltf-binary','.md':'text/plain; charset=utf-8'};
for(const entry of readdirSync(root,{recursive:true,withFileTypes:true})){
  if(!entry.isFile())continue;
  const path=join(entry.parentPath,entry.name);
  const key='/'+path.slice(root.length).replaceAll('\\','/');
  const body=readFileSync(path);
  const compressed=brotliCompressSync(body,{params:{[constants.BROTLI_PARAM_QUALITY]:8}});
  files.set(key,{
    body,
    brotli:compressed.length<body.length?compressed:null,
    type:types[extname(path)]||'application/octet-stream',
  });
}
files.set('/',files.get('/index.html'));
const harbor=harborMiddleware();

function acceptsBrotli(header=''){
  const encodings=new Map(header.toLowerCase().split(',').map(value=>{
    const [encoding,weight]=value.trim().split(/\s*;\s*/);
    return [encoding,weight===undefined?1:Number(weight.replace(/^q=/,''))];
  }));
  return (encodings.get('br')??encodings.get('*')??0)>0;
}

function serve(req,res){
  harbor(req,res,()=>{
    const file=files.get(req.url.split('?')[0]);
    if(!file||!['GET','HEAD'].includes(req.method)){res.writeHead(404);res.end();return;}
    const useBrotli=file.brotli&&acceptsBrotli(req.headers['accept-encoding']);
    const body=useBrotli?file.brotli:file.body;
    res.writeHead(200,{
      'Content-Type':file.type,
      'Content-Length':body.length,
      'Cache-Control':req.url.startsWith('/assets/')?'public,max-age=31536000,immutable':'no-cache',
      'X-Content-Type-Options':'nosniff',
      ...(file.brotli?{'Vary':'Accept-Encoding'}:{}),
      ...(useBrotli?{'Content-Encoding':'br'}:{}),
    });
    res.end(req.method==='HEAD'?undefined:body);
  });
}
function listen(port,host){http.createServer({requestTimeout:15000,headersTimeout:10000},serve).listen(port,host,()=>console.log('Harbor listening on',host,port));}
if(process.env.PORT){
  const port=Number(process.env.PORT);
  if(!Number.isInteger(port)||port<1||port>65535)throw new Error('PORT must be between 1 and 65535');
  listen(port,'0.0.0.0');
}else{
  listen(5199,'127.0.0.1');
  if(process.argv[2])listen(5198,process.argv[2]);
}

