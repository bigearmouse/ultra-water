import {world} from './world-seed.js';
import {raceTrail} from './race-trail.js';
import {raceStatus} from './race-status.js';
import {sailingShip} from './sailing.js';
import {applyBoatStyle,updateDefaultHull,updateSailRig} from './boat-styles.js';
import * as T from 'three';
import {animateMarineRide,marineRides} from './wildlife.js';
import {animateWolf} from './highland/wolf-gait.js';
import {sailor} from './explorer.js';
import {bed} from './world.js';
import {courses,rides,grid} from './regatta.js';

import {setupInvites} from './invites.js';
import {desktop} from './hosting.js';
import {crewColors as colors,choices,appearanceKeys} from './crew-profile.js';
import {sculpture} from './world.js';
const el=id=>document.getElementById(id);
function flagTexture(name,slot){
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=64;
  const ctx=canvas.getContext('2d');ctx.fillStyle=colors[slot];ctx.fillRect(0,0,256,64);
  ctx.fillStyle=colors[slot];ctx.fillRect(0,0,12,64);ctx.fillStyle='#163638';ctx.font='bold 34px sans-serif';ctx.fillText(name,10,45,236);
  if(name==='FINISH'){
    for(let row=0;row<4;row++)for(let col=0;col<4;col++){
      ctx.fillStyle=(row+col)%2?'#172327':'#fff';
      ctx.fillRect(192+col*16,row*16,16,16);
    }
  }
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  return texture;
}
function nameFlag(name,color){
  const sprite=new T.Sprite(new T.SpriteMaterial({map:flagTexture(name,color)}));sprite.scale.set(2.3,.575,1);return sprite;
}
function outfitBoat(parent,p){
  parent.userData.boatType=p.boat;
  const clearStyle=applyBoatStyle(parent,p.boat);
  const color=colors[p.color],rig=new T.Group();parent.add(rig);
  rig.add(sculpture(({rod,oval,box})=>{
    rod([-.73,.72,1.98],[-.73,2.78,1.98],.035,.021,0xb99861);
    if(p.boat===2)for(const side of [-1,1]){
      oval(color,side*1.74,.14,-.08,.28,.25,2.12);
      for(const z of [-.96,.98])rod([side*.97,.63,z],[side*1.76,.27,z],.07,.06,0xb38c59);
    }
  }));
  const material=new T.MeshBasicMaterial({map:flagTexture(p.name,p.color),side:T.DoubleSide});
  const banner=new T.Mesh(new T.PlaneGeometry(1.16,.32),material);banner.position.set(-.15,2.59,1.98);rig.add(banner);
  return ()=>{clearStyle();rig.removeFromParent();material.map.dispose();rig.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});};
}
function profileForm(){
  let saved={};try{saved=JSON.parse(localStorage.getItem('cay-crew-profile'))||{};}catch{}
  const options=el('crew-options'),labels={color:'Flag color',avatar:'Avatar',hair:'Hairstyle',outfit:'Outfit',boat:'Boat'};
  const nickname=el('nickname');nickname.value=saved.name||'';
  for(const [key,items] of Object.entries(choices)){
    const label=document.createElement('label'),select=document.createElement('select');
    label.textContent=labels[key];select.name=key;
    select.add(new Option(appearanceKeys.includes(key)?'Random on join':'Automatic',''));
    items.forEach((item,i)=>select.add(new Option(item,String(i))));select.value=saved[key]??'';
    label.append(select);options.append(label);
  }
  return ()=>{
    const result={name:nickname.value};
    for(const select of options.querySelectorAll('select'))if(select.value!=='')result[select.name]=Number(select.value);
    localStorage.setItem('cay-crew-profile',JSON.stringify(result));return result;
  };
}export function multiplayer(scene,pilot,boat,boatModel,launchAt,emitStroke,highland,activities,reef){
  const trail=raceTrail(scene);
  const readProfile=profileForm();let removeMyRig=null;
  let session=null,race=null,racer=null,players=[],gridId=null,offset=0,next=0,busy=false;
  const remote=new Map(),position=new T.Vector3();
  const gate=new T.Mesh(new T.TorusGeometry(3.7,.10,8,56),new T.MeshBasicMaterial({color:0xffbd54}));
  gate.rotation.x=Math.PI/2;gate.visible=false;scene.add(gate);
  const type=el('race-type'),ride=el('race-ride'),activity=el('crew-activity');
  let lastTrip=null;
  activity.onchange=renderLobby;
  function setChoices(){ride.replaceChildren(...rides[type.value].map(name=>new Option(name,name)));}
  type.onchange=setChoices;setChoices();
  const marker=nameFlag('START',0);
  marker.scale.set(9,2.25,1);scene.add(marker);marker.visible=false;
  const line=new T.Mesh(new T.BoxGeometry(12,.18,.55),new T.MeshBasicMaterial({color:0xffffff}));
  scene.add(line);line.visible=false;
  function info(message){el('crew-status').textContent=message;}
  function renderLobby(){
    if(desktop)el('practice').hidden=!!session;
    el('wardrobe').hidden=!!session;
    el('join-harbor').hidden=!!session;el('leave-harbor').hidden=!session;
    const me=players.find(p=>p.id===session?.id);
    const exploring=activity.value==='explore';
    const unavailable=!!race&&(!exploring||racer?.finish===null);
    el('race-picker').hidden=!session||racer?.finish===null;
    activity.disabled=type.disabled=ride.disabled=!!me?.ready;
    el('ready-race').hidden=!session||unavailable;
    const loading=!me?.ready&&!activities.raceReady(ride.value);
    el('ready-race').disabled=loading;
    el('ready-race').textContent=loading?'Loading ride…':me?.ready?'Cancel ready':exploring?'Ready to explore':'Ready to race';
    el('start-race').hidden=unavailable||!me?.ready;
    el('start-race').textContent=exploring?'Start exploring':'Start race';
    el('crew').textContent=session?'Crew · '+players.length:'Crew';
    const list=players.map(p=>p.name+(p.id===session?.id?' (you)':'')+(p.ready?' · '+p.type+' '+(p.activity==='explore'?'exploration':'race')+' ready':'')).join('|');
    if(el('crew-list').dataset.list!==list){
      el('crew-list').dataset.list=list;
      el('crew-list').replaceChildren(...players.map(p=>{
        const li=document.createElement('li');li.style.color=colors[p.profile.color];
        li.textContent=p.name+(p.id===session?.id?' (you)':'')+(p.ready?' · '+p.type+' '+(p.activity==='explore'?'exploration':'race')+' ready':'');return li;
      }));
    }
  }
  function remove(id){
    const r=remote.get(id);scene.remove(r.hull,r.avatar.root,r.flag);r.clearRig();r.ride?.removeFromParent();
    r.flag.material.map.dispose();r.flag.material.dispose();
    r.avatar.root.traverse(o=>{if(o.isMesh)o.geometry.dispose();});
    const materials=new Set();r.avatar.root.traverse(o=>{if(o.isMesh)materials.add(o.material);});materials.forEach(m=>m.dispose());
    remote.delete(id);
  }
  function reset(){
    for(const id of remote.keys())remove(id);
    highland.collisions.setPeers([],null);
    trail(null);
    session=null;race=racer=gridId=null;players=[];marker.visible=line.visible=gate.visible=false;el('race-status').hidden=true;renderLobby();
  }
  function accept(data){
    players=data.players;race=data.race;racer=race?.entries.find(e=>e.id===session.id);
    highland.collisions.setPeers(players,session.id);
    offset=data.now-Date.now();
    let departure;
    if(racer&&gridId!==race.id){gridId=race.id;departure={...racer,type:race.type};}
    if(data.trip&&data.trip.id!==lastTrip){lastTrip=data.trip.id;departure=data.trip;}
    if(data.trip)racer=null;
    if(departure){
      const [gx,gz]=courses[departure.type][0],x=gx+(departure.lane-2.5)*(departure.type==='Land'?3.8:1.5),z=gz+12;
      launchAt(departure.ride==='Boat'?[x,z]:grid(departure.lane));
      if(departure.ride!=='Boat'){
        pilot.startRaceOnFoot(x,departure.type==='Air'?55:Math.max(0,bed(x,z)),z);
        activities.startRace(departure.ride,pilot.player,departure===data.trip);
      }
      el('lobby').hidden=true;el('crew').setAttribute('aria-expanded','false');
    }
    for(const p of players){
      if(p.id===session.id||!p.state)continue;
      if(!remote.has(p.id)){
        const hull=new T.Group(),avatar=sailor(p.profile,emitStroke),flag=nameFlag(p.name,p.profile.color);
        const r={hull,avatar,flag,state:p.state,clearRig:outfitBoat(hull,p.profile)};remote.set(p.id,r);
        hull.position.fromArray(p.state.boat);avatar.root.position.fromArray(p.state.avatar);
        scene.add(hull,avatar.root,flag);boatModel.then(model=>{if(remote.get(p.id)===r){hull.add(model.clone());updateDefaultHull(hull);}});
      }
      remote.get(p.id).state=p.state;
    }
    for(const id of remote.keys())if(!players.some(p=>p.id===id))remove(id);
    info(race?'Regatta in progress':'Choose an activity, terrain and ride. Ready up together, then one crew member starts.');
    renderLobby();
  }
  function vehiclePose(obj){return [...obj.position.toArray(),obj.rotation.x,obj.rotation.y,obj.rotation.z];}
  function state(){
    pilot.player.getWorldPosition(position);
    return {boat:[...boat.position.toArray(),boat.rotation.y],avatar:[...position.toArray(),pilot.player.rotation.y],
      sails:boat.userData.boatType===sailingShip?[boat.userData.sailing?.raised??0,boat.userData.sailing?.trim??.63]:undefined,
      species:activities.mount?.kind,
      mountScale:activities.mount?.safari?activities.mount.model.scale.x:undefined,
      mountSpeed:activities.mount?.safari||activities.mount?.kind==='Wolf'?activities.mountSpeed:undefined,
      mountAir:activities.mount?.safari||activities.mount?.kind==='Wolf'?activities.mountAir:undefined,
      vehicle:activities.mode==='animal'?vehiclePose(activities.mount.model):activities.mode==='flight'?vehiclePose(highland.plane):activities.mode==='surf'?vehiclePose(highland.board):activities.mode==='glide'?vehiclePose(pilot.player):undefined,
      mode:activities.animalSequence?'walk':activities.mode||(pilot.aboard?'helm':pilot.diveDepth>.3?'dive':pilot.swimming?'swim':'walk'),
      moving:activities.animalSequence?activities.animalSequence.stage==='walk':activities.mode==='animal'?activities.rideMoving:pilot.walking};
  }
  let queued=null;
  let endpoint='/api/harbor';
  if(desktop){
    const practice=document.createElement('button');
    practice.id='practice';
    practice.textContent='Practice offline';
    practice.onclick=()=>request('join',true);
    el('join-harbor').after(practice);
    el('join-harbor').textContent='Join online';
  }
  async function request(op,practice=false){
    if(op==='ready'&&!players.find(p=>p.id===session?.id)?.ready&&!activities.raceReady(ride.value)){info('Loading your race mount. Try again in a moment.');return;}
    if(busy){if(op!=='sync'&&op!=='join')queued=op;return;}
    if(!session&&op!=='join')return;
    busy=true;
    try{
      if(op==='join'){
        endpoint=desktop&&!practice?'/api/online':'/api/harbor';
        if(desktop){
          el('practice').disabled=true;
          el('invites').hidden=practice;
        }
        el('join-harbor').disabled=true;
        info('Connecting to the shared harbor… The first visit can take a minute.');
      }
      const res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({world:world.code,op,...session,activity:activity.value,type:type.value,ride:ride.value,profile:op==='join'?readProfile():undefined,state:state(),raceId:gridId}),signal:AbortSignal.timeout(op==='join'?90000:6000)});
      if(res.status===401){reset();throw Error('Session ended. Join again.');}
      if(!res.headers.get('content-type')?.includes('application/json'))throw Error('Open the multiplayer Wi-Fi link to join.');
      const data=await res.json();if(!res.ok)throw Error(data.error||'Connection failed');
      if(op==='leave'){reset();info('You left the shared harbor.');return;}
      if(op==='join'){session={id:data.id,token:data.token};const profile=data.players.find(p=>p.id===data.id).profile;
        pilot.dress(profile);removeMyRig?.();removeMyRig=outfitBoat(boat,profile);launchAt(data.spawn);}
      accept(data);
    }catch(e){info(e.message);next=performance.now()+1000;}
    finally{
      busy=false;
      el('join-harbor').disabled=false;
      if(desktop){
        el('practice').disabled=false;
        if(!session)el('invites').hidden=false;
      }
      if(queued){const cmd=queued;queued=null;request(cmd);}
    }
  }
  el('crew').onclick=()=>{el('lobby').hidden=!el('lobby').hidden;el('crew').setAttribute('aria-expanded',String(!el('lobby').hidden));el('map').hidden=true;};
  setupInvites(el);
  for(const [id,op] of [['join-harbor','join'],['ready-race','ready'],['start-race','start'],['leave-harbor','leave']])el(id).onclick=()=>request(op);
  window.addEventListener('pagehide',()=>{if(session)navigator.sendBeacon(endpoint,JSON.stringify({world:world.code,...session,op:'leave'}));});
  function raceHUD(now){
    const active=!!racer&&race.done===null&&racer.finish===null;
    const course=courses[race?.type];
    trail(active?race.type:null,racer?.next);
    marker.visible=line.visible=gate.visible=active;
    if(active){const [x,z]=course[racer.next];const y=race.type==='Air'?55:Math.max(0,bed(x,z))+.2;
      gate.position.set(x,y,z);line.position.copy(gate.position);marker.position.set(x,y+2,z);
      const label=racer.next===0?'START':racer.next===course.length-1?'FINISH':'GATE '+racer.next;
      if(marker.userData.label!==label){marker.material.map.dispose();marker.material.map=flagTexture(label,0);marker.userData.label=label;}}
    const hud=el('race-status');hud.hidden=!race||(!racer&&lastTrip!==null);
    if(hud.hidden)return;
    let direction="";
    if(active){
      pilot.player.getWorldPosition(position);
      const dx=gate.position.x-position.x,dz=gate.position.z-position.z;
      const bearing=Math.atan2(dx,-dz)+(pilot.aboard?boat.rotation.y:pilot.player.rotation.y-Math.PI);
      const arrow=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(bearing*4/Math.PI)+16)%8];
      direction=Math.round(Math.hypot(dx,dz))+' m '+arrow;
    }
    hud.textContent=raceStatus(race,racer,now,direction);
  }
  return {get course(){return this.racing?courses[race.type]:null;},get nextGate(){return racer?.next;},get racing(){return racer&&race.done===null&&racer.finish===null;},
    get waiting(){return this.racing&&Date.now()+offset<race.start;},
    forEachSwimmer(visit){
      for(const {state,avatar} of remote.values()){
        if(state.mode==='swim'||state.mode==='dive')visit(avatar.root.position);
      }
    },
    update(dt,t){
      if(!session)return;
      if(performance.now()>=next&&!busy){next=performance.now()+150;request('sync');}
      const blend=1-Math.exp(-dt*14);
      for(const peer of remote.values()){
        const {state:s,hull,avatar,flag}=peer;
        const rideType=s.mode==='animal'?s.species:s.mode==='flight'||s.mode==='surf'||s.mode==='glide'?s.mode:'';
        if(peer.rideType!==rideType){
          peer.ride?.removeFromParent();
          peer.ride=marineRides[rideType]?reef.marineModel(rideType):!rideType||!highland.ready?null:
            s.mode==='animal'?highland.animalModel(rideType):
              (rideType==='flight'?highland.plane:rideType==='surf'?highland.board:highland.suit).children[0].clone();
          peer.rideType=peer.ride?rideType:'';
          peer.eagleFeet=peer.ride?.getObjectByName('EagleFeet');
          if(peer.ride){scene.add(peer.ride);peer.ride.position.fromArray(s.vehicle);}
        }
        if(peer.ride&&s.vehicle){
          peer.ride.position.lerp(position.fromArray(s.vehicle),blend);
          peer.ride.rotation.set(s.vehicle[3],s.vehicle[4],s.vehicle[5],'YXZ');
          if(peer.eagleFeet)peer.eagleFeet.rotation.x=T.MathUtils.damp(peer.eagleFeet.rotation.x,s.moving?-1.24:0,8,dt);
          if(peer.ride.userData.safariPose){
            peer.ride.scale.setScalar(s.mountScale??1);
            peer.ride.userData.safariPose(t,s.mountSpeed??0,true,dt,s.mountAir??0);
          }else if(s.species==='Wolf')animateWolf(peer.ride,s.mountSpeed??(s.moving?4:0),dt,s.mountAir??0);
          else if(marineRides[s.species])animateMarineRide(peer.ride,s.species,t*(s.moving?6:2.3));
          else if(s.mode==='animal')peer.ride.levels[0].object.children.filter(c=>c.name.includes('Limb')).forEach((l,i)=>{
            if(s.species==='Eagle'){
              const side=i?1:-1;
              l.rotation.order='YXZ';
              l.rotation.y=side*(s.moving?-.11:-1.46);
              l.rotation.z=side*(s.moving?.11+.41*Math.sin(t*5):-.13);
              l.scale.x=s.moving?1:.56;
            }else l.rotation.x=s.moving?.5*Math.sin(t*12+(i===1||i===2?Math.PI:0)):0;
          });
        }
        hull.position.lerp(position.fromArray(s.boat),blend);
        hull.rotation.y+=Math.atan2(Math.sin(s.boat[3]-hull.rotation.y),Math.cos(s.boat[3]-hull.rotation.y))*blend;
        if(hull.userData.boatType===sailingShip&&s.sails){
          const sail=hull.userData.sailing??={raised:0,trim:.63};
          sail.raised=T.MathUtils.lerp(sail.raised,s.sails[0],blend);
          sail.trim=T.MathUtils.lerp(sail.trim,s.sails[1],blend);
          updateSailRig(hull);
        }
        if(s.mode==='helm'){
          position.set(.24,.68,.02);hull.localToWorld(position);avatar.root.position.copy(position);avatar.root.rotation.y=hull.rotation.y+Math.PI;
        }else{avatar.root.position.lerp(position.fromArray(s.avatar),blend);const delta=s.avatar[3]-avatar.root.rotation.y;avatar.root.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*blend;}
        avatar.animate(t,dt,{helicopter:s.mode==='helicopter',stride:Number(s.moving),grip:s.mode==='animal'?.72:Number(s.mode==='helm'||s.mode==='flight'),swimming:s.mode==='swim'||s.mode==='dive',dive:Number(s.mode==='dive')});
        if(s.mode==='climb')avatar.climbPose(t*6);
        if(s.mode==='fishing')avatar.fishingPose(t,'wait');
        if(s.species==='Zebra'||s.species==='Giraffe')avatar.safariPose();
        if(marineRides[s.species])avatar.marinePose();
        if(s.mode==='glide'){
          avatar.glidePose();
          avatar.root.rotation.set(s.vehicle[3],s.vehicle[4],s.vehicle[5],'YXZ');
        }else avatar.root.rotation.set(0,avatar.root.rotation.y,0,'YXZ');
        flag.position.copy(avatar.root.position);flag.position.y+=2.1;
      }
      raceHUD(Date.now()+offset);
    }};
}






