import {crewProfile} from './lantern-cay/crew-profile.js';
import {randomUUID} from 'node:crypto';
import {course,grid} from './lantern-cay/regatta.js';

export function harborMiddleware(){
  const players=new Map();
  let race=null;
  function update(now){
    for(const [id,p] of players)if(now-p.seen>20000)players.delete(id);
    if(!race)return;
    for(const r of race.entries)if(!players.has(r.id)&&r.finish===null)r.withdrawn=true;
    if(race.done===null&&(race.entries.every(r=>r.finish!==null||r.withdrawn)||now>race.start+180000))race.done=now;
    if(race.done!==null&&now-race.done>10000)race=null;
  }
  return async(req,res,next)=>{
    if(req.url?.split('?')[0]!=='/api/harbor')return next();
    res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','application/json');
    const reply=(status,data)=>{res.statusCode=status;res.end(JSON.stringify(data));};
    if(req.method!=='POST')return reply(405,{error:'Use POST'});

    try{
      if(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host)return reply(403,{error:'Different harbor'});
      let body='';for await(const part of req){body+=part;if(body.length>4096)return reply(413,{error:'Message too large'});}
      const m=JSON.parse(body),now=Date.now();update(now);
      let p=players.get(m.id);
      if(m.op==='join'){
        if(players.size>=6)return reply(409,{error:'Harbor full (6 sailors)'});
        const slot=Array.from({length:6},(_,i)=>i).find(i=>![...players.values()].some(v=>v.slot===i));
        const profile=crewProfile(m.profile,slot,[...players.values()]);
        p={profile,id:randomUUID(),token:randomUUID(),slot,name:profile.name,seen:now,ready:false,state:null};players.set(p.id,p);
      }else{
        if(!p||p.token!==m.token)return reply(401,{error:'Session ended. Join the harbor again.'});
        p.seen=now;
        if(m.op==='leave'){players.delete(p.id);update(now);return reply(200,{});}
        if(m.state){
          const {boat,avatar,mode,moving,sails,vehicle,species,mountSpeed,mountAir}=m.state;
          if(![boat,avatar].every(v=>Array.isArray(v)&&v.length===4&&v.every(n=>Number.isFinite(n)&&Math.abs(n)<10000))||!['helm','walk','swim','dive','flight','surf','glide','climb','animal'].includes(mode))return reply(400,{error:'Invalid sailor position'});
          const rig=Array.isArray(sails)&&sails.length===2&&sails.every(Number.isFinite)?[Math.min(1,Math.max(0,sails[0])),Math.min(1.4,Math.max(0,sails[1]))]:undefined;
          const riding=mode==='flight'||mode==='surf'||mode==='glide'||mode==='animal';
          if(mode==='animal'&&!['Deer','Bear','Wolf','Eagle','Turtle','Shark','Dolphin'].includes(species))return reply(400,{error:'Invalid mount'});
          if(riding&&!(Array.isArray(vehicle)&&vehicle.length===6&&vehicle.every(n=>Number.isFinite(n)&&Math.abs(n)<10000)))return reply(400,{error:'Invalid vehicle position'});
          p.state={boat,avatar,mode,moving:!!moving,sails:rig,vehicle:riding?vehicle:undefined,species:mode==='animal'?species:undefined,
            mountSpeed:mode==='animal'&&species==='Wolf'&&Number.isFinite(mountSpeed)?Math.min(13,Math.max(0,mountSpeed)):undefined,
            mountAir:mode==='animal'&&species==='Wolf'&&Number.isFinite(mountAir)?Math.min(1,Math.max(0,mountAir)):undefined};
          if(mode!=='helm')p.ready=false;
        }
        if(m.op==='ready'&&!race&&p.state?.mode==='helm')p.ready=!p.ready;
        const starters=[...players.values()].filter(v=>v.ready);
        if(m.op==='start'&&!race&&p.ready&&starters.length>=2){
          race={id:randomUUID(),start:now+5000,done:null,entries:starters.map((v,lane)=>({id:v.id,name:v.name,lane,next:0,finish:null,withdrawn:false}))};
          for(const v of starters)v.ready=false;
        }
        const r=race?.entries.find(e=>e.id===p.id);
        if(r&&race.done===null&&now>=race.start&&r.finish===null&&!r.withdrawn&&m.raceId===race.id&&p.state?.mode==='helm'){
          const [x,,z]=p.state.boat,[gx,gz]=course[r.next];
          if(Math.hypot(x-gx,z-gz)<4){r.next++;if(r.next===course.length)r.finish=now-race.start;}
        }
        update(now);
      }
      reply(200,{id:p.id,...(m.op==='join'?{token:p.token,spawn:grid(p.slot)}:{}),now,race,
        players:[...players.values()].map(({id,slot,name,profile,state,ready})=>({id,slot,name,profile,state,ready}))});
    }catch{if(!res.headersSent)reply(400,{error:'Invalid harbor request'});}
  };
}



