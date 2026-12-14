import {safari} from './highland/safari.js';
import {makeHighland} from './highland/scene.js';
import {islandActivities} from './highland/activities.js';
import {beachFishing,fishingSpot} from './highland/fishing.js';
import {island,airfield,keep,beach,fruitTree,castleFloor,highlandBlocked,highlandBed} from './highland/ground.js';
import {sailingShip,sailDrive,windAngle} from './sailing.js';
import {updateDefaultHull,updateSailRig} from './boat-styles.js';
import {swimEffects} from './swim-effects.js';
import {multiplayer} from './multiplayer.js';
import {makeThumbstick} from './thumbstick.js';
import {explorer} from './explorer.js';
import {gameMenu} from './menu.js';
import {precipitation} from './weather.js';
import {below,cellarStatus} from './highland/cellar.js';
import {makeCellar} from './highland/cellar-art.js';
import {world} from './world-seed.js';
import {deepReef} from './deep-reef.js';
import {soundscape} from './sound.js';
import * as T from 'three';
import {modelLoader as loader} from './model-loader.js';
import {boatFittings,steeringWheel,glazeWheelhouse,launchDetails} from './boatFittings.js';
import {onDeck,bed,islands,makeLand,sculpture} from './world.js';
import {wave,makeOcean} from './ocean.js';
import {makeWildlife,marineRides} from './wildlife.js';
import launch from './sounder.glb?url';
import harborCraft from './harbor-craft.glb?url';

const el=id=>document.getElementById(id);
const renderer=new T.WebGLRenderer({canvas:el('sea'),antialias:true,powerPreference:'high-performance'});
const touchDevice=matchMedia('(pointer:coarse)').matches;
const preference=localStorage.getItem('cay-battery-saver');
let saving=preference===null?touchDevice:preference==='on';
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(49,1,.12,360);
const sky=new T.Color();scene.background=sky;scene.fog=new T.FogExp2(0xb4dadc,.006);
const ambient=new T.HemisphereLight(0xfff3cf,0x91bbba,1.85);
const sun=new T.DirectionalLight(0xffe2b3,2.65);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-64,right:64,top:64,bottom:-64,near:1,far:185});sun.shadow.bias=-.0003;sun.shadow.normalBias=.06;
scene.add(ambient,sun,sun.target);
const weather=precipitation(scene);
const craft=loader.loadAsync(harborCraft).then(({scene:assets})=>{
  assets.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});
  return assets;
});
const groundClock=makeLand(scene,craft),ocean=makeOcean(scene),wildlife=makeWildlife(scene);
const deep=deepReef(scene,wildlife),deepBlue=new T.Color(0x085281);
let tracking=false;
function applyPowerMode(){
  renderer.setPixelRatio(Math.min(devicePixelRatio,saving?1:touchDevice?1.35:1.75));
  renderer.shadowMap.enabled=!saving;
  ocean.setBatterySaver(saving);
  el('saver').textContent=saving?'Saver on':'Saver off';
  el('saver').setAttribute('aria-pressed',String(saving));
}
el('saver').onclick=()=>{
  saving=!saving;localStorage.setItem('cay-battery-saver',saving?'on':'off');applyPowerMode();
};
applyPowerMode();
const boat=new T.Group();boat.position.set(-.8,0,-6.8);scene.add(boat);
const helm=steeringWheel();boat.add(boatFittings(),helm.wheel);
const effects=swimEffects(scene);
const fishing=beachFishing(scene,effects.stroke),fishingTip=new T.Vector3(),fishGrip=new T.Vector3();
const highland=makeHighland(scene),activities=islandActivities(highland,wildlife,effects.splash,fishing);
const cellarView=makeCellar(scene);
const pilot=explorer(scene,boat,effects.stroke),audio=soundscape(el('sound'));
// Retain the original mast, stack and fenders around the new lofted hull.
let flutter,steering=0;
const boatModel=Promise.all([loader.loadAsync(launch),craft]).then(([{scene:model},assets])=>{
  const keep=/^(Fender|Signal|Stack)/;
  for(const piece of [...model.children])if(!keep.test(piece.name))model.remove(piece);
  model.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});
  const roof=assets.getObjectByName('CabinRoof').clone();roof.material=roof.material.clone();roof.material.transparent=true;
  flutter=launchDetails(roof,model);
  const base=new T.Group();base.name='CabinLaunchBody';
  base.add(roof,model,assets.getObjectByName('LoftedHull').clone(),glazeWheelhouse(assets.getObjectByName('Wheelhouse').clone()));
  boat.add(base);updateDefaultHull(boat);
  const remoteModel=new T.Group(),remoteBase=base.clone();
  remoteBase.getObjectByName('CabinRoof').removeFromParent();
  remoteModel.add(boatFittings(),remoteBase);
  return remoteModel;
});
boatModel.catch(()=>{el('destination').textContent='Boat model failed to load';});
const route=[['Coral Garden',4,-2],['Lantern Point',14,-24],['Dolphin Sound',24,-11],['Home Pier',-2,-6]];
const buoy=sculpture(({oval,rod})=>{
  oval(0xe7784a,0,.2,0,.46,.45,.46);rod([0,.45,0],[0,1.14,0],.15,.11,0xffe4a0);
  rod([0,1.13,0],[0,1.64,0],.07,.055,0x304e4f);oval(0xffdb83,0,1.68,0,.11,.11,.11);
});
const buoys=route.map(([,x,z])=>{const m=buoy.clone();m.position.set(x,0,z);scene.add(m);return m;});
const views=['Deck view','First person','Chart view','Dive view'];
const times=[{name:'Daylight',sun:[-32,62,-59],sky:0xb5dfeb,light:0xffe8c6,power:2.65,fill:1.85,water:1},
  {name:'Golden hour',sun:[-62,22,14],sky:0xfac9a4,light:0xffb472,power:2.2,fill:1.38,water:.83},
  {name:'Nightfall',sun:[12,28,-55],sky:0x334967,light:0xa1bcf3,power:1.15,fill:.84,water:.46}];
