import {modelLoader} from './model-loader.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import sailorAsset from './sailor-details.glb?url';
import {crewColors} from './crew-profile.js';
import {wave} from './ocean.js';
import * as T from 'three';
import {bed,cottages,obstacles,onDeck,sculpture,cargo} from './world.js';

const sailorModel=modelLoader.loadAsync(sailorAsset).then(asset=>asset.scene).catch(error=>{
  console.warn('Blender sailor could not load',error);
  return null;
});
const hairMeshes=['CaptainCap','ShortCurls','LongBraid','SweptFringe'];
const outfitMeshes=[null,'Jersey','DiveSuit','DeckVest'];

function sculptedBust(model,profile,tints){
  const parts=['SailorBase',hairMeshes[profile.hair??0],outfitMeshes[profile.outfit??0]];
  parts.push('SailorFaceDetails','SailorKit',hairMeshes[profile.hair??0]+'Details');
  if(profile.avatar===2)parts.push('NavigatorGlasses');
  const geometries=[];
  model.updateMatrixWorld(true);
  function addPart(part){
    part?.traverse(mesh=>{
      if(!mesh.isMesh)return;
      const geometry=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();
      geometry.applyMatrix4(mesh.matrixWorld);
      const pigment=geometry.getAttribute('color');
      for(const name of Object.keys(geometry.attributes)){
        if(name!=='position'&&name!=='normal')geometry.deleteAttribute(name);
      }
      const count=geometry.attributes.position.count;
      const material=mesh.material.name.replace(/\.\d+$/,'');
      const tint=tints[material];
      const color=tint===undefined?mesh.material.color:new T.Color(tint);
      const colors=new Float32Array(count*3);
      for(let i=0;i<count;i++){
        if(pigment){
          colors[3*i]=color.r*pigment.getX(i);
          colors[3*i+1]=color.g*pigment.getY(i);
          colors[3*i+2]=color.b*pigment.getZ(i);
        }else color.toArray(colors,3*i);
      }
      geometry.setAttribute('color',new T.BufferAttribute(colors,3));
      geometries.push(geometry);
    });
  }
  for(const name of parts.filter(Boolean))addPart(model.getObjectByName(name));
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
  const blush=new T.Color(skin).lerp(new T.Color(0x9f6050),.31).getHex();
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
    const detailed=sculptedBust(model,profile,{Skin:skin,Shirt:cream,Accent:coral,Blush:blush});
    detailed.visible=bust.visible;
    bust.removeFromParent();bust.geometry.dispose();bust.material.dispose();
    bust=detailed;body.add(bust);
  }).catch(error=>console.warn('Blender sailor could not be assembled',error));
  function limb(side,arm){
    const joint=new T.Group();joint.position.set(side*(arm?.252:.117),arm?1:.565,0);
    const upper=sculpture(({oval,rod})=>{
      if(arm){
        oval(cream,side*.008,-.035,.005,.098,.114,.101);
        rod([side*.018,-.065,.009],[side*.04,-.163,.015],.092,.080,cream,14);
        rod([side*.036,-.148,.014],[side*.041,-.173,.017],.084,.081,navy,14);
        oval(skin,side*.043,-.243,.034,.074,.113,.075);
        oval(skin,side*.012,-.286,.086,.035,.055,.035);
      }
      else{rod([0,.01,0],[0,-.22,0],.101,.087,navy);}
    },true);
    upper.scale.set(.89,1.25,.90);
    joint.add(upper);
    if(!arm){
      const shin=sculpture(({rod,oval})=>{
        rod([0,0,0],[0,-.16,0],.087,.075,navy,14);
        oval(navy,0,0,0,.087,.075,.087);
      },true);
      const boot=sculpture(({rod,oval})=>{
        oval(0x634739,0,-.144,.018,.094,.105,.110);
        oval(0x765342,0,-.189,.087,.107,.068,.158);
        oval(0x483930,0,-.229,.083,.110,.029,.164);
        oval(0xa6754e,0,-.216,.090,.110,.018,.162);
        for(let i=0;i<3;i++){
          const z=.081+i*.027,y=-.122-i*.004;
          rod([-.044,y,z],[.044,y-.003,z+.012],.006,.006,0xd0ab7d,7);
        }
      },true);
      shin.geometry.scale(.88,1.22,.94);
      boot.geometry.scale(.88,1.22,.94);
      boot.geometry.translate(0,.20,0);
      boot.position.y=-.20;
      shin.add(boot);
      joint.userData.boot=boot;
      shin.position.y=-.25;joint.add(shin);joint.userData.shin=shin;
    }
    body.add(joint);return joint;
  }
  const arms=[limb(-1,true),limb(1,true)], legs=[limb(-1,false),limb(1,false)];
  const eye=new T.Object3D();eye.position.set(0,1.38,.035);body.add(eye);
  const rotor=sculpture(({oval,rod})=>{
    rod([0,-.18,0],[0,.03,0],.038,.03,0xc69b52);
    oval(0xffcf65,0,.03,0,.088,.064,.088);
    for(const side of [-1,1]){
      oval(side>0?0xf9614c:0x5bd5c9,side*.4,0,0,.4,.027,.082);
      oval(0xffdf73,side*.72,0,0,.09,.028,.061);
    }
  },true);
  rotor.position.y=1.93;body.add(rotor);rotor.visible=false;
  const fishingRod=sculpture(({rod,oval})=>{
    rod([0,-.09,-.15],[0,.095,.17],.032,.024,0x795545,11);
    rod([0,.095,.17],[0,.35,.61],.020,.013,0x665f42,9);
    rod([0,.35,.61],[0,.52,.96],.013,.008,0x655d40,8);
    rod([0,.52,.96],[0,.55,1.24],.008,.003,0x655d40,7);
    oval(0x4c5552,.036,.035,.057,.035,.056,.053);
    oval(0xb3a16f,.067,.035,.057,.015,.038,.038);
  },true);
  const fishingTip=new T.Object3D();fishingTip.position.set(0,.55,1.24);
  fishingRod.add(fishingTip);body.add(fishingRod);fishingRod.visible=false;
  const fishGrip=new T.Object3D();body.add(fishGrip);
  const up=new T.Vector3(0,1,0),axis=new T.Vector3(),bend=new T.Vector3(),elbow=new T.Vector3(),target=new T.Vector3();
  const driving=new T.Group();body.add(driving);driving.visible=false;
  const fabric=new T.MeshStandardMaterial({color:cream}),bare=new T.MeshStandardMaterial({color:skin});
  const forearms=arms.map((_,i)=>{
    const sleeve=new T.Mesh(new T.CylinderGeometry(.087,.102,1,12),fabric);
    const forearm=new T.Mesh(new T.CylinderGeometry(.046,.073,1,24),bare);
    const palm=sculpture(({oval})=>{
      const side=i?1:-1;
      oval(skin,0,0,0,.056,.066,.047);
      oval(skin,-side*.041,-.007,-.022,.028,.045,.027);
      for(let j=0;j<4;j++)oval(skin,side*.031,(j-1.5)*.021,.023,.031,.014,.031);
    },true);
    const openHand=sculpture(({oval,rod})=>{
      const side=i?1:-1;
      oval(skin,0,.002,0,.048,.054,.04);
      oval(skin,0,.036,0,.059,.079,.032);
      for(let j=0;j<4;j++){
        const x=side*(j-1.5)*.026;
        const length=[.085,.092,.082,.064][j];
        const joint=[x*1.09,.082+length*.53,-.004];
        const tip=[x*1.19,.082+length,-.015];
        oval(skin,x,.082,0,.016,.026,.021);
        rod([x,.082,0],joint,.015,.013,skin,16);
        oval(skin,...joint,.013,.014,.013);
        rod(joint,tip,.013,.011,skin,16);
        oval(skin,...tip,.011,.014,.011);
        oval(new T.Color(skin).lerp(new T.Color(0xffdac8),.28),tip[0],tip[1]-.003,-.004,.007,.01,.002,-.25);
      }
      oval(skin,-side*.04,.032,-.008,.029,.042,.024);
      rod([-side*.042,.03,0],[-side*.086,.088,-.008],.024,.015,skin,16);
      oval(skin,-side*.086,.088,-.008,.015,.018,.015);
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
  let strokePhase=0,walkPhase=0,effort=0,wading=0,gait=0,divePose=0,run=0;
  return {root,eye,fishingTip,fishGrip,eyeView(first){bust.visible=!first;},fishingPose(t,pose,progress=0){
    const reel=pose==='reel';
    const pull=reel?T.MathUtils.smoothstep(progress,0,.79):0;
    const lift=reel?.72*pull+.065*Math.sin(progress*23)*(1-pull*.75):
      pose==='cast'?.30:pose==='bite'?.08*Math.sin(t*19):.018*Math.sin(t*3.4);
    body.rotation.x=-.12*pull;
    target.set(.235,.96+lift*.35,.34-.16*pull);
    poseArm(1).rotation.x=-.48;
    fishingRod.position.copy(target);fishingRod.rotation.x=-lift;fishingRod.visible=true;
    const crank=reel?progress*32:0;
    const reach=reel?T.MathUtils.smoothstep(progress,.54,.83):0;
    target.set(T.MathUtils.lerp(.156+.025*Math.sin(crank),-.072,reach),
      T.MathUtils.lerp(.93+lift*.27+.03*Math.sin(crank),1.19,reach),
      T.MathUtils.lerp(.40+.04*(Math.cos(crank)-1),.46,reach));
    poseArm(0).rotation.x=-.55;
    fishGrip.position.set(target.x,target.y-.028,target.z+.036);
  },pickFruit(worldPoint,progress){
    const reach=T.MathUtils.smoothstep(progress,.05,.45)*(1-T.MathUtils.smoothstep(progress,.54,1));
    body.position.y-=.22*reach;
    body.rotation.x=.34*reach;
    for(const leg of legs){
      leg.rotation.x=-.38*reach;
      leg.userData.shin.rotation.x=.72*reach;
    }
    target.copy(worldPoint);
    body.worldToLocal(target);
    rest.set(.235,.78,.26);
    target.lerp(rest,1-reach);
    poseArm(1).rotation.set(-.26,-.18,-.26);
    fishGrip.position.copy(target);
  },offerFood(mouth,progress){
    const reach=T.MathUtils.smoothstep(progress,.08,.58)*(1-T.MathUtils.smoothstep(progress,.74,1));
    body.rotation.x=.23*reach;
    target.copy(mouth);body.worldToLocal(target);
    target.z-=.061;
    rest.set(.228,.79,.24);
    target.lerp(rest,1-reach);
    poseArm(1).rotation.set(-.56,-.15,-.34);
    fishGrip.position.copy(target);
    fishGrip.position.y-=.024;
    fishGrip.position.z+=.04;
  },climbOntoAnimal(progress){
    const lift=Math.sin(Math.PI*progress);
    arms[0].rotation.x-=.44*lift;
    arms[1].rotation.x-=.56*lift;
    legs[0].rotation.x-=.52*lift;
    legs[0].userData.shin.rotation.x+=.75*lift;
    legs[1].rotation.x+=.22*lift;
    legs[1].rotation.z+=.45*lift;
  },steer({wheel,grips}){
    for(let i=0;i<2;i++){
      target.copy(grips[i]);wheel.localToWorld(target);body.worldToLocal(target);
      poseArm(i).rotation.set(0,0,-wheel.rotation.z+(i?-.28:.28));
    }
  },reach(i,grip,amount){
    const unused=forearms[1-i];
    unused.sleeve.visible=unused.forearm.visible=unused.palm.visible=unused.openHand.visible=false;
    rest.set(Math.sign(arms[i].position.x)*.04,-.35,.027);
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
  safariPose(){
    body.rotation.x=.11;
    for(let i=0;i<2;i++){
      const side=i?1:-1;
      arms[i].rotation.set(-.78,0,side*.14);
      legs[i].rotation.set(-.56,0,side*1.18);
      legs[i].userData.shin.rotation.set(.79,0,-side*.94);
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
  animate(t,dt,{stride=0,running=0,grip=0,swimming=false,dive=0,helicopter=false}={}){
    rotor.visible=helicopter;if(helicopter)rotor.rotation.y=t*28;
    const {damp,lerp,smoothstep}=T.MathUtils;
    gait=damp(gait,swimming?0:stride,stride>gait?10:13,dt);
    wading=damp(wading,Number(swimming),9,dt);
    effort=damp(effort,swimming?stride:0,5,dt);
    divePose=damp(divePose,dive,8,dt);
    run=damp(run,running*stride,11,dt);
    // Stop the step clock when blocked, and shorten the stride at joystick speeds.
    const cadence=1.64+.62*run;
    walkPhase=(walkPhase+dt*cadence*Math.sqrt(swimming?0:stride))%1;
    const advance=dt*lerp(.33,.74,effort);
    strokePhase=(strokePhase+advance)%1;
    const step=walkPhase*2*Math.PI,stroke=strokePhase*2*Math.PI;
    const walkWeight=gait*(1-grip),swimWeight=smoothstep(wading,.03,.97);
    driving.visible=fishingRod.visible=false;
    body.rotation.set(
      lerp((.045+.08*run)*walkWeight,lerp(.09+.58*effort,1.10,divePose),swimWeight),
      .046*Math.sin(step)*walkWeight,lerp(.02*Math.cos(step)*walkWeight,.018*Math.sin(stroke)*(1-effort),swimWeight)
    );
    body.position.y=lerp(.005*Math.sin(t*2.4)*(1-walkWeight)-(.008+.048*Math.sin(step)**2)*walkWeight,
      .024*Math.sin(stroke*2),swimWeight)-.13*grip;
    for(let i=0;i<2;i++){
      const side=i?1:-1,a=step+i*Math.PI,swing=Math.sin(a);
            // Extend together, sweep outward and in, then glide while the feet close.
      const cycle=smoothstep(strokePhase,.12,.98);
      const tread=stroke+i*Math.PI;
      const tuck=smoothstep(strokePhase,.32,.61)*(1-smoothstep(strokePhase,.70,.89));
      const spread=smoothstep(strokePhase,.52,.73)*(1-smoothstep(strokePhase,.76,.96));
      // Local +Z is forward. Lift only the returning foot and solve the
      // two leg segments from the desired ankle position.
      const recovery=Math.max(0,-Math.cos(a));
      const lift=(.085+.09*run)*recovery**2*walkWeight;
      const reach=(.206+.068*run)*swing*walkWeight;
      const down=.45+body.position.y+.13*grip-lift;
      const knee=Math.acos(T.MathUtils.clamp((reach*reach+down*down-.25**2-.20**2)/.1,-1,1))*smoothstep(walkWeight,0,.15);
      const hip=Math.atan2(reach,down)-Math.atan2(.20*Math.sin(knee),.25+.20*Math.cos(knee));
      legs[i].rotation.x=lerp(hip-body.rotation.x*walkWeight-1.42*grip,
        lerp(.29+.17*Math.sin(tread),-.08-.72*tuck,effort),swimWeight);
      legs[i].userData.shin.rotation.x=lerp(knee+1.45*grip,lerp(.39+.17*Math.cos(tread),.10+1.29*tuck,effort),swimWeight);
      legs[i].userData.boot.rotation.x=(.22*recovery*walkWeight-hip-knee)*(1-swimWeight);
      legs[i].userData.shin.rotation.z=0;
      legs[i].rotation.z=side*.65*spread*swimWeight*effort;
      legs[i].userData.shin.rotation.y=side*.55*spread*swimWeight*effort;
      arms[i].visible=true;
      arms[i].rotation.x=-(.36+.24*run)*swing*walkWeight-1.14*grip;
      arms[i].rotation.y=0;
      arms[i].rotation.z=-side*.34*grip;
      if(swimWeight<.025)continue;
      strokePath.getPointAt(cycle,target);
      target.x=side*lerp(.20+.075*Math.sin(tread),target.x,effort);
      target.y=lerp(1.40+.065*Math.cos(tread),target.y,effort);
      target.z=lerp(.29+.055*Math.sin(tread),target.z,effort);
      rest.set(side*.04,-.35,.027).applyEuler(arms[i].rotation).add(arms[i].position);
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

import {below,depth,cellarBlocked} from './highland/cellar.js';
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
import {world} from './world-seed.js';
function hitsWreck(u,v,h){
  if(h<8&&Math.hypot(u,v+2)<.46)return true;
  if(v< -6||v>5||h>(v>3?1:v>2?2:3))return false;
  if(u>0&&v>.12&&v<.88&&h>.6)return false;
  const edge=(1.45+.21*(h+.5))*Math.sin(Math.min(1,(v+6)/3)*Math.PI*.5);
  return Math.abs(Math.abs(u)-edge)<.33;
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
  if(cargo.some(([cx,cz])=>Math.abs(x-cx)<.51&&Math.abs(z-cz)<.49))return false;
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
  let passage=null,aboard=false,room=-1,walking=false,swimming=false,diveDepth=0,paceBlend=0;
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
  return {ridePose(t,dt,mode,phase,atPerch,species,actionPose){
    swimming=false;diveDepth=0;walking=false;
    const animalSequence=mode==='animalMount'||mode==='bearFeed'?actionPose:null;
    const climbing=animalSequence?.stage==='climb';
    const grip=climbing?.72*T.MathUtils.smoothstep(animalSequence.progress,0,1):mode==='animal'?.72:Number(mode==='flight');
    avatar.animate(t,dt,{grip,helicopter:mode==='helicopter',stride:Number(animalSequence?.stage==='walk')*.69});
    if(mode==='climb'&&!atPerch)avatar.climbPose(phase);
    if(mode==='climb'&&actionPose?.target)avatar.pickFruit(actionPose.target,actionPose.progress);
    if(mode==='glide')avatar.glidePose();
    if(mode==='fishing')avatar.fishingPose(t,actionPose.pose,actionPose.progress);
    if(animalSequence?.stage==='feed')avatar.offerFood(animalSequence.mouth,animalSequence.progress);
    if(climbing)avatar.climbOntoAnimal(animalSequence.progress);
    if(species==='Zebra'||species==='Giraffe')avatar.safariPose();
    if(['Turtle','Dolphin','Shark'].includes(species))avatar.marinePose();
  },get player(){return player;},get fishingTip(){return avatar.fishingTip;},get fishGrip(){return avatar.fishGrip;},dress(profile){
    const old=player;avatar=sailor(profile,emitStroke);player=avatar.root;
    player.position.copy(old.position);player.quaternion.copy(old.quaternion);old.parent.add(player);old.removeFromParent();
    const mats=new Set();old.traverse(o=>{if(o.isMesh){o.geometry.dispose();mats.add(o.material);}});mats.forEach(m=>m.dispose());
    avatar.eyeView(eyeMode);
  },embark(){
    if(passage){houses[passage.i].hinge.rotation.y=0;houses[passage.i].spindle.rotation.z=0;shell(passage.i,1);}
    if(room>=0)shell(room,1);
    room=-1;passage=null;transfer=null;ramp.visible=false;swimming=false;diveDepth=0;walking=false;
    boat.add(player);player.position.copy(helm);player.rotation.set(0,Math.PI,0);aboard=true;setRoof(eyeMode?1:0);
  },startRaceOnFoot(x,y,z){
    this.embark();scene.add(player);aboard=false;setRoof(1);player.position.set(x,y,z);player.rotation.set(0,Math.PI,0);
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
      paceBlend=T.MathUtils.damp(paceBlend,Number(sprint&&!swimming&&!aboard&&!!(forward||left)),10,dt);
      if(!aboard&&(forward||left)){
        const p=player.position,pace=swimming?2.25:3.3+3.6*paceBlend;
        const previousX=p.x,previousZ=p.z,step=pace*dt/Math.max(1,Math.hypot(forward,left));
        const allowed=room<0?(x,z)=>{
          if(below(p))return !cellarBlocked(x,z);
          if(!passable(x,z,p.y)||(diveDepth>.3&&onDeck(x,z)))return false;
          if(p.y< -3){
            // Leave the stern and the broken starboard plank open for divers.
            const u=x-world.x,v=z-world.z,h=p.y+22;
            if(hitsWreck(u,v,h))return false;
            return true;
          }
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
        const floor=below(p)?depth:Math.max(ground(p.x,p.z),castleFloor(p.x,p.z,p.y),jump===0&&p.y>=propTop-.045?propTop:-Infinity);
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
      avatar.animate(t,dt,{running:paceBlend,stride:swimming?Math.max(stride,Math.abs(vertical)*.7):stride,grip:Number(aboard),swimming,dive:T.MathUtils.smoothstep(diveDepth,0,.65)});
      if(!aboard&&!swimming&&jump>0)avatar.jumpPose();
    }
  };
}




















