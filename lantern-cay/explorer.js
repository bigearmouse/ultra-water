import {modelLoader} from './model-loader.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import sailorAsset from './sailor.glb?url';
import {crewColors} from './crew-profile.js';
import {wave} from './ocean.js';
import * as T from 'three';
import {bed,cottages,obstacles,onDeck,sculpture} from './world.js';

const sailorModel=modelLoader.loadAsync(sailorAsset).then(asset=>asset.scene).catch(error=>{
  console.warn('Blender sailor could not load',error);
  return null;
});
const hairMeshes=['CaptainCap','ShortCurls','LongBraid','SweptFringe'];
const outfitMeshes=[null,'Jersey','DiveSuit','DeckVest'];

function sculptedBust(model,profile,tints){
  const parts=['SailorBase',hairMeshes[profile.hair??0],outfitMeshes[profile.outfit??0]];
  if(profile.avatar===2)parts.push('NavigatorGlasses');
  const geometries=[];
  model.updateMatrixWorld(true);
  for(const name of parts.filter(Boolean)){
    model.getObjectByName(name).traverse(mesh=>{
      if(!mesh.isMesh)return;
      const geometry=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();
      geometry.applyMatrix4(mesh.matrixWorld);
      const count=geometry.attributes.position.count;
      const tint=tints[mesh.material.name.replace(/\.\d+$/,'')];
      const color=tint===undefined?mesh.material.color:new T.Color(tint);
      const colors=new Float32Array(count*3);
      for(let i=0;i<count;i++)color.toArray(colors,3*i);
      geometry.setAttribute('color',new T.BufferAttribute(colors,3));
      geometries.push(geometry);
    });
  }
  const geometry=mergeGeometries(geometries);
  geometries.forEach(part=>part.dispose());
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.64}));
  mesh.castShadow=true;mesh.receiveShadow=true;
  return mesh;
}
export function sailor(profile={},emitStroke){
  const root=new T.Group(), body=new T.Group();
  root.add(body);
  const skin=[0xc68c65,0x975f45,0xedbb90][profile.avatar??0],navy=0x284856;
  const cream=[0xffe8bd,0x5991ad,0x315968,0x71966c][profile.outfit??0];
  const coral=crewColors[profile.color]??0xe86f48;
  let bust=sculpture(({oval,rod,box})=>{
    oval(navy,0,.57,0,.27,.25,.21);
    oval(cream,0,.78,0,.32,.32,.22);
    oval(coral,0,.88,-.02,.32,.18,.23);
    rod([-.05,.91,.2],[.06,.64,.22],.065,.025,coral);
    oval(skin,0,1.24,0,.35,.34,.29);
    for(const s of [-1,1]){
      oval(skin,s*.33,1.22,0,.071,.094,.074);
      oval(0x3b3031,s*.136,1.27,.254,.048,.063,.03);
      oval(0xfff4d6,s*.136-.009,1.294,.278,.014,.018,.009);
      oval(0xd98271,s*.207,1.19,.228,.061,.035,.02);
    }
    oval(skin,0,1.19,.286,.055,.045,.043);
    rod([-.056,1.127,.269],[0,1.109,.278],.012,.012,navy);
    rod([0,1.109,.278],[.056,1.127,.269],.012,.012,navy);
    oval(0x593c32,0,1.42,-.015,.355,.18,.29);
    if(profile.avatar===2)for(const side of [-1,1]){
      rod([side*.07,1.32,.27],[side*.21,1.32,.24],.018,.018,navy);
      rod([side*.21,1.32,.24],[side*.21,1.22,.24],.017,.017,navy);
    }
    if(profile.outfit===1)for(const y of [.69,.76])oval(navy,0,y,0,.309,.026,.22);
    if(profile.outfit===3)for(const side of [-1,1])oval(coral,side*.168,.8,.16,.118,.24,.075);
    if(profile.outfit===2)box(navy,0,.78,.21,.034,.38,.032);
    if(profile.hair===1){
      for(let i=0;i<13;i++){const a=i*Math.PI*2/13;oval(0x493228,.28*Math.cos(a),1.44,.23*Math.sin(a),.11,.13,.11);}
    }else if(profile.hair===2){
      for(let i=0;i<6;i++)oval(0x633c29,(i%2-.5)*.065,1.38-i*.10,-.25,.106-i*.008,.10,.09);
    }else if(profile.hair===3){
      for(let i=0;i<5;i++)oval(0xb67a45,-.22+i*.10,1.39+i*.025,.19,.105,.11,.088);
    }else{
    oval(cream,0,1.51,0,.40,.195,.32);
    rod([0,1.415,0],[0,1.47,0],.351,.36,navy,24);
    oval(navy,0,1.433,.24,.29,.041,.18);
    oval(0xe8ae54,0,1.51,.29,.046,.056,.022);
    }
    box(0xaa7e50,0,.78,-.22,.32,.33,.15);
  },true);body.add(bust);
  sailorModel.then(model=>{
    if(!model||!root.parent)return;
    const detailed=sculptedBust(model,profile,{Skin:skin,Shirt:cream,Accent:coral});
    detailed.visible=bust.visible;
    bust.removeFromParent();bust.geometry.dispose();bust.material.dispose();
    bust=detailed;body.add(bust);
  }).catch(error=>console.warn('Blender sailor could not be assembled',error));
  function limb(side,arm){
    const joint=new T.Group();joint.position.set(side*(arm?.29:.136),arm?.89:.49,0);
    joint.add(sculpture(({oval,rod})=>{
      if(arm){rod([0,0,0],[side*.04,-.16,.015],.092,.083,cream);oval(skin,side*.04,-.245,.027,.078,.128,.083);}
      else{rod([0,.01,0],[0,-.22,0],.101,.087,navy);}
    },true));
    if(!arm){
      const shin=sculpture(({rod,oval})=>{rod([0,0,0],[0,-.12,0],.087,.075,navy);oval(0x684c3f,0,-.18,.055,.112,.092,.173);oval(0xac7b55,0,-.22,.081,.114,.036,.171);},true);
      shin.position.y=-.2;joint.add(shin);joint.userData.shin=shin;
    }
    body.add(joint);return joint;
  }
  const arms=[limb(-1,true),limb(1,true)], legs=[limb(-1,false),limb(1,false)];
  const eye=new T.Object3D();eye.position.set(0,1.27,.035);body.add(eye);
  const up=new T.Vector3(0,1,0),axis=new T.Vector3(),bend=new T.Vector3(),elbow=new T.Vector3(),target=new T.Vector3();
  const driving=new T.Group();body.add(driving);driving.visible=false;
  const fabric=new T.MeshStandardMaterial({color:cream}),bare=new T.MeshStandardMaterial({color:skin});
  const forearms=arms.map((_,i)=>{
    const sleeve=new T.Mesh(new T.CylinderGeometry(.087,.102,1,12),fabric);
    const forearm=new T.Mesh(new T.CylinderGeometry(.057,.078,1,12),bare);
    const palm=sculpture(({oval})=>{
      const side=i?1:-1;
      oval(skin,0,0,0,.056,.066,.047);
      oval(skin,-side*.041,-.007,-.022,.028,.045,.027);
      for(let j=0;j<4;j++)oval(skin,side*.031,(j-1.5)*.021,.023,.031,.014,.031);
    },true);
    const openHand=sculpture(({oval,rod})=>{
      const side=i?1:-1;
      oval(skin,0,.036,0,.059,.079,.032);
      for(let j=0;j<4;j++){
        const x=(j-1.5)*.026;
        const length=[.075,.092,.087,.07][j];
        rod([x,.082,0],[x*1.15,.082+length,-.012],.016,.012,skin);
        oval(skin,x*1.15,.082+length,-.012,.012,.014,.012);
      }
      rod([-side*.042,.03,0],[-side*.086,.088,-.008],.024,.015,skin);
    },true);
    driving.add(sleeve,forearm,palm,openHand);openHand.visible=false;
    return {sleeve,forearm,palm,openHand};
  });
  function segment(mesh,from,to){
    axis.subVectors(to,from);
    mesh.scale.y=axis.length();mesh.quaternion.setFromUnitVectors(up,axis.normalize());
    mesh.position.lerpVectors(from,to,.5);
  }
  const rest=new T.Vector3(),wristRotation=new T.Quaternion(),bodyRotation=new T.Quaternion();
  function poseArm(i,swimStroke=false){
    const shoulder=arms[i].position,side=Math.sign(shoulder.x);
    driving.visible=true;arms[i].visible=false;
    axis.subVectors(target,shoulder);const reach=axis.length();axis.normalize();
    bend.set(side*.65,-1,-.22);bend.addScaledVector(axis,-bend.dot(axis)).normalize();
    elbow.lerpVectors(shoulder,target,.5).addScaledVector(bend,Math.sqrt(Math.max(.003,.345**2-(reach*.5)**2)));
    const {sleeve,forearm,palm}=forearms[i];
    sleeve.visible=forearm.visible=true;palm.visible=!swimStroke;
    forearms[i].openHand.visible=swimStroke;
    segment(sleeve,shoulder,elbow);segment(forearm,elbow,target);palm.position.copy(target);
    return palm;
  }
  // Wrist path in torso coordinates, from extension through catch, pull and recovery.
  const strokePath=new T.CatmullRomCurve3([
    [.08,1.49,.31],[.18,1.47,.35],[.46,1.28,.37],[.57,1.03,.30],
    [.42,.94,.19],[.18,.99,.23],[.10,1.17,.30],[.075,1.38,.31]
  ].map(([x,y,z])=>new T.Vector3(x,y,z)),true);
  const strokePosition=new T.Vector3();
  let strokePhase=0,walkPhase=0,effort=0,wading=0,gait=0,divePose=0;
  return {root,eye,eyeView(first){bust.visible=!first;},steer({wheel,grips}){
    for(let i=0;i<2;i++){
      target.copy(grips[i]);wheel.localToWorld(target);body.worldToLocal(target);
      poseArm(i).rotation.set(0,0,-wheel.rotation.z+(i?-.28:.28));
    }
  },reach(i,grip,amount){
    const unused=forearms[1-i];
    unused.sleeve.visible=unused.forearm.visible=unused.palm.visible=unused.openHand.visible=false;
    rest.set(Math.sign(arms[i].position.x)*.04,-.28,.027);
    arms[i].localToWorld(rest);body.worldToLocal(rest);
    grip.getWorldPosition(target);body.worldToLocal(target);target.lerp(rest,1-amount);
    const hand=poseArm(i);
    body.getWorldQuaternion(bodyRotation);grip.getWorldQuaternion(wristRotation);
    hand.quaternion.identity().slerp(bodyRotation.invert().multiply(wristRotation),amount);  },
  climbPose(phase){
    for(let i=0;i<2;i++){
      const beat=Math.sin(phase+i*Math.PI);
      arms[i].rotation.set(-1.85-.34*beat,0,i?.08:-.08);
      legs[i].rotation.x=-.24-.22*beat;
      legs[i].userData.shin.rotation.x=.32+.21*beat;
    }
  },
  jumpPose(){
    for(let i=0;i<2;i++){
      arms[i].rotation.x=-.56+i*.19;
      legs[i].rotation.x=-.42+i*.19;
      legs[i].userData.shin.rotation.x=.66-i*.25;
    }
  },
  marinePose(){
    body.position.y-=.33;
    body.rotation.x=.61;
    for(let i=0;i<2;i++){
      const side=i?1:-1;
      arms[i].rotation.set(-.52,0,side*.58);
      legs[i].rotation.set(.36,0,side*.55);
      legs[i].userData.shin.rotation.x=-.46;
    }
  },
  glidePose(){
    for(let i=0;i<2;i++){
      arms[i].rotation.set(-.12,0,i?1.36:-1.36);
      legs[i].rotation.z=i?.17:-.17;
    }
  },
  animate(t,dt,{stride=0,grip=0,swimming=false,dive=0}={}){
    const {damp,lerp,smoothstep}=T.MathUtils;
    gait=damp(gait,swimming?0:stride,stride>gait?10:13,dt);
    wading=damp(wading,Number(swimming),9,dt);
    effort=damp(effort,swimming?stride:0,5,dt);
    divePose=damp(divePose,dive,8,dt);
    walkPhase=(walkPhase+dt*lerp(.65,1.95,gait))%1;
    const advance=dt*lerp(.33,.74,effort);
    strokePhase=(strokePhase+advance)%1;
    const step=walkPhase*2*Math.PI,stroke=strokePhase*2*Math.PI;
    const walkWeight=gait*(1-grip),swimWeight=smoothstep(wading,.03,.97);
    driving.visible=false;
    body.rotation.set(
      lerp(.12*walkWeight,lerp(.09+.58*effort,1.10,divePose),swimWeight),
      0,lerp(.062*Math.sin(step)*walkWeight,.018*Math.sin(stroke)*(1-effort),swimWeight)
    );
    body.position.y=lerp(.009*Math.sin(t*2.4)+.036*(1-Math.cos(step*2))*.5*walkWeight,
      .024*Math.sin(stroke*2),swimWeight)-.13*grip;
    for(let i=0;i<2;i++){
      const side=i?1:-1,a=step+i*Math.PI,swing=Math.sin(a);
            // Extend together, sweep outward and in, then glide while the feet close.
      const cycle=smoothstep(strokePhase,.12,.98);
      const tread=stroke+i*Math.PI;
      const tuck=smoothstep(strokePhase,.32,.61)*(1-smoothstep(strokePhase,.70,.89));
      const spread=smoothstep(strokePhase,.52,.73)*(1-smoothstep(strokePhase,.76,.96));
      const knee=.54*smoothstep(swing,0,.82)*walkWeight;
      legs[i].rotation.x=lerp(.50*swing*walkWeight-.28*knee-1.42*grip,
        lerp(.29+.17*Math.sin(tread),-.08-.72*tuck,effort),swimWeight);
      legs[i].userData.shin.rotation.x=lerp(knee+1.45*grip,lerp(.39+.17*Math.cos(tread),.10+1.29*tuck,effort),swimWeight);
      legs[i].rotation.z=side*.65*spread*swimWeight*effort;
      legs[i].userData.shin.rotation.y=side*.55*spread*swimWeight*effort;
      arms[i].visible=true;
      arms[i].rotation.x=-.52*swing*walkWeight-1.14*grip;
      arms[i].rotation.z=-side*.34*grip;
      if(swimWeight<.025)continue;
      strokePath.getPointAt(cycle,target);
      target.x=side*lerp(.20+.075*Math.sin(tread),target.x,effort);
      target.y=lerp(1.40+.065*Math.cos(tread),target.y,effort);
      target.z=lerp(.29+.055*Math.sin(tread),target.z,effort);
      rest.set(side*.04,-.28,.027).applyEuler(arms[i].rotation).add(arms[i].position);
      target.lerp(rest,1-swimWeight);
      poseArm(i,true);
      const hand=forearms[i].openHand;hand.position.copy(target);
      if(swimming&&effort>.22&&strokePhase>=.39&&strokePhase-advance<.39&&emitStroke){
        hand.getWorldPosition(strokePosition);emitStroke(strokePosition,dive>.45,t,root.rotation.y);
      }
      hand.rotation.set(swimWeight*(.35+.55*Math.sin(cycle*2*Math.PI)),
        swimWeight*side*(.19+.70*Math.sin(cycle*2*Math.PI)),swimWeight*side*.25);
    }  }};
}

