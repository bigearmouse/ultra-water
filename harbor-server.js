import {crewProfile} from './lantern-cay/crew-profile.js';
import {randomUUID} from 'node:crypto';
import {normalize} from './lantern-cay/world-seed.js';
import {coursesFor,rides,raceMode,grid} from './lantern-cay/regatta.js';

export function harborMiddleware(){
  const rooms=new Map();
  function update(room,now){
    const {players,race}=room;
    for(const [id,p] of players)if(now-p.seen>20000)players.delete(id);
    if(!race)return;
    for(const r of race.entries)if(!players.has(r.id)&&r.finish===null)r.withdrawn=true;
    if(race.done===null&&(race.entries.every(r=>r.finish!==null||r.withdrawn)||now>race.start+1800000))race.done=now;
    if(race.done!==null&&now-race.done>10000)room.race=null;
  }
  return async(req,res,next)=>{
    if(req.url?.split('?')[0]!=='/api/harbor')return next();
    res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','application/json');
    const reply=(status,data)=>{res.statusCode=status;res.end(JSON.stringify(data));};
    if(req.method!=='POST')return reply(405,{error:'Use POST'});

    try{
      const origin=req.headers.origin;
      if(origin && origin!==process.env.HARBOR_PUBLIC_ORIGIN && new URL(origin).host!==req.headers.host)
        return reply(403,{error:'Different harbor'});
      let body='';for await(const part of req){body+=part;if(body.length>4096)return reply(413,{error:'Message too large'});}
      const m=JSON.parse(body),now=Date.now();
      const code=normalize(m.world??'CLASSIC');
      if(!code)return reply(400,{error:'Invalid world seed'});
      if(m.op==='join'){
        for(const [id,other] of rooms){
          update(other,now);
          if(!other.players.size)rooms.delete(id);
        }
        if(!rooms.has(code)){
          if(rooms.size>=64)return reply(503,{error:'Harbors busy. Try again shortly.'});
          rooms.set(code,{players:new Map(),courses:coursesFor(code),race:null});
        }
      }
      const room=rooms.get(code);
      if(!room)return reply(401,{error:'Join this world first'});
      update(room,now);
      const {players,courses}=room;
      let {race}=room;
      let p=players.get(m.id);
      if(m.op==='join'){
        if(players.size>=6)return reply(409,{error:'Harbor full (6 sailors)'});
        const slot=Array.from({length:6},(_,i)=>i).find(i=>![...players.values()].some(v=>v.slot===i));
        const profile=crewProfile(m.profile,slot,[...players.values()]);
        p={profile,id:randomUUID(),token:randomUUID(),slot,name:profile.name,seen:now,ready:false,state:null};players.set(p.id,p);
      }else{
        if(!p||p.token!==m.token)return reply(401,{error:'Session ended. Join the harbor again.'});
        p.seen=now;
        if(m.op==='leave'){players.delete(p.id);update(room,now);return reply(200,{});}
        if(m.state){
          const {boat,avatar,mode,moving,sails,vehicle,species,mountSpeed,mountAir,mountScale}=m.state;
          if(![boat,avatar].every(v=>Array.isArray(v)&&v.length===4&&v.every(n=>Number.isFinite(n)&&Math.abs(n)<10000))||!['helm','walk','swim','dive','flight','surf','glide','climb','animal','fishing','helicopter'].includes(mode))return reply(400,{error:'Invalid sailor position'});
          const rig=Array.isArray(sails)&&sails.length===2&&sails.every(Number.isFinite)?[Math.min(1,Math.max(0,sails[0])),Math.min(1.4,Math.max(0,sails[1]))]:undefined;
          const riding=mode==='flight'||mode==='surf'||mode==='glide'||mode==='animal';
          if(mode==='animal'&&!['Deer','Bear','Wolf','Eagle','Turtle','Shark','Dolphin','Zebra','Giraffe'].includes(species))return reply(400,{error:'Invalid mount'});
          if(riding&&!(Array.isArray(vehicle)&&vehicle.length===6&&vehicle.every(n=>Number.isFinite(n)&&Math.abs(n)<10000)))return reply(400,{error:'Invalid vehicle position'});
          p.state={boat,avatar,mode,moving:!!moving,sails:rig,vehicle:riding?vehicle:undefined,species:mode==='animal'?species:undefined,
            mountScale:mode==='animal'&&['Zebra','Giraffe'].includes(species)&&Number.isFinite(mountScale)?Math.min(1.1,Math.max(.65,mountScale)):undefined,
            mountSpeed:mode==='animal'&&['Wolf','Zebra','Giraffe'].includes(species)&&Number.isFinite(mountSpeed)?Math.min(13,Math.max(0,mountSpeed)):undefined,
            mountAir:mode==='animal'&&['Wolf','Zebra','Giraffe'].includes(species)&&Number.isFinite(mountAir)?Math.min(1,Math.max(0,mountAir)):undefined};

        }
        const activity=m.activity==='explore'?'explore':'race';
        const racing=race?.entries.some(e=>e.id===p.id&&!e.withdrawn&&e.finish===null);
        const available=!race||activity==='explore'&&!racing;
        if(m.op==='ready'&&available&&Object.hasOwn(rides,m.type)&&rides[m.type].includes(m.ride)){
          p.ready=!p.ready;p.activity=activity;p.type=m.type;p.ride=m.ride;
        }
        const starters=[...players.values()].filter(v=>v.ready&&v.type===p.type&&v.activity===p.activity);
        if(m.op==='start'&&available&&p.ready&&p.activity===activity&&starters.length){
          if(activity==='explore'){
            const id=randomUUID();
            starters.forEach((v,lane)=>{v.trip={id,type:v.type,ride:v.ride,lane};});
          }else{
            race=room.race={type:p.type,id:randomUUID(),start:now+5000,done:null,entries:starters.map((v,lane)=>({id:v.id,name:v.name,lane,ride:v.ride,distance:Math.hypot((lane-2.5)*(p.type==='Land'?3.8:1.5),12),next:0,finish:null,withdrawn:false}))};
            for(const v of starters)v.trip=null;
          }
          for(const v of starters)v.ready=false;
        }
        const r=race?.entries.find(e=>e.id===p.id);
        if(r&&race.done===null&&now>=race.start&&r.finish===null&&!r.withdrawn&&m.raceId===race.id&&raceMode(p.state)===r.ride){
          const course=courses[race.type], [gx,gz]=course[r.next];
          const [x,y,z]=r.ride==='Boat'?p.state.boat:p.state.avatar;
          const finish=r.next===course.length-1;
          r.distance=Math.hypot(x-gx,z-gz,race.type==='Air'&&finish?y-55:0);
          if(r.distance<(finish?3:7)){r.next++;if(r.next===course.length)r.finish=now-race.start;
            else {
              const [nextX,nextZ]=course[r.next];
              r.distance=Math.hypot(x-nextX,z-nextZ,race.type==='Air'&&r.next===course.length-1?y-55:0);
            }}
        }
        update(room,now);race=room.race;
      }
      reply(200,{world:code,id:p.id,...(m.op==='join'?{token:p.token,spawn:grid(p.slot)}:{}),now,race,trip:p.trip,
        players:[...players.values()].map(({id,slot,name,profile,state,ready,type,activity})=>({id,slot,name,profile,state,ready,type,activity}))});
    }catch{if(!res.headersSent)reply(400,{error:'Invalid harbor request'});}
  };
}



