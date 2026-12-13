import {join} from 'node:path';
import {app,BrowserWindow,dialog,session} from 'electron';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname} from 'node:path';
import {harborMiddleware} from './harbor-server.js';

const host='127.0.0.1:52187', origin='http://'+host;
const types={'.svg':'image/svg+xml','.js':'text/javascript','.css':'text/css','.html':'text/html','.wasm':'application/wasm','.glb':'model/gltf-binary'};
const harbor=harborMiddleware();
const server=createServer((req,res)=>{
  if(req.headers.host!==host || (req.headers.origin && req.headers.origin!==origin)){
    res.writeHead(403).end();return;
  }
  harbor(req,res,async()=>{
    const path=req.url.split('?')[0];
    const file=path==='/'?'index.html':path.slice(1);
    if(!/^(index\.html|assets\/[\w.-]+\.(js|css|wasm|glb|svg))$/.test(file)||req.method!=='GET'){
      res.writeHead(404).end();return;
    }
    try{
      const body=await readFile(new URL('./dist/'+file,import.meta.url));
      res.writeHead(200,{'Content-Type':types[extname(file)],'Content-Security-Policy':"default-src 'self' blob:; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; frame-ancestors 'none'"}).end(body);
    }catch{res.writeHead(404).end();}
  });
});
app.setAppUserModelId('MaxsWonderCay.Game');
let win;
if(!app.requestSingleInstanceLock())app.quit();
else{
  app.on('second-instance',()=>{win?.restore();win?.focus();});
  app.on('window-all-closed',()=>app.quit());
  app.on('will-quit',()=>server.close());
  app.whenReady().then(()=>{
  session.defaultSession.setPermissionRequestHandler((_wc,permission,done)=>done(['fullscreen','pointerLock'].includes(permission)));
  server.on('error',err=>{dialog.showErrorBox('Max’s Wonder Cay','Could not start the local harbor. '+err.message);app.quit();});
  server.listen(52187,'127.0.0.1',()=>{
    win=new BrowserWindow({icon:join(app.getAppPath(),'cay.ico'),width:1366,height:800,minWidth:900,minHeight:600,backgroundColor:'#11393b',webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,devTools:process.argv.includes('--remote-debugging-port=0')}});
    win.removeMenu();
    win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
    win.webContents.on('will-navigate',event=>event.preventDefault());
    win.loadURL(origin+'/?desktop');
  });
  });
}
