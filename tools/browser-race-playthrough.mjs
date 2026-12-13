import {createServer} from 'node:http';
import {spawn} from 'node:child_process';
import {readFile,mkdtempDisposable} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {harborMiddleware} from '../harbor-server.js';
import {courses} from '../lantern-cay/regatta.js';

const programs=['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'];
const results=new Map(), browsers=[];
const sightings=new Set();
async function closeBrowsers(){
  for(const {process,profile} of browsers.splice(0)){
    if(process.exitCode===null&&process.signalCode===null){
      const closed=new Promise(resolve=>process.once('close',resolve));
      process.kill();
      await closed;
    }
    await profile.remove();
  }
}
let type='Water', harbor=harborMiddleware();
const driver=()=>{
 const index=Number(new URLSearchParams(location.search).get('racer'));
 const name=['Chrome','Edge'][index], original=window.fetch.bind(window);
 let latest,me,ready=false,started=false,reported='',lastKey='',lastLog=0;
 window.fetch=async(...args)=>{
   const res=await original(...args);
   if(args[0]==='/api/harbor'&&res.ok){const data=await res.clone().json();if(data.players){latest=data;me=data.players.find(p=>p.id===data.id);}}
   return res;
 };
 const $=id=>document.getElementById(id);
 const log=message=>original('/report',{method:'POST',body:JSON.stringify({name,type:window.testType,message})});
 // Observe actual body draw calls in the main camera, excluding reflections and wild animals.
 const observed=new Set(), scenes=[];
 window.__THREE_DEVTOOLS__=new EventTarget();
 window.__THREE_DEVTOOLS__.addEventListener('observe',e=>{if(e.detail.isScene)scenes.push(e.detail);});
 function watchMounts(){
   for(const scene of scenes)for(const lod of scene.children){
     if(!lod.isLOD||observed.has(lod))continue;
     observed.add(lod);
     for(const kind of ['Wolf','Deer']){
       const body=lod.getObjectByName(kind+'Body');
       if(!body)continue;
       const previous=body.onAfterRender;
       body.onAfterRender=function(renderer,...args){
         previous.call(this,renderer,...args);
         const state=latest?.players.find(p=>p.state?.species===kind)?.state;
         if(!state||renderer.getRenderTarget())return;
         if(Math.hypot(lod.position.x-state.vehicle[0],lod.position.z-state.vehicle[2])<2){
           const frame=renderer.info.render.frame;
           seen[kind]=frame;
           if(seen.Wolf===frame&&seen.Deer===frame){
             seen.both=true;
             if(latest.race&&latest.now>=latest.race.start&&me?.state?.moving)seen.racing=true;
           }
         }
       };
     }
   }
 }
 const seen={};
 let exploring=window.testType==='Land',exploreLogged=false,raceLogged=false;
 const keys=(list)=>{
   const codes=list.filter(Boolean).sort().join(',');
   if(codes===lastKey)return;
   for(const code of lastKey.split(',').filter(Boolean))window.dispatchEvent(new KeyboardEvent('keyup',{code}));
   for(const code of list.filter(Boolean))window.dispatchEvent(new KeyboardEvent('keydown',{code}));
   lastKey=codes;
 };
 let joined=false;
 setInterval(()=>{
   if(!$('join-harbor')?.onclick)return;
   if(!joined){joined=true;$('crew').click();$('nickname').value=name;$('join-harbor').click();return;}
   if(!me)return;
   if(!latest.race&&Date.now()-lastLog>8000){lastLog=Date.now();log({mode:me.state?.mode,ready:me.ready,trip:!!latest.trip,observed:observed.size,seen,status:document.getElementById('crew-status').textContent});}
   if(window.testType==='Land')watchMounts();
   if(exploring&&latest.trip&&me.state?.mode==='animal'&&seen.both&&!latest.race&&$('race-status').hidden){
     if(!exploreLogged){log({visible:'explore',animals:['Wolf','Deer']});exploreLogged=true;}
     if(!window.departAt)window.departAt=Date.now()+2000;
     if(Date.now()>=window.departAt){exploring=false;ready=started=false;seen.both=false;$('crew').click();}
   }
   if(!ready&&!$('ready-race').hidden){$('crew-activity').value=exploring?'explore':'race';$('crew-activity').dispatchEvent(new Event('change'));const sel=$('race-type');sel.value=window.testType;sel.dispatchEvent(new Event('change'));$('race-ride').value=({Land:index?'Deer':'Wolf',Water:'Boat',Air:index?'Wingsuit':'Mushroom helicopter'})[window.testType];$('ready-race').click();ready=true;window.lastReady=Date.now();return;}
   if(ready&&!latest.trip&&!me.ready&&!latest.race&&!$('ready-race').disabled&&Date.now()-(window.lastReady||0)>1800){ready=false;window.lastReady=Date.now();}
   if(!started&&!index&&latest.players.filter(p=>p.ready&&p.activity===(exploring?'explore':'race')).length===2){started=true;$('start-race').click();}
   const race=latest.race,r=race?.entries.find(e=>e.id===me.id);
   if(!r||!me.state)return;
   const hud=$('race-status').textContent;
   if(r.finish!==null||race.entries.some(e=>e.finish!==null)){
     const signature=race.entries.map(e=>e.finish).join(',')+'|'+hud.split(' · Finished: ').at(-1);
     if((hud.startsWith('Results')||hud.includes('Finished:'))&&signature!==reported){
       reported=signature;log({hud,entries:race.entries.map(e=>[e.name,e.finish]),finished:r.finish!==null});
     }
   }
   if(r.finish!==null){keys([]);return;}
   if(window.testType==='Land'&&!raceLogged&&latest.now>=race.start&&seen.racing&&me.state.moving){log({visible:'race',animals:['Wolf','Deer']});raceLogged=true;}
   if(latest.now<race.start+(index&&window.testType!=='Land'?2200:0)){keys([]);return;}
   if(index&&window.testType==='Air'&&latest.now<race.start+5600){keys(['KeyW']);return;}
   const p=me.state.mode==='helm'?me.state.boat:me.state.avatar;
   const [gx,gz]=window.testCourse[r.next];
   let dx=gx-p[0],dz=gz-p[2];
   if(window.testType==='Land'&&r.next){
     const [ax,az]=window.testCourse[r.next-1],vx=gx-ax,vz=gz-az,length=Math.hypot(vx,vz);
     const t=Math.min(1,Math.max(0,((p[0]-ax)*vx+(p[2]-az)*vz)/(length*length))+3.5/length);
     dx=ax+t*vx-p[0];dz=az+t*vz-p[2];
   }
   if(Date.now()-lastLog>10000){lastLog=Date.now();log({gate:r.next,x:p[0],z:p[2],hud});}
   if(window.testType==='Land'){
     const diff=Math.atan2(-dx,-dz)-me.state.vehicle[4],turn=Math.atan2(Math.sin(diff),Math.cos(diff));
     keys([Math.abs(turn)>.12&&(turn>0?'KeyA':'KeyD'),Math.abs(turn)<1&&'KeyW']);
   }else{
     const heading=window.testType==='Air'?me.state.avatar[3]-Math.PI:p[3];
     const diff=Math.atan2(-dx,-dz)-heading,turn=Math.atan2(Math.sin(diff),Math.cos(diff));
     keys([Math.abs(turn)>.09&&(turn>0?'KeyA':'KeyD'),(window.testType==='Water'||me.state.mode==='helicopter')&&Math.abs(turn)<.9&&'KeyW']);
   }
 },100);
};
const server=createServer(async(req,res)=>{
 if(req.url==='/api/harbor')return harbor(req,res);
 if(req.url==='/report'){let s='';for await(const c of req)s+=c;const e=JSON.parse(s);console.log(e.name,e.type,JSON.stringify(e.message));if(e.message.visible)sightings.add(e.name+':'+e.message.visible);if(e.message.entries?.every(([,t])=>t!==null)&&e.message.hud.startsWith('Results')){
   const times=e.message.entries.map(([,ms])=>(ms/1000).toFixed(1));
   const precision=times[0]===times[1]?3:1;
   const expected='Results · '+e.message.entries.sort((a,b)=>a[1]-b[1]).map(([n,t],i)=>(i+1)+'. '+n+' '+(t/1000).toFixed(precision)+'s').join(' · ');
   if(expected===e.message.hud)results.set(e.name,e.message.hud);
 }res.end();return;}
 const file=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
 if(file.includes('..')||!/^([\w.-]+\/)*[\w.-]+$/.test(file)){res.writeHead(404);res.end();return;}
 try{let data=await readFile(path.join('dist',file));if(file==='index.html')data=data.toString().replace('<head>', '<head><script>localStorage.setItem("cay-battery-saver","on");window.testType='+JSON.stringify(type)+';window.testCourse='+JSON.stringify(courses[type])+';('+driver.toString()+')();</script>');
 res.setHeader('Content-Type',({'js':'application/javascript','html':'text/html','wasm':'application/wasm','css':'text/css'})[file.split('.').pop()]||'application/octet-stream');res.end(data);}catch{res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
try{
 for(type of (process.argv.slice(2).length?process.argv.slice(2):['Water','Land','Air'])){
   results.clear();harbor=harborMiddleware();
   for(const [i,exe] of programs.entries()){
     const profile=await mkdtempDisposable(path.join(tmpdir(),'cay-browser-'));
     const b=spawn(exe,['--headless=new','--no-first-run','--disable-extensions','--disable-background-timer-throttling','--disable-renderer-backgrounding','--window-size=600,400','--user-data-dir='+profile.path,'http://127.0.0.1:'+server.address().port+'/?racer='+i],{stdio:'ignore',windowsHide:true});
     browsers.push({process:b,profile});console.log(type,'launched',i,b.pid);
   }
   const deadline=Date.now()+900000;
   while(results.size<2&&Date.now()<deadline)await new Promise(r=>setTimeout(r,500));
   if(results.size!==2||new Set(results.values()).size!==1)throw Error('Incomplete or mismatched '+type);
   if(type==='Land'&&sightings.size!==4)throw Error('Missing simultaneous mount draw evidence: '+[...sightings]);
   console.log('PASS',type,[...results.values()][0]);
   await closeBrowsers();
 }
}finally{await closeBrowsers();server.closeAllConnections();server.close();}