let view=0,day=world.day,leg=0,speed=0,heading=.03,time=0,last=performance.now(),lastHUD=-1;
const key=new Set(),aim=new T.Vector3(),eye=new T.Vector3(),lightDir=new T.Vector3();
if(new URLSearchParams(location.search).get('start')==='highland')pilot.player.position.set(airfield.x+2.5,airfield.y+.1,airfield.z+16.4);
if(new URLSearchParams(location.search).get('start')==='summit'){
  const x=154,z=-28;
  pilot.player.position.set(x,highlandBed(x,z),z);
  pilot.player.rotation.y=Math.PI*.5;
}
if(new URLSearchParams(location.search).get('start')==='safari')pilot.player.position.set(safari.x,highlandBed(safari.x,15),15);
if(new URLSearchParams(location.search).get('start')==='trail')pilot.player.position.set(111.2,highlandBed(111.2,-23),-23);
if(new URLSearchParams(location.search).get('start')==='fruit'){
  const x=fruitTree.x+1.83,z=fruitTree.z;
  pilot.player.position.set(x,highlandBed(x,z),z);
}
if(new URLSearchParams(location.search).get('start')==='castle')pilot.player.position.set(keep.x,keep.y,keep.z+12.8);
if(new URLSearchParams(location.search).get('start')==='beach')pilot.player.position.set(beach.x+2,highlandBed(beach.x+2,beach.z),beach.z);
if(new URLSearchParams(location.search).get('start')==='fishing')pilot.player.position.set(fishingSpot.x,highlandBed(fishingSpot.x,fishingSpot.z),fishingSpot.z);
if(new URLSearchParams(location.search).get('start')==='starfall'){
  pilot.player.position.set(world.x,-.76,world.z+7);
  tracking=true;
}
if(new URLSearchParams(location.search).get('start')==='reef')pilot.player.position.set(7,-.65,-2.7);
if(new URLSearchParams(location.search).get('start')==='dolphin')pilot.player.position.set(27,-.80,-12.5);
if(new URLSearchParams(location.search).get('start')==='shark')pilot.player.position.set(20,-1.04,-23.5);
const harbor=multiplayer(scene,pilot,boat,boatModel,([x,z])=>{
  speed=steering=0;heading=0;boat.position.set(x,0,z);boat.rotation.set(0,0,0);
  activities.reset();pilot.embark();key.clear();stick.reset();yaw=0;
},effects.stroke,highland,activities,wildlife);
function setTime(){
  const p=times[day];sun.position.set(...p.sun);sun.color.setHex(p.light);sun.intensity=p.power*(world.weather==='Showers'?.7:1);ambient.intensity=p.fill;
  lightDir.copy(sun.position).normalize();el('light').querySelector('span').textContent=p.name;
}
setTime();
const canvas=el('sea'),stick=makeThumbstick(el('stick'));
let yaw=0,pitch=0,drag=null,manualDoorLook=false;
const menu=gameMenu(()=>{key.clear();stick.reset();drag=null;});
function changeView(){
  view=pilot.aboard?(view+1)%views.length:(view===1?0:1);
  if(view===1){
    pilot.eye.getWorldDirection(aim);yaw=Math.atan2(aim.x,-aim.z);
    if((activities.mode==='flight'||activities.mode==='glide'))yaw=0;
    pitch=pilot.aboard?-.38:0;
  }else if(document.pointerLockElement===canvas)document.exitPointerLock();
  updateHUD();
}
function look(dx,dy){
  if(pilot.usingDoor&&(dx||dy))manualDoorLook=true;
  yaw+=dx*.0026*menu.sensitivity;
  pitch=T.MathUtils.clamp(pitch-dy*.0026*menu.sensitivity,-1.35,1.35);
}
canvas.addEventListener('pointerdown',e=>{
  if(view!==1||e.button!==0||drag)return;
  canvas.focus();drag={id:e.pointerId,x:e.clientX,y:e.clientY};
  canvas.setPointerCapture(e.pointerId);
  if(e.pointerType==='mouse'&&document.pointerLockElement!==canvas){
    try{canvas.requestPointerLock?.()?.catch(()=>{});}catch{}
  }
});
document.addEventListener('mousemove',e=>{
  if(view===1&&document.pointerLockElement===canvas)look(e.movementX,e.movementY);
});
canvas.addEventListener('pointermove',e=>{
  if(view!==1||drag?.id!==e.pointerId||document.pointerLockElement===canvas)return;
  look(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;
});
for(const event of ['pointerup','pointercancel','lostpointercapture']){
  canvas.addEventListener(event,e=>{if(drag?.id===e.pointerId)drag=null;});
}
window.addEventListener('blur',()=>{drag=null;});function interact(){
  if(harbor.racing)return;
  if(pilot.swimming&&deep.collect(pilot.player.position,time)){updateHUD();return;}
  if(!pilot.aboard&&!pilot.transferLabel&&!pilot.indoors&&(activities.mode||activities.label(pilot.player.position))){
    if(activities.interact(pilot.player,time)){
      key.clear();stick.reset();
      if(['flight','glide','helicopter'].includes(activities.mode))yaw=0;
      if(activities.mode==='fishing')yaw=-Math.PI/2;
      if(activities.mode==='animalMount'&&view===1){
        const from=pilot.player.position,to=activities.animalSequence.animal.model.position;
        yaw=Math.atan2(to.x-from.x,from.z-to.z);
        pitch=-.14;
      }
      if(activities.harvest&&view===1){
        const from=pilot.player.position,to=activities.harvest.target;
        yaw=Math.atan2(to.x-from.x,from.z-to.z);
        pitch=Math.atan2(to.y-from.y-1.24,Math.hypot(to.x-from.x,to.z-from.z));
      }
      updateHUD();
    }
    return;
  }
  if(!pilot.interact(speed))return;
  speed=0;if(view!==1)view=0;key.clear();stick.reset();updateHUD();
}
el('act').onclick=interact;
el('camera').onclick=changeView;
el('light').onclick=()=>{day=(day+1)%3;setTime();};
el('chart').onclick=()=>{el('map').hidden=!el('map').hidden;el('chart').setAttribute('aria-expanded',String(!el('map').hidden));};
const drive=['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
window.addEventListener('keydown',e=>{
  if(e.target.matches?.('input,select,textarea'))return;
  if(e.code==='KeyR'&&!e.repeat&&pilot.aboard&&isSailboat()){e.preventDefault();el('hoist').click();}
  if(['Space','ShiftLeft','ShiftRight','KeyQ','KeyZ','KeyX','KeyF'].includes(e.code)||drive.includes(e.code)||(pilot.swimming&&(e.code==='KeyF'||e.code==='Space'))){e.preventDefault();key.add(e.code);}
  if(e.code==='KeyE'&&!e.repeat)interact();
  if(e.code==='KeyC'&&!e.repeat)changeView();
});
window.addEventListener('keyup',e=>key.delete(e.code));window.addEventListener('blur',()=>key.clear());
for(const b of document.querySelectorAll('[data-key]')){
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);key.add(b.dataset.key);};
  b.onlostpointercapture=()=>key.delete(b.dataset.key);
}
const has=(a,b)=>Number(key.has(a)||key.has(b));
function sailable(x,z,angle){
  if(x < -146||x>248||Math.abs(z)>144)return false;
  for(const along of [-2.4,0,2.8])for(const across of [-.9,.9]){
    const xx=x-along*Math.sin(angle)+across*Math.cos(angle);
    const zz=z-along*Math.cos(angle)-across*Math.sin(angle);
    if(bed(xx,zz)>-.53||onDeck(xx,zz,.25))return false;
  }
  return true;
}
const plot=el('plot'),ctx=plot.getContext('2d');
el('hunt').onclick=()=>{
  tracking=!tracking;
  el('chart').click();updateHUD();
};
function drawChart(){
  const W=plot.width,H=plot.height,scale=harbor.course?Math.min(W/405,H/270):.92,X=x=>harbor.course?(x+155)*scale:W*.21+x*scale,Y=z=>harbor.course?H*.5+z*scale:H*.55+z*scale;
  ctx.fillStyle='#c1dfcf';ctx.fillRect(0,0,W,H);ctx.strokeStyle='#9dc6b8';ctx.lineWidth=.65;
  for(let i=0;i<W;i+=23){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,H);ctx.stroke();}
  for(let i=0;i<H;i+=23){ctx.beginPath();ctx.moveTo(0,i);ctx.lineTo(W,i);ctx.stroke();}
  for(const a of [...islands,island]){ctx.beginPath();ctx.ellipse(X(a.x),Y(a.z),a.rx*scale,a.rz*scale,0,0,Math.PI*2);ctx.fillStyle='#e9dbab';ctx.fill();ctx.strokeStyle='#77947b';ctx.stroke();}
  ctx.font='10px sans-serif';ctx.fillStyle='#234c46';
  for(const [site,name] of [[airfield,'Airstrip'],[keep,'Castle'],[beach,'Surf'],[fishingSpot,'Fishing'],[{x:154,z:-28},'Glacier']]){ctx.fillRect(X(site.x)-1,Y(site.z)-1,3,3);ctx.fillText(name,X(site.x)+3,Y(site.z)-2);}
  if(harbor.course){
    const points=harbor.course;
    ctx.beginPath();
    points.forEach(([x,z],i)=>i?ctx.lineTo(X(x),Y(z)):ctx.moveTo(X(x),Y(z)));
    ctx.strokeStyle='#176663';ctx.lineWidth=2;ctx.stroke();
    const [x,z]=points[harbor.nextGate];
    ctx.fillStyle='#ffbd38';ctx.beginPath();ctx.arc(X(x),Y(z),4,0,Math.PI*2);ctx.fill();ctx.stroke();
  }else{
  ctx.setLineDash([3,3]);ctx.strokeStyle='#a66545';ctx.beginPath();route.forEach(([,x,z],i)=>i?ctx.lineTo(X(x),Y(z)):ctx.moveTo(X(x),Y(z)));ctx.stroke();ctx.setLineDash([]);
  route.forEach(([,x,z],i)=>{ctx.fillStyle=i===leg?'#cc5439':'#446b63';ctx.beginPath();ctx.arc(X(x),Y(z),3,0,7);ctx.fill();});
  }
  if(!harbor.course){
    ctx.fillStyle='#875124';ctx.beginPath();ctx.arc(X(safari.x),Y(safari.z),3,0,7);ctx.fill();
    ctx.fillText('Safari',X(safari.x)-27,Y(safari.z)+13);
  }
  el('hunt').hidden=!!harbor.course;
  el('hunt').textContent=(tracking?'Stop tracking':'Track Starfall wreck')+' · '+deep.count+'/5';
  if(!harbor.course){
    ctx.fillStyle='#074a65';ctx.beginPath();ctx.arc(X(world.x+2),Y(world.z+3),5,0,7);ctx.fill();
    ctx.fillText('Starfall',X(world.x+2)-19,Y(world.z+3)-8);
  }
  ctx.save();ctx.translate(X(boat.position.x),Y(boat.position.z));ctx.rotate(-heading);ctx.fillStyle='#123f4a';ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(4.2,5);ctx.lineTo(0,3);ctx.lineTo(-4.2,5);ctx.closePath();ctx.fill();ctx.restore();
  if(!pilot.aboard&&!pilot.indoors){ctx.beginPath();ctx.arc(X(pilot.player.position.x),Y(pilot.player.position.z),3,0,7);ctx.fillStyle='#ba4b32';ctx.fill();}
  ctx.fillStyle='#305a54';ctx.font='bold 12px sans-serif';ctx.fillText('N ↑',8,16);
}
const rig={raised:0,trim:.63};
boat.userData.sailing=rig;
let hoisted=false;
const isSailboat=()=>boat.userData.boatType===sailingShip;
const trimInput=el('sheet');
el('hoist').onclick=()=>{if(pilot.aboard&&isSailboat()){hoisted=!hoisted;updateHUD();}};
trimInput.oninput=()=>{updateHUD();};
const directions=['↑','↖','←','↙','↓','↘','→','↗'];
function updateHUD(){
  const goal=route[leg];el('speed').textContent=Math.round(Math.abs(speed)*1.944);
  el('leg').textContent=goal?'Survey '+(leg+1)+' / '+route.length:'Survey complete';
  if(goal){
    const dx=goal[1]-boat.position.x,dz=goal[2]-boat.position.z;
    const relative=Math.atan2(dx,-dz)+heading;
    const arrow=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(relative*4/Math.PI)%8+8)%8];
    el('destination').textContent=goal[0]+' · '+Math.round(Math.hypot(dx,dz))+' m '+arrow;
  }else el('destination').textContent='Free sailing';
  document.querySelectorAll('.progress i').forEach((n,i)=>n.classList.toggle('on',i<leg));
  const sailing=pilot.aboard;
  const special=!sailing&&!pilot.indoors&&!pilot.transferLabel?activities.label(pilot.player.position):'';
  const action=special||(activities.mode?'':pilot.action(speed)), underSail=sailing&&isSailboat();
  el('sail-controls').hidden=!underSail||!el('map').hidden;
  if(underSail){
    const angle=windAngle(heading);
    const arrow=directions[(Math.round(angle*4/Math.PI)+8)%8];
    const drive=sailDrive(heading,1,Number(trimInput.value)*Math.PI/180);
    el('wind-status').textContent='Wind from '+arrow+' · '+(!hoisted?'Sails down':drive.pointing===0?'Turn away from wind':'Trim '+Math.round(drive.efficiency*100)+'%');
    el('hoist').textContent=hoisted?'Lower sails':'Raise sails';
    el('hoist').setAttribute('aria-pressed',String(hoisted));
  }
  el('act').disabled=harbor.racing||!action;
  el('act').textContent=harbor.racing?'Racing':pilot.transferLabel||(action?action+' (E)':sailing?'Slow to disembark':pilot.indoors?'Find the doormat':pilot.swimming?'Swim to shore':'Explore island');
  el('camera').textContent=!sailing&&view===0?'Follow view':views[view];
  el('helm').classList.toggle('ashore',!sailing);
  el('keys').textContent=underSail?'A/D steer · R raise or lower sails · Adjust trim above':sailing?'W/S throttle · A/D helm · E step ashore · C camera':pilot.swimming?'WASD swim · Hold F to dive · Space to rise · C camera':'WASD or arrows to walk · E to interact · C camera';
  if(view===1)el('keys').textContent+=document.pointerLockElement===canvas?' · Mouse to look · Esc frees cursor':' · Click or drag the scene to look';
  if(!sailing){el('leg').textContent=pilot.diveDepth>.32?'Diving':pilot.swimming?'Swimming':pilot.indoors?'Indoors':'On foot';el('destination').textContent=pilot.diveDepth>.32?'Reef dive · '+Math.max(0,-pilot.eye.getWorldPosition(aim).y).toFixed(1)+' m':pilot.place;}
  document.querySelector('.progress').hidden=!sailing;
  for(const b of document.querySelectorAll('[data-key="KeyF"],[data-key="Space"]'))b.hidden=!pilot.swimming;
  const eagle=activities.mount?.kind==='Eagle',wolf=activities.mount?.kind==='Wolf',dolphin=activities.mount?.kind==='Dolphin',marine=marineRides[activities.mount?.kind];
  const safariRide=!!activities.mount?.safari;
  const flight=activities.mode==='flight',climb=activities.mode==='climb',glide=activities.mode==='glide',animal=activities.mode==='animal',ride=Boolean(activities.mode);
  const fishingNow=activities.mode==='fishing';
  el('flight-pad').hidden=!flight;
  for(const b of document.querySelectorAll('[data-flight]'))b.hidden=!flight;
  const jumpButton=document.querySelector('[data-key="Space"]');
  jumpButton.hidden=ride&&!wolf&&!safariRide&&!marine||sailing||pilot.indoors;
  jumpButton.textContent=dolphin?'Rise / Jump':pilot.swimming||marine?'Rise':'Jump';
  document.querySelector('[data-key="KeyF"]:not([data-flight])').hidden=!pilot.swimming&&!marine;
  document.querySelector('[data-key="ShiftLeft"]').hidden=ride&&!wolf&&!safariRide||sailing||pilot.swimming||pilot.indoors;
  const helicopter=activities.mode==='helicopter';
  canvas.classList.toggle('mushroom-flight',helicopter);
  const lower=document.querySelector('[data-key="KeyF"]:not([data-flight])');
  lower.textContent=helicopter?'Lower':'Dive';
  lower.setAttribute('aria-label',helicopter?'Fly lower':'Dive deeper');
  jumpButton.setAttribute('aria-label',helicopter?'Fly higher':jumpButton.textContent);
  if(helicopter){
    jumpButton.hidden=lower.hidden=false;jumpButton.textContent='Rise';
    el('leg').textContent='Propeller flight';
    el('destination').textContent=harbor.racing?'Air race · '+Math.round(pilot.player.position.y)+' m':activities.status;
    el('keys').textContent='W/S fly · A/D turn · Space rise · F lower'+(harbor.racing?'':' · E land');
    if(!action&&!harbor.racing)el('act').textContent='Landing';
  }else if(fishingNow){
    el('leg').textContent='Beach fishing';
    el('destination').textContent=activities.status;
    el('keys').textContent=fishing.reeling?'C camera':fishing.biting?'E reel in · C camera':'Watch the bobber · E cancel · C camera';
    if(fishing.reeling)el('act').textContent='Reeling in';
  }else if(activities.animalSequence){
    const name=activities.animalSequence.animal.kind;
    el('leg').textContent=name+' companion';
    el('destination').textContent=activities.status;
    el('act').textContent=(activities.animalSequence.stage==='feed'?'Feeding ':'Mounting ')+name.toLowerCase();
    el('keys').textContent='C camera';
  }else if(activities.harvest){
    el('leg').textContent='Tree climbing';
    el('destination').textContent=activities.status;
    el('act').textContent='Picking fruit';
    el('keys').textContent='C camera';
  }else if(ride){
    el('leg').textContent=flight?'Highland Air':climb?'Tree climbing':glide?'Wingsuit':animal?(eagle?'Eagle flight':marine?'Reef ride':'Animal riding'):'West Beach';
    el('destination').textContent=activities.status;
    el('keys').textContent=flight?'Z/X throttle up/down · W/S pitch up/down · A/D bank · Q/F yaw · E exit when stopped':climb?'W climb · S descend · E '+action.toLowerCase():glide?'A/D steer · W flatten glide · S dive':animal?(eagle?'Hold W to take off and climb · Release W to glide forward · A/D steer · S descend':marine?'W/S pace · A/D steer · F dive · '+(dolphin?'Space rise or jump at surface':'Space rise')+' · E dismount':'W/S pace · A/D steer'+(wolf||safariRide?' · Shift sprint · Space jump':'')+' · E dismount'):'W/S shift weight · A/D carve · E step off';
    if(!action)el('act').textContent=glide?'Gliding':wolf||safariRide||activities.dolphinJumping?'Jumping':eagle?'Descend to land':'Land and stop to exit';
  }else if(!sailing&&!pilot.swimming&&!pilot.indoors){
    el('keys').textContent+=' · Shift sprint · Space jump';
    const pos=pilot.player.position;
    if(pos.x>50)el('destination').textContent=pos.y>30?'Glacier summit':Math.hypot(pos.x-keep.x,pos.z-keep.z)<16?'Highland Castle':Math.abs(pos.x-airfield.x)<12?'Coastal Airfield':'Highland Isle';
  }
  if(!ride&&!sailing&&!pilot.swimming&&!pilot.indoors){
    if(Math.hypot(pilot.player.position.x-safari.x,pilot.player.position.z-safari.z)<14){
      el('leg').textContent='Safari Meadow';
      el('destination').textContent=action?.startsWith('Catch ')?action:activities.nestFlower?'Walk up to a zebra or giraffe to offer the flower':touchDevice?'Run close · Tap Catch':'Sprint close · E to catch';
    }
    if(highland.deerApproaching())el('destination').textContent='Deer approaching';
    if(highland.wolfFollowing)el('destination').textContent='Wolf following';
    if(highland.wolfWaiting)el('destination').textContent='Wolf waiting ashore';
    if(highland.bearApproaching())el('destination').textContent='Bear approaching';
    if(highland.bearFollowing())el('destination').textContent='Bear following';
    if(activities.fishingNotice)el('destination').textContent=activities.fishingNotice;
    if(activities.flowers)el('destination').textContent+=' · '+activities.flowers+(activities.flowers===1?' flower':' flowers');
    if(activities.nestFlower)el('destination').textContent+=' · Nest flower';
    if(activities.fish)el('destination').textContent+=' · '+activities.fish+' fish';
    if(below(pilot.player.position)){
      el('destination').textContent=cellarStatus(pilot.player.position);
      el('keys').textContent='Explore the side rooms · Look for gold markings · C camera';
    }
  }
  if(activities.fruit&&(climb||!ride&&!sailing&&!pilot.swimming&&!pilot.indoors)){
    el('destination').textContent+=' · '+activities.fruit+' fruit';
  }
  const here=sailing?boat.position:pilot.player.position;
  if(!harbor.racing&&!ride&&!pilot.transferLabel&&!pilot.indoors&&(tracking||deep.dist(here)<14)){
    const dive=pilot.swimming&&deep.dist(here)<17;
    const target=dive?deep.nearest(here)?.pos:deep.buoy.position;
    const dx=(target?.x??0)-here.x,dz=(target?.z??0)-here.z;
    const angle=Math.atan2(dx,-dz)+(sailing?heading:view===1?-yaw:0);
    const arrow=directions[(8-Math.round(angle*4/Math.PI))%8];
    const range=Math.round(Math.hypot(dx,dz));
    const depth=Math.max(0,Math.round(-here.y));
    el('leg').textContent='Starfall · '+deep.count+'/5'+(dive?' · '+depth+' m deep':'');
    const chest=dive&&deep.nearby(here);
    const back=boat.position.clone().sub(here);
    const bearing=Math.atan2(back.x,-back.z)-(view===1?yaw:0);
    const returnHint=depth>2?'All found · Rise to surface':'Boat · '+Math.round(Math.hypot(back.x,back.z))+' m '+directions[(8-Math.round(bearing*4/Math.PI))%8];
    const hint=!target?returnHint:chest?'Treasure chest':dive?
      (range>2?'Gold · '+range+' m '+arrow+' · ':'')+(here.y>target.y+1?'Dive '+Math.ceil(here.y-target.y)+' m':'Search below'):
      range>5?'Dive buoy · '+range+' m '+arrow:sailing?'Stop & go swimming':'Swim to the buoy';
    el('destination').textContent=deep.message(time)||hint;
    if(chest){el('act').disabled=false;el('act').textContent='Open chest (E)';}
    else if(dive&&el('act').disabled)el('act').textContent=depth>2?'Exploring reef':'Hold Dive';
    document.querySelector('.progress').hidden=true;
  }
  if(!el('map').hidden)drawChart();
}
function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}
window.addEventListener('resize',resize);resize();
let fpsSince=performance.now(),frames=0;
let nextDraw=0,reefElapsed=0;
const reefSwimmers=[];
function addReefSwimmer(p){reefSwimmers.push({x:p.x,y:p.y+.78,z:p.z});}
function frame(now){
  if(menu.paused){last=fpsSince=now;frames=0;requestAnimationFrame(frame);return;}
  if(saving){
    if(now+.5<nextDraw){requestAnimationFrame(frame);return;}
    nextDraw=Math.max(now,nextDraw)+1000/30;
  }else nextDraw=now;
  frames++;
  const inland=(pilot.aboard?boat:pilot.player).position.x>49;
  ocean.setInland(inland);
  renderer.shadowMap.enabled=!saving&&!inland;
  if(now-fpsSince>=900){
    const fps=frames*1000/(now-fpsSince);
    el('fps').textContent=Math.round(fps)+' FPS';
    fpsSince=now;frames=0;
  }
  const dt=Math.min(.08,(now-last)/1000);last=now;time+=dt;groundClock.value=time;
  const forward=T.MathUtils.clamp(stick.forward+has('KeyW','ArrowUp')-has('KeyS','ArrowDown'),-1,1);
  const left=T.MathUtils.clamp(stick.left+has('KeyA','ArrowLeft')-has('KeyD','ArrowRight'),-1,1);
  const walkingView=view===1&&!pilot.aboard&&!pilot.transferLabel;
  const c=walkingView?Math.cos(yaw):1,s=walkingView?Math.sin(yaw):0;
  const vertical=Number(key.has('KeyF'))-Number(key.has('Space'));
  const atSurface=pilot.diveDepth===0;
  const sprint=Boolean(has('ShiftLeft','ShiftRight'));
  activities.sprinting(sprint&&!activities.mode&&!pilot.aboard&&!pilot.swimming&&!pilot.indoors&&Math.hypot(forward,left)>.25,dt);
  const playerOnWater=pilot.aboard||pilot.swimming||activities.mode==='surf'||Boolean(marineRides[activities.mount?.kind]);
  highland.update(pilot.aboard?boat.position:pilot.player.position,dt,playerOnWater,activities.nestFlower&&!playerOnWater&&!activities.mode);
  const onFoot=!pilot.aboard&&!pilot.indoors&&!pilot.swimming&&!pilot.transferLabel;
  activities.updateFishing(pilot.player,dt,!activities.mode&&onFoot);
  const beforeFeeding=activities.mode;
  activities.updateBearFeeding(pilot.player,onFoot);
  if(view===1&&beforeFeeding!==activities.mode&&activities.mode==='bearFeed'){
    const from=pilot.player.position,to=activities.animalSequence.animal.model.position;
    yaw=Math.atan2(to.x-from.x,from.z-to.z);pitch=-.12;
  }
  if(activities.mode){
    activities.update(pilot.player,{racing:harbor.racing,forward,left,sprint,jump:key.has('Space'),dive:vertical,power:has('KeyZ')-has('KeyX'),yaw:has('KeyQ')-has('KeyF')},harbor.waiting?0:dt,time);
    pilot.ridePose(time,dt,activities.mode,activities.phase,activities.atPerch,activities.mount?.kind,
      activities.animalSequence??activities.harvest??fishing);
  }else pilot.update(forward*c+left*s,left*c-forward*s,harbor.waiting?0:dt,time,vertical,sprint,key.has('Space'));
  if(atSurface&&pilot.diveDepth>0&&vertical>0&&view===0){
    changeView();
    const pos=pilot.player.position;
    if(deep.dist(pos)<16){
      yaw=Math.atan2(world.x-pos.x,pos.z-world.z);
      pitch=-.43;
    }
  }
  if(walkingView&&!pilot.transferLabel&&!activities.mode)pilot.player.rotation.y=Math.PI-yaw;
  const canDrive=pilot.aboard&&!harbor.waiting;
  steering=canDrive?T.MathUtils.damp(steering,left,left?12:16,dt):0;
  const thrust=canDrive?forward:0,turn=steering;
  helm.wheel.rotation.z=T.MathUtils.damp(helm.wheel.rotation.z,turn*.86,7,dt);
  if(pilot.aboard)pilot.steer(helm);
  if(isSailboat()){
    rig.raised=T.MathUtils.damp(rig.raised,Number(hoisted),2.8,dt);
    rig.trim=T.MathUtils.damp(rig.trim,Number(trimInput.value)*Math.PI/180,5,dt);
    const drive=canDrive?sailDrive(heading,rig.raised,rig.trim).speed:0;
    speed=T.MathUtils.damp(speed,drive,drive>speed?.56:.54,dt);
  }else{
    speed=T.MathUtils.damp(speed,thrust*(thrust<0?3.4:8.3),thrust?1.2:.7,dt);
  }
  const rudder=isSailboat()?T.MathUtils.lerp(.56,.90,Math.min(1,speed/4)):1;
  const nextHeading=heading+turn*dt*rudder*(speed<-.25?-1:1)*(1.05-Math.min(.26,Math.abs(speed)*.024));
  const p=boat.position;if(sailable(p.x,p.z,nextHeading)){if(view===1&&pilot.aboard)yaw-=nextHeading-heading;heading=nextHeading;}
  const dx=-Math.sin(heading),dz=-Math.cos(heading);
  const x=p.x+dx*speed*dt,z=p.z+dz*speed*dt;
  if(sailable(x,z,heading)){p.x=x;p.z=z;}else speed=0;
  p.y=wave(p.x,p.z,time);boat.rotation.order='YXZ';boat.rotation.y=heading;
  boat.rotation.x=(wave(p.x+dx*2,p.z+dz*2,time)-wave(p.x-dx*2,p.z-dz*2,time))*.25;
  const crossSea=(wave(p.x-dz,p.z+dx,time)-wave(p.x+dz,p.z-dx,time))*.5;
  boat.rotation.z=T.MathUtils.damp(boat.rotation.z,crossSea*.72+turn*speed*.009,6,dt);
  flutter?.(time,speed);
  buoys.forEach(m=>{m.position.y=wave(m.position.x,m.position.z,time);m.rotation.z=.08*Math.sin(time+m.position.x);});
  const goal=route[leg];if(pilot.aboard&&goal&&Math.hypot(p.x-goal[1],p.z-goal[2])<4.3)leg++;
  reefSwimmers.length=0;
  if(pilot.swimming)addReefSwimmer(pilot.player.position);
  harbor.forEachSwimmer(addReefSwimmer);
  reefElapsed+=dt;
  if(!inland||reefElapsed>=.2){wildlife(time,reefElapsed,reefSwimmers);reefElapsed=0;}
  const sideX=Math.cos(heading),sideZ=-Math.sin(heading);
  const first=view===1;
  pilot.eyeView(first);
  const underground=!pilot.aboard&&below(pilot.player.position);
  cellarView(underground,first,dt,time,pilot.player.position);
  const fov=first?88:underground?79:49;
  if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix();}
  const cruise=T.MathUtils.smoothstep(Math.abs(speed),0,9);
  const back=view===0?12+4*cruise:view===2?3:4, offset=view===0?3.6+cruise:view===2?0:2.4;
  eye.set(p.x-dx*back+sideX*offset,p.y+[6.8+2.6*cruise,0,25,-1.35][view],p.z-dz*back+sideZ*offset);
  eye.y=Math.max(eye.y,bed(eye.x,eye.z)+.42);
  const lead=view===0?2+2*cruise:4;
  aim.set(p.x+dx*lead,p.y+(view===3?-1.22:.1),p.z+dz*lead);
  let castleCameraBlocked=false;
  if(!pilot.aboard){
    const target=pilot.player.position;
    if(pilot.indoors){eye.set(target.x+1.1,target.y+6.4,target.z+2.3);aim.copy(target);aim.y+=.45;}
    else{
      const meadow=1-T.MathUtils.smoothstep(Math.hypot(target.x-safari.x,target.z-safari.z),10,19);
      eye.set(target.x,target.y+4.4-1.52*meadow,target.z+6.2+1.45*meadow);
      eye.y=Math.max(eye.y,bed(eye.x,eye.z)+1.7);aim.copy(target);aim.y+=.88+1.12*meadow;
    }
    if(!first&&Math.abs(target.x-keep.x)<15&&Math.abs(target.z-keep.z)<15){
      if(target.y<keep.y+3&&Math.abs(target.x-keep.x)<6.3&&target.z<keep.z+12){
        eye.set(target.x,target.y+2.35,target.z+4.2);
        aim.set(target.x,target.y+1.24,target.z);
      }
      for(let step=1;step<=20;step++){
        const t=step/20,x=T.MathUtils.lerp(aim.x,eye.x,t),y=T.MathUtils.lerp(aim.y,eye.y,t),z=T.MathUtils.lerp(aim.z,eye.z,t);
        const deck=castleFloor(x,z,y);
        const lintel=Math.abs(x-keep.x)<2.5&&Math.abs(z-keep.z-9)<.74&&y>keep.y+3.02&&y<keep.y+4.75;
        if(lintel||highlandBlocked(x,z,y)||deck>aim.y&&Math.abs(deck-y)<.35){
          eye.lerp(aim,1-(step-1)/20);
          castleCameraBlocked=true;
          break;
        }
      }
    }
  }
  if(first){
    pilot.eye.getWorldPosition(eye);
    if(!pilot.usingDoor)manualDoorLook=false;
    if(pilot.doorLook&&!manualDoorLook){
      pilot.doorLook.getWorldPosition(aim);aim.sub(eye);
      const facing=Math.atan2(aim.x,-aim.z),blend=1-Math.exp(-6*dt);
      yaw+=Math.atan2(Math.sin(facing-yaw),Math.cos(facing-yaw))*blend;
      pitch=T.MathUtils.lerp(pitch,Math.atan2(aim.y,Math.hypot(aim.x,aim.z))+.09,blend);
    }
    const angle=activities.mode==='helicopter'?yaw-activities.heading:pilot.aboard?yaw+heading:yaw;
    aim.set(Math.sin(angle)*Math.cos(pitch),Math.sin(pitch),-Math.cos(angle)*Math.cos(pitch));
    camera.up.set(0,1,0);
    if(pilot.aboard){aim.applyQuaternion(boat.quaternion);camera.up.applyQuaternion(boat.quaternion);}
    aim.add(eye);
  }else camera.up.set(0,1,0);
  if(activities.mode==='flight'){
    const plane=highland.plane;
    if(first){eye.set(0,1.96,-.52).applyQuaternion(plane.quaternion).add(plane.position);aim.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)).applyQuaternion(plane.quaternion).add(eye);}
    else{eye.set(0,4.4,9.6).applyAxisAngle(camera.up.set(0,1,0),activities.heading).add(plane.position);aim.copy(plane.position);aim.y+=.8;}
  }
  if((activities.mode==='animal'||activities.mode==='helicopter')&&!first){
    const a=activities.heading,p=pilot.player.position;
    const back=activities.mount?.kind==='Eagle'?7:activities.mount?.safari?5.6:3.5;
    const height=marineRides[activities.mount?.kind]?1.32:2.05;
    const shoulder=activities.mount?.safari?2.9:1.1;
    eye.set(p.x+Math.sin(a)*back+Math.cos(a)*shoulder,p.y+height,p.z+Math.cos(a)*back-Math.sin(a)*shoulder);
    eye.y=Math.max(eye.y,bed(eye.x,eye.z)+.78);
    aim.copy(p);aim.y+=activities.mount?.kind==='Giraffe'?1.15:.43;
  }
  if(activities.mode==='glide'){
    const heading=activities.heading,p=pilot.player.position;
    if(first){
      eye.set(p.x-Math.sin(heading)*1.56,p.y+.58,p.z-Math.cos(heading)*1.56);
      aim.set(eye.x-Math.sin(heading+yaw)*10,eye.y+Math.tan(pitch)*10,eye.z-Math.cos(heading+yaw)*10);
    }else{
      eye.set(p.x+Math.sin(heading)*7,p.y+2.8,p.z+Math.cos(heading)*7);
      eye.y=Math.max(eye.y,bed(eye.x,eye.z)+.8);
      aim.copy(p);aim.y+=.5;
    }
  }
  const framingFeed=activities.mode==='bearFeed'&&view===0;
  if(framingFeed){
    const player=pilot.player.position,bear=activities.animalSequence.animal.model.position;
    aim.lerpVectors(player,bear,.42);aim.y+=1.04;
    const dx=bear.x-player.x,dz=bear.z-player.z,range=Math.max(.1,Math.hypot(dx,dz));
    const sideX=-dz/range,sideZ=dx/range;
    const preferred=Math.sign((camera.position.x-aim.x)*sideX+(camera.position.z-aim.z)*sideZ)||1;
    let clear=false;
    for(const side of [preferred,-preferred]){
      eye.set(aim.x+sideX*side*3.75,aim.y+1.72,aim.z+sideZ*side*3.75);
      clear=true;
      for(let i=2;i<=10;i++){
        const t=i/10;
        if(highlandBlocked(T.MathUtils.lerp(aim.x,eye.x,t),T.MathUtils.lerp(aim.z,eye.z,t),T.MathUtils.lerp(aim.y,eye.y,t))){
          clear=false;
          break;
        }
      }
      if(clear)break;
    }
    if(!clear){eye.lerp(aim,.58);eye.y+=1;}
  }
  if(underground&&!first){
    const pos=pilot.player.position;
    eye.set(pos.x,keep.y-.7,pos.z+.78);
    aim.set(pos.x,keep.y-4.55,pos.z);
    castleCameraBlocked=true;
  }
  highland.suit.visible=activities.mode==='glide'&&!first;
  if(first||castleCameraBlocked||framingFeed||time<.12||camera.position.distanceToSquared(eye)>1600)camera.position.copy(eye);else camera.position.lerp(eye,1-Math.exp(-dt*7));
  camera.lookAt(aim);
  const under=camera.position.y<wave(camera.position.x,camera.position.z,time)-.05;
  sky.setHex(under?0x64c3bc:times[day].sky);scene.fog.color.copy(sky);scene.fog.density=under?.034:world.mist;
  deep.update(time,dt,pilot.aboard?p:pilot.player.position);
  if(under&&camera.position.y<-3){
    const depth=T.MathUtils.smoothstep(-camera.position.y,3,18);
    sky.lerp(deepBlue,depth);scene.fog.color.copy(sky);scene.fog.density+=.025*depth;
  }
  weather(time,camera.position,under||underground||pilot.indoors||first&&pilot.aboard||
    Math.abs(camera.position.x-keep.x)<6&&camera.position.z<keep.z-3&&camera.position.z>keep.z-9&&camera.position.y<keep.y+4);
  ocean(time,p,speed,heading,lightDir,times[day].water,under);
  if(time-lastHUD>.12){lastHUD=time;updateHUD();}
  harbor.update(dt,time);
  effects.update(dt,time,renderer.getPixelRatio());
  const casting=activities.mode==='fishing',sequence=activities.animalSequence;
  const offering=sequence?.offering?sequence:null;
  const fruitOffer=offering?.animal.kind==='Bear'?offering:null;
  const hand=casting||offering||activities.harvest?.plucked?pilot.fishGrip.getWorldPosition(fishGrip):null;
  fishing.draw({tip:casting?pilot.fishingTip.getWorldPosition(fishingTip):null,
    hand,offering:fruitOffer?null:offering,time});
  highland.drawFruit(hand,activities.harvest,fruitOffer);
  if(isSailboat())updateSailRig(boat);
  audio(pilot,speed,time,isSailboat());
  renderer.render(scene,camera);requestAnimationFrame(frame);
}
if(touchDevice)changeView();
requestAnimationFrame(frame);
