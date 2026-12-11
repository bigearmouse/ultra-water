import {sailingShip,sailDrive,windAngle} from './sailing.js';
import {updateDefaultHull,updateSailRig} from './boat-styles.js';
import {swimEffects} from './swim-effects.js';
import {multiplayer} from './multiplayer.js';
import {makeThumbstick} from './thumbstick.js';
import {explorer} from './explorer.js';
import {soundscape} from './sound.js';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {boatFittings,steeringWheel,glazeWheelhouse} from './boatFittings.js';
import {onDeck,bed,islands,makeLand,sculpture} from './world.js';
import {wave,makeOcean} from './ocean.js';
import {makeWildlife} from './wildlife.js';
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
const loader=new GLTFLoader();
const craft=loader.loadAsync(harborCraft).then(({scene:assets})=>{
  assets.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});
  return assets;
});
const groundClock=makeLand(scene,craft),ocean=makeOcean(scene),wildlife=makeWildlife(scene);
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
const pilot=explorer(scene,boat,effects.stroke),audio=soundscape(el('sound'));
// Retain the original mast, stack and fenders around the new lofted hull.
const boatModel=Promise.all([loader.loadAsync(launch),craft]).then(([{scene:model},assets])=>{
  const keep=/^(Fender|Signal|Stack)/;
  for(const piece of [...model.children])if(!keep.test(piece.name))model.remove(piece);
  model.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});
  const roof=assets.getObjectByName('CabinRoof').clone();roof.material=roof.material.clone();roof.material.transparent=true;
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
let view=0,day=0,leg=0,speed=0,heading=.03,time=0,last=performance.now(),lastHUD=-1;
const key=new Set(),aim=new T.Vector3(),eye=new T.Vector3(),lightDir=new T.Vector3();
const harbor=multiplayer(scene,pilot,boat,boatModel,([x,z])=>{
  speed=0;heading=0;boat.position.set(x,0,z);boat.rotation.set(0,0,0);
  pilot.embark();key.clear();stick.reset();yaw=0;
},effects.stroke);
function setTime(){
  const p=times[day];sun.position.set(...p.sun);sun.color.setHex(p.light);sun.intensity=p.power;ambient.intensity=p.fill;
  lightDir.copy(sun.position).normalize();el('light').querySelector('span').textContent=p.name;
}
setTime();
const canvas=el('sea'),stick=makeThumbstick(el('stick'));
let yaw=0,pitch=0,drag=null,manualDoorLook=false;
function changeView(){
  view=pilot.aboard?(view+1)%views.length:(view===1?0:1);
  if(view===1){
    pilot.eye.getWorldDirection(aim);yaw=Math.atan2(aim.x,-aim.z);
    pitch=pilot.aboard?-.38:0;
  }else if(document.pointerLockElement===canvas)document.exitPointerLock();
  updateHUD();
}
function look(dx,dy){
  if(pilot.usingDoor&&(dx||dy))manualDoorLook=true;
  yaw+=dx*.0026;
  pitch=T.MathUtils.clamp(pitch-dy*.0026,-1.35,1.35);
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
  if(harbor.racing||!pilot.interact(speed))return;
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
  if(drive.includes(e.code)||(pilot.swimming&&(e.code==='KeyF'||e.code==='Space'))){e.preventDefault();key.add(e.code);}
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
  if(Math.hypot(x,z)>118)return false;
  for(const along of [-2.4,0,2.8])for(const across of [-.9,.9]){
    const xx=x-along*Math.sin(angle)+across*Math.cos(angle);
    const zz=z-along*Math.cos(angle)-across*Math.sin(angle);
    if(bed(xx,zz)>-.53||onDeck(xx,zz,.25))return false;
  }
  return true;
}
const plot=el('plot'),ctx=plot.getContext('2d');
function drawChart(){
  const W=plot.width,H=plot.height,scale=1.86,X=x=>W*.49+x*scale,Y=z=>H*.62+z*scale;
  ctx.fillStyle='#c1dfcf';ctx.fillRect(0,0,W,H);ctx.strokeStyle='#9dc6b8';ctx.lineWidth=.65;
  for(let i=0;i<W;i+=23){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,H);ctx.stroke();}
  for(let i=0;i<H;i+=23){ctx.beginPath();ctx.moveTo(0,i);ctx.lineTo(W,i);ctx.stroke();}
  for(const a of islands){ctx.beginPath();ctx.ellipse(X(a.x),Y(a.z),a.rx*scale,a.rz*scale,0,0,Math.PI*2);ctx.fillStyle='#e9dbab';ctx.fill();ctx.strokeStyle='#77947b';ctx.stroke();}
  ctx.setLineDash([3,3]);ctx.strokeStyle='#a66545';ctx.beginPath();route.forEach(([,x,z],i)=>i?ctx.lineTo(X(x),Y(z)):ctx.moveTo(X(x),Y(z)));ctx.stroke();ctx.setLineDash([]);
  route.forEach(([,x,z],i)=>{ctx.fillStyle=i===leg?'#cc5439':'#446b63';ctx.beginPath();ctx.arc(X(x),Y(z),3,0,7);ctx.fill();});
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
  const sailing=pilot.aboard,action=pilot.action(speed),underSail=sailing&&isSailboat();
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
  if(!el('map').hidden)drawChart();
}
function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}
window.addEventListener('resize',resize);resize();
let fpsSince=performance.now(),frames=0;
let nextDraw=0;
const reefSwimmers=[];
function addReefSwimmer(p){reefSwimmers.push({x:p.x,y:p.y+.78,z:p.z});}
function frame(now){
  if(saving){
    if(now+.5<nextDraw){requestAnimationFrame(frame);return;}
    nextDraw=Math.max(now,nextDraw)+1000/30;
  }else nextDraw=now;
  frames++;
  if(now-fpsSince>=750){el('fps').textContent=Math.round(frames*1000/(now-fpsSince))+' FPS';fpsSince=now;frames=0;}
  const dt=Math.min(.08,(now-last)/1000);last=now;time+=dt;groundClock.value=time;
  const forward=T.MathUtils.clamp(stick.forward+has('KeyW','ArrowUp')-has('KeyS','ArrowDown'),-1,1);
  const left=T.MathUtils.clamp(stick.left+has('KeyA','ArrowLeft')-has('KeyD','ArrowRight'),-1,1);
  const walkingView=view===1&&!pilot.aboard&&!pilot.transferLabel;
  const c=walkingView?Math.cos(yaw):1,s=walkingView?Math.sin(yaw):0;
  const vertical=Number(key.has('KeyF'))-Number(key.has('Space'));
  const atSurface=pilot.diveDepth===0;
  pilot.update(forward*c+left*s,left*c-forward*s,dt,time,vertical);
  if(atSurface&&pilot.diveDepth>0&&vertical>0&&view===0)changeView();
  if(walkingView&&!pilot.transferLabel)pilot.player.rotation.y=Math.PI-yaw;
  const canDrive=pilot.aboard&&!harbor.waiting;
  const thrust=canDrive?forward:0,turn=canDrive?left:0;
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
  boat.rotation.z=.035*Math.sin(time*1.6)+turn*speed*.009;
  buoys.forEach(m=>{m.position.y=wave(m.position.x,m.position.z,time);m.rotation.z=.08*Math.sin(time+m.position.x);});
  const goal=route[leg];if(pilot.aboard&&goal&&Math.hypot(p.x-goal[1],p.z-goal[2])<4.3)leg++;
  reefSwimmers.length=0;
  if(pilot.swimming)addReefSwimmer(pilot.player.position);
  harbor.forEachSwimmer(addReefSwimmer);
  wildlife(time,dt,reefSwimmers);
  const sideX=Math.cos(heading),sideZ=-Math.sin(heading);
  const first=view===1;
  pilot.eyeView(first);
  const fov=first?88:49;
  if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix();}
  const back=view===0?18:view===2?3:4, offset=view===0?6:view===2?0:2.4;
  eye.set(p.x-dx*back+sideX*offset,p.y+[11,0,25,-1.35][view],p.z-dz*back+sideZ*offset);
  eye.y=Math.max(eye.y,bed(eye.x,eye.z)+.42);
  aim.set(p.x+dx*4,p.y+(view===3?-1.22:.1),p.z+dz*4);
  if(!pilot.aboard){
    const target=pilot.player.position;
    if(pilot.indoors){eye.set(target.x+1.1,target.y+6.4,target.z+2.3);aim.copy(target);aim.y+=.45;}
    else{eye.set(target.x,target.y+4.4,target.z+6.2);eye.y=Math.max(eye.y,bed(eye.x,eye.z)+1.7);aim.copy(target);aim.y+=.88;}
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
    const angle=pilot.aboard?yaw+heading:yaw;
    aim.set(Math.sin(angle)*Math.cos(pitch),Math.sin(pitch),-Math.cos(angle)*Math.cos(pitch));
    camera.up.set(0,1,0);
    if(pilot.aboard){aim.applyQuaternion(boat.quaternion);camera.up.applyQuaternion(boat.quaternion);}
    aim.add(eye);
  }else camera.up.set(0,1,0);
  if(first||time<.12)camera.position.copy(eye);else camera.position.lerp(eye,1-Math.exp(-dt*7));
  camera.lookAt(aim);
  const under=camera.position.y<wave(camera.position.x,camera.position.z,time)-.05;
  sky.setHex(under?0x64c3bc:times[day].sky);scene.fog.color.copy(sky);scene.fog.density=under?.034:.005;
  ocean(time,p,speed,heading,lightDir,times[day].water,under);
  if(time-lastHUD>.12){lastHUD=time;updateHUD();}
  harbor.update(dt,time);
  effects.update(dt,time,renderer.getPixelRatio());
  if(isSailboat())updateSailRig(boat);
  audio(pilot,speed,time,isSailboat());
  renderer.render(scene,camera);requestAnimationFrame(frame);
}
if(touchDevice)changeView();
requestAnimationFrame(frame);