import {castleFloor,highlandBlocked,trailObstacleTop} from './highland/ground.js';
const roomNames=['Harbormaster’s cottage','Chartmaker’s cottage','Fisher’s cottage'];
function makeRoom(index){
  const paint=[0x598a82,0x7289a5,0xbd8468][index];
  return sculpture(({box,oval,rod})=>{
    for(let i=0;i<16;i++)box(i%2?0xbb936c:0xc8a278,-3.75+i*.5,-.085,0,.494,.17,6.5);
    box(paint,0,1.45,-3.18,8,2.9,.17);box(paint,-3.94,.65,0,.15,1.3,6.5);
    for(const x of [-3.75,0,3.75])box(0xe4caa1,x,1.45,-3.04,.12,2.9,.12);
    box(0xf8ddaa,1.78,1.83,-3.02,1.92,1.18,.12);
    box(0x8bc6cc,1.78,1.83,-2.94,1.68,.99,.06);
    box(0xffe4b2,1.78,1.83,-2.88,.07,1.02,.05);
    box(0x785e48,-2.3,.32,-1.72,1.55,.58,2.12);
    box(paint,-2.3,.66,-1.49,1.62,.21,1.64);oval(0xffe9bf,-2.3,.73,-2.44,.65,.16,.33);
    box(0x895d42,1.7,.87,-2.22,2.35,.17,.99);
    for(const x of [.71,2.69])for(const z of [-2.61,-1.83])rod([x,0,z],[x,.82,z],.069,.09,0x79593e);
    box(0xe4d6ad,1.68,.98,-2.21,.87,.04,.58);
    rod([2.49,.97,-2.3],[2.49,1.36,-2.3],.135,.105,0xddae61);
    oval(0x558673,-.1,.09,.45,1.24,.03,.78);
    box(0xb5885a,0,.025,2.8,1.38,.05,.57);
  });
}
function local(x,z,[hx,hz,s,a]){
  const dx=x-hx,dz=z-hz;
  return [(dx*Math.cos(a)-dz*Math.sin(a))/s,(dx*Math.sin(a)+dz*Math.cos(a))/s];
}
function ground(x,z){
  const y=bed(x,z);
  if(onDeck(x,z))return Math.max(.95,y);
  for(const h of cottages){
    const [u,v]=local(x,z,h);
    if(Math.abs(u)<2.34&&v>1.58&&v<2.68)return Math.max(y,bed(h[0],h[1])+.39*h[2]);
  }
  return y;
}
function passable(x,z,feet=bed(x,z)){
  if(x < -146||x>248||Math.abs(z)>144||highlandBlocked(x,z,feet)||!onDeck(x,z)&&obstacles.some(o=>Math.hypot(x-o.x,z-o.z)<o.r+.12))return false;
  return !cottages.some(h=>{const [u,v]=local(x,z,h);return Math.abs(u)<2.29&&Math.abs(v)<1.78;});
}
// Search outward from the hull so any reachable coastline can serve as a landing.
export function landing(p){
  for(let r=1.8;r<=8;r+=.4)for(let i=0;i<40;i++){
    const x=p.x+r*Math.cos(i*Math.PI/20),z=p.z+r*Math.sin(i*Math.PI/20);
    if(ground(x,z)>=.14&&passable(x,z))return new T.Vector3(x,ground(x,z),z);
  }
}
export function explorer(scene,boat,emitStroke){
  let avatar=sailor({},emitStroke),player=avatar.root;
  scene.add(player);player.position.set(-4.6,.95,-7);player.rotation.y=1;
  const houses=cottages.map(([x,z,s,a],i)=>{
    const group=new T.Group();group.position.set(x,bed(x,z),z);group.rotation.y=a;group.scale.setScalar(s);scene.add(group);
    const furniture=makeRoom(i);furniture.position.y=.32;furniture.scale.set(.51,.87,.48);group.add(furniture);
    const hinge=new T.Group();hinge.position.set(-.6,.31,1.62);group.add(hinge);
    hinge.add(sculpture(({box,oval})=>{
      box(0x397669,.6,.99,0,1.19,1.98,.088);
      box(0x538c79,.6,.52,.055,.92,.73,.035);box(0x315f60,.6,1.45,.054,.89,.68,.038);

    }));
    const spindle=new T.Group();spindle.position.set(1.075,.99,0);hinge.add(spindle);
    const grips=[1,-1].map(face=>{
      hinge.add(sculpture(({oval})=>oval(0x93682d,1.075,.99,face*.055,.073,.105,.021)));
      spindle.add(sculpture(({rod,oval})=>{
        rod([0,0,face*.06],[0,0,face*.17],.034,.037,0xa87d42);
        rod([0,0,face*.17],[-.236,0,face*.17],.038,.03,0xe9bc72);
        oval(0xf0cb88,-.235,0,face*.17,.035,.036,.035);
      }));
      const grip=new T.Object3D();grip.position.set(-.155,.016,face*.18);
      grip.rotation.y=face>0?Math.PI:0;spindle.add(grip);return grip;
    });
    return {group,hinge,spindle,grips};
  });
  let jump=0,jumpSpeed=0,jumpHeld=false;
  let passage=null,aboard=false,room=-1,walking=false,swimming=false,diveDepth=0;
  function point(i,x,z){
    const p=houses[i].group.localToWorld(new T.Vector3(x,.32,z));
    if(z>2.64||Math.abs(x)>2.4||z< -1.7)p.y=ground(p.x,p.z);
    return p;
  }
  function shell(i,opacity){
    const mesh=scene.getObjectByName('CottageShell'+i);
    if(mesh){if(eyeMode)opacity=1;mesh.visible=opacity>.015;mesh.material.opacity=opacity;mesh.castShadow=opacity>.5;}
  }  function door(){
    // Offer the nearest cottage from any approach, including its side windows.
    let nearest=-1,best=1.65;
    cottages.forEach((h,i)=>{
      const [x,z]=local(player.position.x,player.position.z,h);
      const d=Math.hypot(Math.max(0,Math.abs(x)-2.18),Math.max(0,Math.abs(z)-1.63))*h[2];
      if(d<best){nearest=i;best=d;}
    });
    return nearest;
  }
  function beginPassage(i,entering){
    const [x,z]=local(player.position.x,player.position.z,cottages[i]);
    const path=[player.position.clone()];
    if(entering){
      // Round the nearest corner when interacting from a side wall.
      const side=x<0?-1:1;
      if(z<1.72){
        if(z< -1.6)path.push(point(i,side*2.64,Math.min(z,-1.98)));
        path.push(point(i,side*2.64,Math.max(z,1.98)));
      }
      path.push(point(i,.05,2.27));
    }
    const porch=point(i,0,2.48),inside=point(i,0,.79);
    if(!entering)path.push(point(i,.49,1.02));
    const approach=path.slice(1).reduce((n,v,j)=>n+v.distanceTo(path[j]),0)/2.4;
    path.push(entering?inside:porch);
    passage={i,entering,path,approach,time:0};
  }
  function animatePassage(dt,t){
    const m=passage;m.time+=dt;
    const {i,path,approach,entering}=m;
    const elapsed=m.time-approach;
    const phase=(from,to)=>T.MathUtils.smoothstep(elapsed,from,to);
    const grasp=phase(0,.62)*(1-phase(1.3,1.68));
    const latch=phase(.62,1.04)*(1-phase(1.41,1.72));
    const open=phase(1.05,2.02),cross=phase(1.70,2.90),close=phase(2.90,3.48);
    const house=houses[i],grip=house.grips[entering?0:1];
    house.spindle.rotation.z=.69*latch;
    house.hinge.rotation.y=1.77*open*(1-close);
    m.lookTarget=elapsed<1.68?grip:null;    let a=path[path.length-2],b=path[path.length-1],u=cross;
    if(m.time<approach){
      let distance=m.time*2.4;
      for(let j=1;j<path.length-1;j++){
        a=path[j-1];b=path[j];const span=a.distanceTo(b);
        if(distance<=span){u=distance/Math.max(.001,span);break;}distance-=span;
      }
    }
    player.position.lerpVectors(a,b,u);
    player.rotation.y=Math.atan2(b.x-a.x,b.z-a.z);
    walking=m.time<approach||cross>0&&cross<1;
    avatar.animate(t,dt,{stride:Number(walking)});
    if(grasp>0)avatar.reach(entering?0:1,grip,grasp);
    const reveal=T.MathUtils.smoothstep(cross,.08,.9);
    shell(i,entering?1-reveal:reveal);
    if(elapsed>=3.48){room=entering?i:-1;passage=null;walking=false;}
  }
  const helm=new T.Vector3(.24,.68,.02);  const ramp=new T.Mesh(new T.BoxGeometry(.48,.075,1),new T.MeshStandardMaterial({color:0xb48a5c}));
  scene.add(ramp);ramp.visible=false;ramp.receiveShadow=ramp.castShadow=true;
  const start=new T.Vector3(),end=new T.Vector3(),rail=new T.Vector3(),stern=new T.Vector3(),wheel=new T.Vector3();
  let transfer=null;
  function beginTransfer(boarding){
        const shore=boarding?player.position.clone():landing(boat.position);
    const water=boarding?swimming:!shore;
    const endPoint=shore??boat.localToWorld(new T.Vector3(1.85,-.76,2.65));
    const localShore=boat.worldToLocal(endPoint.clone()), side=localShore.x<0?-1:1;
    if(!boarding)scene.attach(player);
    transfer={boarding,shore:endPoint,water,side,progress:0,crossTime:Math.max(.9,endPoint.distanceTo(boat.localToWorld(new T.Vector3(side*1.15,.76,2.38)))/2.7)};
    aboard=false;swimming=false;diveDepth=0;ramp.visible=!water;
  }
  function animateTransfer(dt,t){
    const m=transfer;
    m.progress+=dt;
    const total=m.crossTime+2.85+.8;
    const timeline=m.boarding?Math.min(total,m.progress):Math.max(0,total-m.progress);
    rail.set(m.side*1.15,.77,2.38);boat.localToWorld(rail);
    stern.set(.58,.74,2.36);boat.localToWorld(stern);
    wheel.copy(helm);boat.localToWorld(wheel);
    ramp.position.lerpVectors(m.shore,rail,.5);ramp.position.y-=.045;
    ramp.scale.z=m.shore.distanceTo(rail);ramp.lookAt(rail);
    let u,grip=0;
    if(timeline<m.crossTime){start.copy(m.shore);end.copy(rail);u=timeline/m.crossTime;}
    else if(timeline<m.crossTime+.85){start.copy(rail);end.copy(stern);u=(timeline-m.crossTime)/.85;}
    else{start.copy(stern);end.copy(wheel);u=Math.min(1,(timeline-m.crossTime-.85)/2);
      grip=T.MathUtils.smoothstep(timeline,m.crossTime+2.85,total);}
    player.position.lerpVectors(start,end,u);
    setRoof(eyeMode?1:1-T.MathUtils.smoothstep(timeline,m.crossTime+.94,m.crossTime+1.9));
    if(timeline<m.crossTime)player.position.y+=.095*Math.sin(Math.PI*u);
    const yaw=Math.atan2(end.x-start.x,end.z-start.z)+(m.boarding?0:Math.PI);
    const facing=T.MathUtils.lerp(yaw,yaw+Math.atan2(Math.sin(boat.rotation.y+Math.PI-yaw),Math.cos(boat.rotation.y+Math.PI-yaw)),grip);
    player.rotation.set(0,player.rotation.y+Math.atan2(Math.sin(facing-player.rotation.y),Math.cos(facing-player.rotation.y))*(1-Math.exp(-dt*13)),0);
    walking=timeline<m.crossTime+2.85;
    avatar.animate(t,dt,{stride:Number(walking),grip});
    if(m.progress>=total){
      if(m.boarding){boat.add(player);player.position.copy(helm);player.rotation.set(0,Math.PI,0);aboard=true;}
      swimming=m.water&&!m.boarding;ramp.visible=false;transfer=null;walking=false;
    }
  }
  function setRoof(opacity){
    const roof=boat.getObjectByName('CabinRoof');
    if(roof){roof.visible=opacity>.01;roof.material.opacity=opacity;roof.castShadow=opacity>.6;}
  }
  function nearBoat(){return diveDepth<.2&&player.position.distanceTo(boat.position)<(swimming?4.1:8.5);}
  function action(speed){
    if(transfer||passage)return '';
    if(aboard)return Math.abs(speed)>=2?'':landing(boat.position)?'Step ashore':'Go swimming';
    if(room>=0){const [x,z]=local(player.position.x,player.position.z,cottages[room]);return z>.38&&Math.abs(x)<1.06?'Leave cottage':'';}
    if(door()>=0)return 'Enter cottage';
    return nearBoat()?'Board boat':'';
  }
  let eyeMode=false;
  return {ridePose(t,dt,mode,phase,atPerch,species){
    swimming=false;diveDepth=0;walking=false;
    avatar.animate(t,dt,{grip:mode==='animal'?.72:Number(mode==='flight')});
    if(mode==='climb'&&!atPerch)avatar.climbPose(phase);
    if(mode==='glide')avatar.glidePose();
    if(['Turtle','Dolphin','Shark'].includes(species))avatar.marinePose();
  },get player(){return player;},dress(profile){
    const old=player;avatar=sailor(profile,emitStroke);player=avatar.root;
    player.position.copy(old.position);player.quaternion.copy(old.quaternion);old.parent.add(player);old.removeFromParent();
    const mats=new Set();old.traverse(o=>{if(o.isMesh){o.geometry.dispose();mats.add(o.material);}});mats.forEach(m=>m.dispose());
    avatar.eyeView(eyeMode);
  },embark(){
    if(passage){houses[passage.i].hinge.rotation.y=0;houses[passage.i].spindle.rotation.z=0;shell(passage.i,1);}
    if(room>=0)shell(room,1);
    room=-1;passage=null;transfer=null;ramp.visible=false;swimming=false;diveDepth=0;walking=false;
    boat.add(player);player.position.copy(helm);player.rotation.set(0,Math.PI,0);aboard=true;setRoof(eyeMode?1:0);
  },get doorLook(){return passage?.lookTarget;},get usingDoor(){return Boolean(passage);},get eye(){return avatar.eye;},steer(...args){avatar.steer(...args);},eyeView(first){
    avatar.eyeView(first);
    if(first!==eyeMode){eyeMode=first;if(aboard)setRoof(first?1:0);if(room>=0)shell(room,0);}
  },get transferLabel(){if(passage)return passage.entering?'Entering cottage':'Leaving cottage';return transfer?(transfer.boarding?'Boarding boat':'Going ashore'):'';},get aboard(){return aboard;},get indoors(){return room>=0;},get walking(){return walking;},
    get swimming(){return swimming;},get diveDepth(){return diveDepth;},get place(){return swimming?'Open water':room>=0?roomNames[room]:'Island exploration';},action,
    interact(speed){
      const label=action(speed);if(!label)return false;
      if(aboard){beginTransfer(false);}
      else if(room>=0){beginPassage(room,false);}
      else if(door()>=0){beginPassage(door(),true);}
      else{beginTransfer(true);}
      walking=false;return true;
    },
    update(forward,left,dt,t,vertical=0,sprint=false,jumpKey=false){
      walking=false;
      if(passage){animatePassage(dt,t);return;}
      if(transfer){animateTransfer(dt,t);return;}
      let stride=0;
      if(!aboard&&(forward||left)){
        const p=player.position,pace=swimming?2.25:sprint?6.9:3.3;
        const previousX=p.x,previousZ=p.z,step=pace*dt/Math.max(1,Math.hypot(forward,left));
        const allowed=room<0?(x,z)=>{
          if(!passable(x,z,p.y)||(diveDepth>.3&&onDeck(x,z)))return false;
          if(ground(x,z)>=.14)return true;
          const dx=x-boat.position.x,dz=z-boat.position.z,a=boat.rotation.y;
          return Math.abs(dx*Math.cos(a)-dz*Math.sin(a))>1.4||Math.abs(dx*Math.sin(a)+dz*Math.cos(a))>2.95;
        }:(x,z)=>{
          const [u,v]=local(x,z,cottages[room]);
          return Math.abs(u)<1.86&&Math.abs(v)<1.38&&!(v<-.25&&u<-.70)&&!(v<-.75&&u>.16&&u<1.6);
        };
        const grade=p.x>50&&!swimming?Math.max(0,(bed(p.x-left*.4,p.z-forward*.4)-bed(p.x,p.z))/.4):0;
        const climb=1/(1+.65*grade);
        const x=p.x-left*step*climb,z=p.z-forward*step*climb;
        if(room<0){
          const i=door();
          if(i>=0){
            const [u,v]=local(x,z,cottages[i]),[,oldV]=local(p.x,p.z,cottages[i]);
            if(Math.abs(u)<.8&&v<1.99&&oldV>=1.75&&v<oldV){beginPassage(i,true);return;}
          }
        }
        if(x!==p.x&&allowed(x,p.z)){p.x=x;walking=true;}
        if(z!==p.z&&allowed(p.x,z)){p.z=z;walking=true;}
                if(room>=0)p.y=point(room,0,0).y;
        if(walking){
          stride=Math.min(1,Math.hypot(p.x-previousX,p.z-previousZ)/Math.max(.001,pace*dt));
          const delta=Math.atan2(p.x-previousX,p.z-previousZ)-player.rotation.y;
          player.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-12*dt));
        }
      }
      if(!aboard&&room<0){
        const p=player.position,surface=wave(p.x,p.z,t),propTop=trailObstacleTop(p.x,p.z);
        const floor=Math.max(ground(p.x,p.z),castleFloor(p.x,p.z,p.y),jump===0&&p.y>=propTop-.045?propTop:-Infinity);
        swimming=!onDeck(p.x,p.z)&&surface-floor>(swimming?.57:.78);
        const floatHeight=surface-(walking?.70:.88);
        const maxDepth=Math.max(0,floatHeight-floor-.16);
        diveDepth=swimming?T.MathUtils.clamp(diveDepth+vertical*1.65*dt,0,maxDepth):0;
        const target=swimming?Math.max(floor+.08,floatHeight-diveDepth):floor;
        if(jumpKey&&!jumpHeld&&!swimming&&jump===0)jumpSpeed=5.3;
        jumpHeld=jumpKey;
        const previous=jump;
        jump=swimming?0:Math.max(0,jump+jumpSpeed*dt);
        jumpSpeed=jump>0?jumpSpeed-13*dt:0;
        const nextY=T.MathUtils.damp(p.y-previous,target,18,dt)+jump;
        if(previous>0&&jump<=previous&&p.y>=propTop&&nextY<propTop){p.y=propTop;jump=jumpSpeed=0;}
        else p.y=nextY;
      }
      avatar.animate(t,dt,{stride:swimming?Math.max(stride,Math.abs(vertical)*.7):stride,grip:Number(aboard),swimming,dive:T.MathUtils.smoothstep(diveDepth,0,.65)});
      if(!aboard&&!swimming&&jump>0)avatar.jumpPose();
    }
  };
}




















