import {below,cellarAction,useCellar} from './cellar.js';
import {MathUtils,Vector3} from 'three';
import {airfield,beach,gate,hall,keep,highlandBlocked,nearestTree,trailObstacleTop,hoofPadding} from './ground.js';
import {bed} from '../world.js';
import {wave} from '../ocean.js';
import {animateMarineRide,marineRides} from '../wildlife.js';
import {startAnimalMount} from './animal-mount.js';

const clamp=MathUtils.clamp,damp=MathUtils.damp;
export function islandActivities(assets,reef,splash,fishing){
  const {plane,board,suit,nodes}=assets;
  let mode='',throttle=0,speed=0,grounded=true,heading=0,bank=0,nose=0,tree=null,phase=0,dropping=0,climbYaw=0,atPerch=false,mount=null;
  let airborne=false,jumpHeld=false,jumpVelocity=0,jumpPose=0;
  const rideSeat={Deer:.86,Wolf:.68,Bear:1.06,Eagle:1.45};
  const treeBase=new Vector3();
  const marineSeat=new Vector3();
  let marineDepth=.85;
  let dolphinLift=null,dolphinJumpHeld=false;
  let eagleLaunching=false,eagleLift=0,flowers=0,fruit=0,catchTime=0;
  let fish=0,fishingNotice='',noticeTime=0;
  let luredEagle=null,nestWarning=0,knockedOff=false;
  let nestFlower=false;
  let animalSequence=null,bearOffer=null,harvest=null;
  let mushroomTime=0,rotorSpeed=0;
  const canGlide=p=>p.x>75&&p.y>=23&&bed(p.x,p.z)>=22;
  function runway(p){return Math.abs(p.x-airfield.x)<3.35&&Math.abs(p.z-airfield.z)<23.3;}
  function near(p,target,r){return Math.hypot(p.x-target.x,p.z-target.z)<r&&Math.abs(p.y-target.y)<3;}
  function label(p){
    if(mode==='helicopter')return mushroomTime>0?'Land helicopter':'';
    if(mode==='fishing')return fishing.reeling?'':fishing.biting?'Reel in':'Cancel fishing';
    if(mode==='animalMount'||mode==='bearFeed'||harvest)return '';
    if(mode==='flight')return grounded&&speed<1?'Exit airplane':'';
    if(mode==='surf')return 'Step off board';
    if(mode==='climb'){
      if(dropping)return '';
      const eagle=atPerch&&assets.eagleAtPerch(tree);
      if(eagle){
        if(eagle===luredEagle)return p.distanceTo(eagle.model.position)<.55?'Catch eagle':'';
        return nestFlower?'Offer nest flower to eagle':'';
      }
      if(atPerch&&fruit<3&&assets.fruitAt(tree))return 'Pick baobab fruit';
      return 'Drop from tree';
    }
    if(mode==='animal')return (mount.kind==='Eagle'&&!mount.grounded||(mount.kind==='Wolf'||mount.safari)&&airborne||dolphinLift!==null)?'':'Dismount '+mount.kind.toLowerCase();
    if(mode==='glide')return '';
    if(p.y<.45&&bed(p.x,p.z)<-.82){
      const marine=reef.nearbyMarineRide(p);
      if(marine)return 'Ride '+marineRides[marine.kind].label;
    }
    const cellar=cellarAction(p);
    if(cellar||below(p))return cellar?.label||'';
    if(assets.ready&&Math.abs(p.x-keep.x)<2.6){
      const dz=p.z-keep.z;
      if(near(p,{...keep,z:keep.z+9},4.3)&&(!gate.open||Math.abs(dz-9)>.55))return gate.open?'Close castle gate':'Open castle gate';
      if(near(p,{...keep,z:keep.z-3.3},3.2)&&(!hall.open||Math.abs(dz+3.3)>.55))return hall.open?'Close great hall doors':'Open great hall doors';
    }
    const climbTree=nearestTree(p.x,p.z,2.05);
    if(climbTree)return 'Climb tree';
    if(!nestFlower&&assets.nearbyFlower(p,true))return 'Pick nest flower';
    if(assets.nearbyMushroom(p))return 'Eat poisonous mushroom';
    if(assets.ready&&canGlide(p))return 'Launch wingsuit';
    const animal=assets.nearbyMount(p,catchTime>0);
    if(animal?.safari){
      const kind=animal.kind.toLowerCase();
      return nestFlower&&!animal.rest?'Offer nest flower to '+kind:(animal.rest?'Ride ':'Catch ')+kind;
    }
    if(animal?.kind==='Bear'&&animal.fed)return 'Ride bear';
    if(fruit&&!bearOffer&&assets.bearForOffer(p))return 'Offer fruit to bear';
    if(flowers&&assets.deerForOffer(p))return 'Offer flower to deer';
    if(flowers<5&&assets.nearbyFlower(p))return 'Pick wildflower';
    if(animal)return animal.kind==='Wolf'&&!assets.isFollowingWolf(animal)?'Catch wolf':'Ride '+animal.kind.toLowerCase();
    if(fishing?.near(p))return 'Cast fishing line';
    if(!assets.ready)return '';
    if(near(p,plane.position,3.8))return 'Board airplane';
    if(near(p,board.position,4.5))return 'Ride surfboard';

    return '';
  }
  function park(){
    grounded=true;throttle=speed=heading=nose=bank=0;
    plane.position.set(airfield.x,airfield.y+.09,airfield.z+14);plane.rotation.set(0,0,0);
  }
  function ride(animal,yaw){
    animal.model.visible=true;
    mount=animal;mode='animal';mount.mounted=true;heading=yaw;speed=0;
    airborne=false;jumpHeld=false;jumpVelocity=jumpPose=0;
  }
  function interact(player,time=0){
    const p=player.position,action=label(p);
    if(!action)return false;
    const cellar=!mode&&cellarAction(p);
    if(cellar){useCellar(cellar,p);return true;}
    if(mode==='helicopter'){mushroomTime=0;return true;}
    if(action==='Eat poisonous mushroom'&&assets.eatMushroom(p)){
      mode='helicopter';heading=player.rotation.y-Math.PI;
      mushroomTime=45;rotorSpeed=0;return true;
    }
    if(mode==='fishing'){
      if(!fishing.reel()){mode='';fishingNotice='Line reeled in';noticeTime=3;}
      return true;
    }
    if(action==='Cast fishing line'){
      mode='fishing';player.rotation.y=-Math.PI/2;
      fishing.cast(time);noticeTime=0;
      return true;
    }
    if(action==='Pick nest flower'){
      nestFlower=assets.pickFlower(p,true);
      return nestFlower;
    }
    if(action==='Offer nest flower to zebra'||action==='Offer nest flower to giraffe'){
      const animal=assets.nearbyMount(p,catchTime>0);
      if(!nestFlower||!animal?.safari||action!=='Offer nest flower to '+animal.kind.toLowerCase())return false;
      nestFlower=false;
      animal.rest=15;
      return true;
    }
    if(action==='Pick wildflower'){
      if(!assets.pickFlower(p))return false;
      flowers++;return true;
    }
    if(action==='Pick baobab fruit'){
      const bunch=assets.fruitAt(tree);
      if(!bunch)return false;
      harvest={target:bunch.plant.getWorldPosition(new Vector3()),size:bunch.size,yaw:bunch.yaw,progress:0,plucked:false};
      return true;
    }
    if(action==='Offer fruit to bear'){
      bearOffer=fruit?assets.offerFruit(p):null;
      return Boolean(bearOffer);
    }
    if(action==='Offer flower to deer'){
      if(!flowers||!assets.offerFlower(p))return false;
      flowers--;return true;
    }
    if(mode==='flight'){mode='';p.set(2.4,0,2.25).applyQuaternion(plane.quaternion).add(plane.position);}
    else if(mode==='surf'){mode='';p.copy(board.position);p.x+=.8;}
    else if(Object.values(marineRides).some(species=>action==='Ride '+species.label)){
      mount=reef.nearbyMarineRide(p);
      if(!mount)return false;
      mount.animal.mounted=true;mode='animal';heading=mount.model.rotation.y;speed=0;
      marineDepth=clamp(-mount.model.position.y,marineRides[mount.kind].depth,4.8);
    }
    else if(action==='Offer nest flower to eagle'){
      const eagle=assets.eagleAtPerch(tree);
      if(!eagle||!nestFlower)return false;
      nestFlower=false;
      luredEagle=eagle;
      eagle.lured=true;
    }else if(action==='Catch eagle'){
      mount=assets.eagleAtPerch(tree);
      if(!mount||mount!==luredEagle){mount=null;return false;}
      luredEagle=null;
      mount.mounted=true;mode='animal';heading=mount.model.rotation.y;
      speed=0;bank=0;eagleLift=0;eagleLaunching=true;
    }else if(mode==='climb'){
      dropping=.1;
    }else if(mode==='animal'){
      const pos=mount.model.position;
      if(marineRides[mount.kind]){
        const x=pos.x+Math.cos(heading)*.95,z=pos.z-Math.sin(heading)*.95;
        p.set(x,Math.max(bed(x,z)+.12,pos.y-.21),z);
        releaseMarineRide();return true;
      }
      if(mount.kind==='Eagle'&&eagleLaunching){
        p.set(tree.x,bed(tree.x,tree.z)+tree.height,tree.z);
        assets.releaseEagle(mount);mount=null;mode='climb';return true;
      }
      for(const offset of [Math.PI/2,-Math.PI/2,Math.PI,0]){
        const x=pos.x+Math.sin(heading+offset)*1.2,z=pos.z+Math.cos(heading+offset)*1.2,y=bed(x,z);
        if(y>.2&&!highlandBlocked(x,z,y)){
          if(mount.safari){mount.rest=8;mount.x=pos.x;mount.z=pos.z;}
          p.set(x,y,z);if(mount.kind==='Eagle')assets.releaseEagle(mount);else mount.mounted=false;mount=null;mode='';return true;}
      }
      if(mount.kind==='Eagle'&&bed(pos.x,pos.z)<.2){
        p.copy(pos);p.y-=.55;assets.releaseEagle(mount);mount=null;mode='';return true;
      }
      return false;
    }else if(action==='Catch wolf'||action==='Catch zebra'||action==='Catch giraffe'||action.startsWith('Ride ')&&action!=='Ride surfboard'){
      const animal=assets.nearbyMount(p,catchTime>0);
      if(!animal)return false;
      const companionWolf=animal.kind==='Wolf'&&assets.isFollowingWolf(animal);
      if(animal.safari||companionWolf||animal.kind==='Bear'){
        const feed=companionWolf&&fish>0&&!animal.tamed?()=>{if(assets.tameWolf(animal))fish--;}:null;
        animalSequence=startAnimalMount(player,animal,feed,animal.seat??rideSeat[animal.kind]);
        if(animalSequence){mode='animalMount';noticeTime=0;}
        else{noticeTime=3;fishingNotice='Find room beside the '+animal.kind.toLowerCase();}
      }else ride(animal,animal.model.rotation.y);
    }else if(action==='Climb tree'){
      tree=nearestTree(p.x,p.z,2.05);
      treeBase.copy(p);mode='climb';phase=0;dropping=0;atPerch=false;
      knockedOff=false;nestWarning=0;
      if(luredEagle)luredEagle.lured=false;
      luredEagle=null;
      climbYaw=Math.atan2(tree.x-p.x,tree.z-p.z);
      p.set(tree.x-Math.sin(climbYaw)*(tree.r+.22),bed(tree.x,tree.z),tree.z-Math.cos(climbYaw)*(tree.r+.22));
      player.rotation.y=climbYaw;
    }else if(action==='Launch wingsuit'){
      mode='glide';heading=player.rotation.y-Math.PI;speed=11;bank=0;
      const drop=a=>p.y-bed(p.x-Math.sin(a)*11,p.z-Math.cos(a)*11);
      if(drop(heading)<4){
        let best=heading;
        for(let i=0;i<12;i++){const a=i*Math.PI/6;if(drop(a)>drop(best))best=a;}
        heading=best;
      }
      p.y+=2.3;suit.visible=true;
    }
    else if(action==='Board airplane'){mode='flight';}
    else if(action==='Ride surfboard'){
      mode='surf';if(bed(board.position.x,board.position.z)>-.12)board.position.x=beach.x-3.5;
      heading=0;
    }else if(action.endsWith('great hall doors'))hall.open=!hall.open;
    else if(action.endsWith('castle gate'))gate.open=!gate.open;
    return true;
  }
  function flyEagle(player,input,dt,time){
    const eagle=mount,model=eagle.model,pos=model.position;
    const floorAt=(x,z)=>Math.max(wave(x,z,time),bed(x,z))+.04;
    heading+=input.left*1.32*dt;
    if(input.forward>.08){eagle.grounded=false;eagleLaunching=false;}
    const currentFloor=floorAt(pos.x,pos.z);
    const landing=input.forward<-.15&&pos.y-currentFloor<3;
    const targetSpeed=eagle.grounded?0:landing?3.2:input.forward>.1?11.8:8.5;
    speed=damp(speed,targetSpeed,2.2,dt);
    const x=pos.x-Math.sin(heading)*speed*dt,z=pos.z-Math.cos(heading)*speed*dt;
    if(!eagle.grounded){
      const climb=input.forward>=0?input.forward*4.9:input.forward*4.5;
      eagleLift=damp(eagleLift,climb,3,dt);
      const y=Math.min(94,pos.y+eagleLift*dt);
      const inside=x> -145&&x<247&&Math.abs(z)<143;
      const ground=floorAt(x,z);
      if(inside&&ground<y+.38&&!highlandBlocked(x,z,y)){
        pos.set(x,Math.max(ground,y),z);
        if(y<=ground&&input.forward<0){eagle.grounded=true;eagleLift=0;speed=0;}
      }else{
        pos.y=Math.max(currentFloor,y);
        if(pos.y<=currentFloor&&input.forward<0){eagle.grounded=true;eagleLift=0;speed=0;}
      }
    }
    bank=damp(bank,eagle.grounded?0:-input.left*.37,4,dt);
    model.rotation.set(0,heading,bank,'YXZ');
    assets.animateAnimal(eagle,eagle.grounded?0:1.7,dt);
    player.position.copy(pos);player.position.y+=rideSeat.Eagle+.045*Math.sin(eagle.phase);
    player.rotation.y=heading+Math.PI;
  }
  function releaseMarineRide(){
    mount.animal.mounted=false;mount.animal.cooldown=2;
    dolphinLift=null;dolphinJumpHeld=false;
    mount=null;mode='';
  }
  function swimMarineRide(player,input,dt,time){
    const animal=mount.animal,model=mount.model,pos=model.position,species=marineRides[mount.kind];
    const dolphin=mount.kind==='Dolphin',dive=input.dive??0;
    if(dolphin){
      const surface=wave(pos.x,pos.z,time-dt);
      if(input.jump&&!dolphinJumpHeld&&dive<0&&dolphinLift===null&&marineDepth<=species.depth+.02&&pos.y>=surface-species.depth-.18){
        dolphinLift=6.8;
        speed=Math.max(speed,4.5);
      }
      dolphinJumpHeld=Boolean(input.jump);
    }
    heading+=input.left*1.65*dt;
    if(dolphinLift===null)speed=damp(speed,input.forward*(input.forward<0?1.15:species.speed),2.9,dt);
    const x=pos.x-Math.sin(heading)*speed*dt,z=pos.z-Math.cos(heading)*speed*dt;
    const noseX=x-species.nose*Math.sin(heading),noseZ=z-species.nose*Math.cos(heading);
    if(Math.max(bed(x,z),bed(noseX,noseZ))<-.94&&x> -144&&x<246&&Math.abs(z)<142){
      pos.x=x;pos.z=z;
    }else speed=0;
    const surface=wave(pos.x,pos.z,time);
    let pitch;
    if(dolphinLift!==null){
      const gravity=11.5;
      pos.y+=(dolphinLift-.5*gravity*dt)*dt;
      dolphinLift-=gravity*dt;
      pitch=clamp(Math.atan2(dolphinLift,Math.max(3.5,speed)),-.64,.67);
      if(dolphinLift<0&&pos.y<=surface){
        pos.y=surface;
        splash?.(pos,time,heading,speed);
        dolphinLift=null;
      }
    }else{
      const floor=bed(pos.x,pos.z)+species.clearance;
      const depthLimit=Math.max(species.depth,Math.min(4.8,surface-floor));
      marineDepth=clamp(marineDepth+dive*1.85*dt,species.depth,depthLimit);
      pos.y=Math.max(floor,damp(pos.y,surface-marineDepth,5,dt));
      pitch=-.13*dive+.035*Math.sin(animal.beat);
    }
    animal.beat+=dt*(2.3+.68*Math.abs(speed));
    model.rotation.set(dolphin?damp(model.rotation.x,pitch,15,dt):pitch,heading,.085*input.left,'YXZ');
    animateMarineRide(model,mount.kind,animal.beat);
    marineSeat.set(0,species.seat,species.seatZ??.12).applyQuaternion(model.quaternion);
    player.position.copy(pos).add(marineSeat);
    player.rotation.y=heading+Math.PI;
  }
  function update(player,input,dt,time){
    if(mode==='fishing')return;
    if(animalSequence){
      if(animalSequence.update(dt)){
        if(mode==='animalMount')ride(animalSequence.animal,animalSequence.heading);
        else mode='';
        animalSequence=null;
      }
      return;
    }
    const p=player.position;
    if(mode==='helicopter'){
      mushroomTime=Math.max(0,mushroomTime-dt);
      heading+=input.left*2*dt;
      rotorSpeed=damp(rotorSpeed,input.forward*10,4,dt);
      const x=clamp(p.x-Math.sin(heading)*rotorSpeed*dt,-144,246);
      const z=clamp(p.z-Math.cos(heading)*rotorSpeed*dt,-142,142);
      if(bed(x,z)<p.y+.3&&!highlandBlocked(x,z,p.y)){p.x=x;p.z=z;}
      const floor=Math.max(bed(p.x,p.z),wave(p.x,p.z,time));
      const lift=input.racing?-input.dive*5:!mushroomTime?-4:mushroomTime>43.5?2.8:-input.dive*5;
      const y=clamp(p.y+lift*dt,floor+(input.racing?.6:0),95);
      if(!highlandBlocked(p.x,p.z,y))p.y=y;
      player.rotation.y=heading+Math.PI;
      if(lift<0&&p.y<=floor+.06){mode='';rotorSpeed=0;}
      return;
    }
    if(mode==='animal'&&marineRides[mount.kind]){swimMarineRide(player,input,dt,time);return;}
    if(mode==='animal'&&mount.kind==='Eagle'){flyEagle(player,input,dt,time);return;}
    if(mode==='animal'){
      const animal=mount.model,pos=animal.position;
      const turnRate=2.8-MathUtils.smoothstep(Math.abs(speed),0,5);
      const nextHeading=heading+input.left*turnRate*dt;
      if(input.left&&assets.collisions.canMove(mount,pos.x,pos.y,pos.z,nextHeading))heading=nextHeading;
      animal.rotation.y=heading;
      const wolf=mount.kind==='Wolf';
      const limit=mount.kind==='Zebra'?(input.sprint?11.6:7.8):
        mount.kind==='Giraffe'?(input.sprint?9.4:6.1):
        wolf&&input.sprint?12.6:mount.kind==='Bear'?5.4:7.3;
      if(!airborne||input.forward){
        const response=airborne?1.8:input.forward*speed<=0?12:5;
        speed=damp(speed,input.forward*(input.forward<0?3:limit),response,dt);
      }
      if((wolf||mount.safari)&&input.jump&&!jumpHeld&&!airborne){airborne=true;jumpVelocity=7.05;}
      jumpHeld=Boolean(input.jump);
      const x=pos.x-Math.sin(heading)*speed*dt,z=pos.z-Math.cos(heading)*speed*dt;
      const ground=bed(x,z);
      const padding=mount.safari?hoofPadding:.35;
      const floor=Math.max(ground,trailObstacleTop(x,z,padding));
      if(airborne){
        const verticalStep=(jumpVelocity-8.1*dt)*dt;
        // Follow gentle uphill grades without letting a jump scale a cliff.
        const rise=mount.safari?clamp(ground-bed(pos.x,pos.z),0,.45*Math.abs(speed)*dt):0;
        const nextY=pos.y+verticalStep+rise;
        jumpVelocity-=16.2*dt;
        const landing=jumpVelocity<=0&&nextY<=floor&&pos.y>=floor-.025;
        const feet=landing?floor:nextY;
        if(ground>.45&&floor<=feet+.025&&assets.collisions.canMove(mount,x,feet,z)){
          pos.set(x,feet,z);
          if(landing){airborne=false;jumpVelocity=0;}
        }else{
          const under=Math.max(bed(pos.x,pos.z),trailObstacleTop(pos.x,pos.z,padding));
          const safeY=Math.max(under,pos.y+verticalStep);
          if(assets.collisions.canMove(mount,pos.x,safeY,pos.z))pos.y=safeY;
          else jumpVelocity=0;
          speed=0;
          if(jumpVelocity<=0&&safeY<=under){airborne=false;jumpVelocity=0;}
        }
      }else if(ground>.45&&floor<=Math.max(ground,pos.y+.16)&&floor-pos.y<Math.max(.16,Math.abs(speed*dt)*.85)&&assets.collisions.canMove(mount,x,floor,z)){
        pos.set(x,floor,z);
      }else{
        // Keep the forward component along a clear edge. Never redirect
        // a head-on collision into a full-speed sideways movement.
        const distance=speed*dt;
        const preferred=input.left<0?-1:1;
        speed=0;
        for(const angle of [.35,-.35,.7,-.7,1.05,-1.05,1.32,-1.32]){
          const step=distance*Math.cos(angle);
          const direction=heading+preferred*angle;
          const px=pos.x-Math.sin(direction)*step,pz=pos.z-Math.cos(direction)*step;
          const groundY=bed(px,pz);
          if(groundY<=.45)continue;
          const top=Math.max(groundY,trailObstacleTop(px,pz,padding));
          if(top>Math.max(groundY,pos.y+.16)||top-pos.y>=Math.max(.16,Math.abs(step)*.85))continue;
          if(!assets.collisions.canMove(mount,px,top,pz))continue;
          pos.set(px,top,pz);
          speed=dt>0?step/dt:0;
          break;
        }
      }
      jumpPose=damp(jumpPose,airborne?1:0,17,dt);
      mount.angle=heading-Math.PI;
      const strideBounce=assets.animateAnimal(mount,Math.abs(speed),dt,jumpPose);
      const bounce=(wolf||mount.safari)?strideBounce:.033*Math.sin(mount.phase*2)*Math.min(1,Math.abs(speed));
      p.copy(pos);p.y+=(mount.seat??rideSeat[mount.kind])+bounce;
      player.rotation.y=heading+Math.PI;
      return;
    }
    if(mode==='climb'){
      if(harvest){
        harvest.progress=Math.min(1,harvest.progress+dt/1.36);
        const face=Math.atan2(harvest.target.x-p.x,harvest.target.z-p.z);
        const turn=face-player.rotation.y;
        player.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-11*dt));
        if(!harvest.plucked&&harvest.progress>=.5){
          if(assets.pickFruit(tree)){fruit++;harvest.plucked=true;}
          else harvest=null;
        }
        if(harvest?.progress>=1)harvest=null;
        return;
      }
      const start=bed(tree.x,tree.z);
      if(dropping)dropping+=dt*11;
      const next=clamp(p.y+(dropping?-dropping:input.forward*2.15)*dt,start,start+tree.height);
      phase+=Math.abs(next-p.y)*4.5;
      p.y=next;
      const progress=(next-start)/tree.height;
      atPerch=tree.perch&&progress>=.999&&!dropping;
      if(!atPerch&&luredEagle){luredEagle.lured=false;luredEagle=null;}
      const eagle=atPerch&&assets.eagleAtPerch(tree);
      nestWarning=eagle&&eagle!==luredEagle&&!nestFlower?nestWarning+dt:0;
      if(nestWarning>.65){
        eagle.kickTime=.45;
        knockedOff=true;dropping=3.5;atPerch=false;
      }
      const gap=knockedOff?Math.min(tree.r+1.2,dropping*.4):tree.perch?MathUtils.lerp(tree.r+.22,0,MathUtils.smoothstep(progress,.17,1)):tree.r+.22;
      p.x=tree.x-Math.sin(climbYaw)*gap;p.z=tree.z-Math.cos(climbYaw)*gap;
      if((dropping||input.forward<0)&&p.y<=start){mode='';p.copy(treeBase);}
      return;
    }
    if(mode==='glide'){
      const dive=clamp(-input.forward,-1,1);
      speed=damp(speed,12+6*dive,2.1,dt);
      bank=damp(bank,input.left*.58,5,dt);
      heading+=input.left*1.34*dt;
      const x=p.x-Math.sin(heading)*speed*dt,z=p.z-Math.cos(heading)*speed*dt;
      const floor=Math.max(wave(x,z,time),bed(x,z));
      const y=input.racing?clamp(p.y+(input.forward*4+(55-p.y)*.18)*dt,6,94):p.y-(1.85+1.6*dive)*dt;
      const blocked=highlandBlocked(x,z,y)||x< -146||x>248||Math.abs(z)>144;
      if(y<=floor+.12||blocked){
        if(!blocked)p.set(x,Math.max(bed(x,z),floor-.42),z);
        mode='';suit.visible=false;player.rotation.set(0,heading+Math.PI,0,'YXZ');
      }else{
        p.set(x,y,z);
        player.rotation.set(1.35-.20*dive,heading+Math.PI,bank,'YXZ');
        suit.position.copy(p);suit.quaternion.copy(player.quaternion);
      }
      return;
    }
    if(mode==='surf'){
      heading+=input.left*1.8*dt;
      const b=board.position,crest=wave(b.x,b.z,time);
      const glide=2.3+crest*3+input.forward*1.8;
      const breakForce=clamp(1+bed(b.x,b.z)/3,0,1)*Math.max(0,crest+.12);
      const x=b.x+(breakForce*1.8-Math.sin(heading)*glide)*dt,z=b.z-Math.cos(heading)*glide*dt;
      if(bed(x,z)>.2||Math.abs(x)>237||Math.abs(z)>140){mode='';p.copy(b);return;}
      b.set(x,wave(x,z,time)+.03,z);board.rotation.set((wave(x,z+.4,time)-crest)*1.6,heading,-input.left*.22,'YXZ');
      p.copy(b);p.y+=.19;player.rotation.y=heading+Math.PI*.75;return;
    }
    if(mode!=='flight')return;
    const f=plane.position;
    throttle=clamp(throttle+input.power*dt*.42,0,1);
    const braking=grounded&&throttle*32<speed;
    speed=damp(speed,throttle*32,grounded?(braking?2.6:.58):.42,dt);
    bank=damp(bank,grounded?0:input.left*.84,3,dt);
    nose=damp(nose,clamp(input.forward*.52+(grounded?0:(throttle-.46)*.23),-.55,.57),2.5,dt);
    heading+=(input.yaw*.75+input.left*(grounded?.82:.23)+Math.sin(bank)*.85)*dt*Math.min(1,speed/3);
    const x=f.x-Math.sin(heading)*speed*Math.cos(nose)*dt,z=f.z-Math.cos(heading)*speed*Math.cos(nose)*dt;
    if(grounded&&speed>12&&nose>.08)grounded=false;
    const floor=Math.max(0,bed(x,z))+.09;
    let y=grounded?floor:f.y+(speed*Math.sin(nose)-Math.max(0,10-speed)*.68)*dt;
    const touchdown=!grounded&&y<=floor;
    const safeLanding=runway({x,z})&&speed<19&&Math.abs(bank)<.43;
    const outside=Math.abs(x)>250||Math.abs(z)>146;
    if(outside||grounded&&!runway({x,z})||touchdown&&!safeLanding){park();}
    else{
      if(touchdown){grounded=true;y=floor;nose=0;throttle=0;}
      f.set(x,Math.min(100,y),z);
    }
    plane.rotation.set(grounded?0:nose,heading,bank,'YXZ');
    nodes.Propeller.rotation.z+=dt*(4+throttle*65);
    nodes.LeftAileron.rotation.x=-input.left*.38;nodes.RightAileron.rotation.x=input.left*.38;
    nodes.Rudder.rotation.y=input.yaw*.35;nodes.Elevator.rotation.x=input.forward*.35;
    p.set(0,.57,.19).applyQuaternion(plane.quaternion).add(f);player.rotation.y=heading+Math.PI;
  }
  function updateFishing(player,dt,canLure){
    noticeTime=Math.max(0,noticeTime-dt);
    const result=mode==='fishing'&&fishing.tick(dt);
    if(result){
      mode='';noticeTime=3;
      if(result==='landed'){
        fish++;assets.lureWolf(player.position);fishingNotice='Fish caught';
      }else fishingNotice='The fish got away';
    }
    if(fish&&canLure)assets.lureWolf(player.position);
  }
  function updateBearFeeding(player,onFoot){
    if(bearOffer&&!bearOffer.called)bearOffer=null;
    if(!bearOffer||mode||!onFoot||!assets.canFeedBear(bearOffer,player.position))return;
    const bear=bearOffer;
    animalSequence=startAnimalMount(player,bear,()=>{if(assets.feedBear(bear))fruit--;},rideSeat.Bear,{feedOnly:true});
    bearOffer=null;
    mode='bearFeed';noticeTime=0;
  }
  return {raceReady(kind){
    if(marineRides[kind])return !!reef.raceMount(kind);
    if(['Deer','Bear','Wolf','Eagle','Zebra','Giraffe'].includes(kind))return !!assets.raceMount(kind);
    return kind!=='Airplane'||assets.ready;
  },startRace(kind,player,exploring=false){
    const p=player.position;
    heading=bank=nose=0;
    if(kind==='Mushroom helicopter'){
      mode='helicopter';mushroomTime=exploring?43:0;rotorSpeed=0;player.rotation.set(0,Math.PI,0);
    }else if(kind==='Airplane'){
      mode='flight';grounded=false;speed=18;throttle=.8;plane.position.copy(p);
    }else if(kind==='Wingsuit'){
      mode='glide';speed=12;
    }else if(marineRides[kind]){
      mount=reef.raceMount(kind);mount.animal.mounted=true;mode='animal';speed=0;
      marineDepth=marineRides[kind].depth;mount.model.position.copy(p);mount.model.position.y=-marineDepth;
    }else if(assets.raceMount(kind)){
      ride(assets.raceMount(kind),0);
      if(kind==='Eagle')mount.model.position.copy(p);
      else assets.collisions.place(mount,p.x,p.z);
      if(kind==='Eagle'){mount.grounded=false;eagleLift=0;}
    }
  },label,interact,update,updateFishing,updateBearFeeding,get fishingNotice(){return noticeTime?fishingNotice:'';},get fish(){return fish;},
    get mode(){return mode;},get animalSequence(){return animalSequence;},get harvest(){return harvest;},
    get heading(){return heading;},get phase(){return phase;},get flowers(){return flowers;},get fruit(){return fruit;},get nestFlower(){return nestFlower;},
    sprinting(active,dt){catchTime=active?.45:Math.max(0,catchTime-dt);},get atPerch(){return atPerch;},get mount(){return mount;},get mountSpeed(){return Math.abs(speed);},get mountAir(){return jumpPose;},get dolphinJumping(){return dolphinLift!==null;},get rideMoving(){return mount?.kind==='Eagle'?!mount.grounded:Math.abs(speed)>.25;},
    get status(){if(mode==='helicopter')return mushroomTime?'Mushroom flight · '+Math.ceil(mushroomTime)+' s':'Descending · steer to clear ground';
      if(mode==='fishing')return fishing.reeling?'Reeling in the fish':fishing.biting?'Fish on the line!':'Waiting for a bite';
      if(animalSequence){
        const name=animalSequence.animal.kind.toLowerCase();
        return (animalSequence.stage==='feed'?'Feeding the ':'Getting on the ')+name;
      }
      if(mode==='animal')return dolphinLift!==null?'Dolphin jump':marineRides[mount.kind]?'Riding '+marineRides[mount.kind].label+' · '+marineDepth.toFixed(1)+' m':mount.kind==='Eagle'?(mount.grounded?'Eagle perched':'Flying eagle · '+Math.round(mount.model.position.y)+' m'):(mount.kind==='Wolf'||mount.safari)&&airborne?mount.kind+' jump':mount.kind==='Wolf'&&speed>8?'Wolf sprint · '+Math.round(speed*3.6)+' km/h':'Riding '+mount.kind.toLowerCase();
      if(mode==='climb')return harvest?'Picking baobab fruit':knockedOff?'The eagle knocked you off':dropping?'Dropping to the ground':nestWarning?'The eagle wants a nest flower':atPerch?'On top of the baobab':'Climb to the top';
      if(mode==='glide')return Math.round(speed*3.6)+' km/h · Wingsuit';
      return mode==='surf'?'Surfing · steer along the break':(grounded?'Runway':'Flying')+' · '+Math.round(throttle*100)+'% throttle · '+Math.round(speed*3.6)+' km/h'+(grounded?'':' · '+Math.round(plane.position.y)+' m');},
    reset(){if(mode==='flight')park();if(marineRides[mount?.kind])releaseMarineRide();if(mount){if(mount.kind==='Eagle')assets.releaseEagle(mount);else mount.mounted=false;mount=null;}animalSequence?.release();animalSequence=null;harvest=null;bearOffer=null;fishing?.reset();suit.visible=false;mode='';}
  };
}
