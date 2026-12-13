import * as T from 'three';
import {sculpture} from '../world.js';
import {wave} from '../ocean.js';
import {highlandBed} from './ground.js';

export const fishingSpot={x:52.45,z:-1.4};
const hook={x:47.4,z:fishingSpot.z};
const reelDuration=1.95,smooth=T.MathUtils.smoothstep;

export function beachFishing(scene,spray){
  const tag=sculpture(({rod,box})=>{
    rod([0,0,0],[0,.81,0],.055,.041,0x76563a,10);
    box(0x597b6a,0,.68,0,.63,.28,.075);
    rod([-.19,.68,.043],[.14,.68,.043],.040,.016,0xf5deb2,8);
    rod([.12,.68,.043],[.218,.74,.043],.018,.011,0xf5deb2,7);
    rod([.12,.68,.043],[.218,.62,.043],.018,.011,0xf5deb2,7);
  },true);
  const postX=fishingSpot.x+.55,postZ=fishingSpot.z-1.18;
  tag.position.set(postX,highlandBed(postX,postZ),postZ);scene.add(tag);

  const bobber=sculpture(({oval,rod})=>{
    oval(0xe97151,0,0,0,.067,.074,.067);
    oval(0xf8e6c6,0,.038,0,.061,.039,.061);
    rod([0,.033,0],[0,.127,0],.014,.010,0x754c3c,7);
  },true);
  const catchModel=sculpture(({oval,triangle})=>{
    oval(0xa2c5be,0,0,0,.113,.052,.049);
    oval(0xe7d9ab,.015,-.023,.001,.083,.030,.043);
    triangle([-.071,0,0],[-.161,.050,0],[-.159,-.045,0],0x678b83);
    oval(0x293c3b,.070,.013,.033,.010,.010,.008);
    oval(0x293c3b,.070,.013,-.033,.010,.010,.008);
  },true);
  catchModel.geometry.translate(-.105,0,0);
  const hookPoint=new T.Vector3(),pull=new T.Vector3(),fishForward=new T.Vector3(1,0,0);
  const points=new Float32Array(13*3);
  const geometry=new T.BufferGeometry();
  const vertices=new T.BufferAttribute(points,3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',vertices);
  const line=new T.Line(geometry,new T.LineBasicMaterial({color:0xe6e1c7,transparent:true,opacity:.76}));
  line.frustumCulled=false;
  line.visible=bobber.visible=catchModel.visible=false;
  scene.add(line,bobber,catchModel);

  let active=false,elapsed=0,biteAt=0,reeling=false,breached=false;
  const biting=()=>active&&!reeling&&elapsed>=biteAt;
  function stop(){
    active=reeling=false;
    line.visible=bobber.visible=false;
  }
  function drawLine(tip,end,slack){
    for(let i=0;i<vertices.count;i++){
      const s=i/(vertices.count-1);
      vertices.setXYZ(i,T.MathUtils.lerp(tip.x,end.x,s),
        T.MathUtils.lerp(tip.y,end.y,s)-slack*4*s*(1-s),T.MathUtils.lerp(tip.z,end.z,s));
    }
    vertices.needsUpdate=true;
    line.visible=true;
  }
  return {
    near(p){return Math.hypot(p.x-fishingSpot.x,p.z-fishingSpot.z)<1.55&&p.y>.32&&p.y<2;},
    cast(time){
      active=true;elapsed=0;biteAt=2.6+.72*(1+Math.sin(time*3.1))*.5;
      reeling=breached=false;
    },
    reel(){
      if(biting()){reeling=true;elapsed=0;return true;}
      stop();return false;
    },
    tick(dt){
      if(!active)return false;
      elapsed+=dt;
      if(reeling){
        if(elapsed<reelDuration)return false;
        stop();return 'landed';
      }
      if(elapsed<biteAt+3.1)return false;
      stop();
      return 'missed';
    },
    draw({tip,hand,offering,time}){
      catchModel.visible=false;
      if(active&&tip){
        if(reeling&&hand){
          const t=smooth(elapsed,0,reelDuration-.23);
          const x=T.MathUtils.lerp(hook.x,hand.x,t),z=T.MathUtils.lerp(hook.z,hand.z,t);
          const surface=wave(x,z,time);
          hookPoint.set(x,surface-.075+1.72*t*t+.33*Math.sin(Math.PI*t),z);
          hookPoint.lerp(hand,smooth(t,.69,.99));
          if(!breached&&hookPoint.y>surface+.08){
            breached=true;
            spray?.(hookPoint,false,time,0);
          }
          catchModel.visible=true;
          catchModel.position.copy(hookPoint);
          pull.copy(tip).sub(hookPoint).normalize();
          catchModel.quaternion.setFromUnitVectors(fishForward,pull);
          catchModel.rotateY(.37*Math.sin(elapsed*43)*(1-t*.75));
          catchModel.rotateX(.24*Math.sin(elapsed*37));
          bobber.position.copy(hookPoint).addScaledVector(pull,.15);
          bobber.visible=t<.86;
          drawLine(tip,hookPoint,.065*(1-t));
        }else{
          const cast=smooth(elapsed,0,.45);
          const x=T.MathUtils.lerp(tip.x,hook.x,cast),z=T.MathUtils.lerp(tip.z,hook.z,cast);
          const drop=biting()?-.074*(.5+.5*Math.sin(time*22)):0;
          const y=T.MathUtils.lerp(tip.y,wave(x,z,time),cast)+1.15*cast*(1-cast)+drop;
          bobber.position.set(x,y,z);
          bobber.rotation.z=.13*Math.sin(time*4)+(biting()?.25*Math.sin(time*20):0);
          bobber.visible=true;
          drawLine(tip,bobber.position,.26*cast);
        }
      }
      if(offering&&hand){
        catchModel.visible=true;
        catchModel.position.copy(hand).lerp(offering.mouth,smooth(offering.progress,.54,.72));
        pull.copy(offering.mouth).sub(hand);
        if(pull.lengthSq()<.0001)pull.set(0,-1,0);
        catchModel.quaternion.setFromUnitVectors(fishForward,pull.normalize());
        catchModel.rotateY(.20*Math.sin(time*18));
      }
    },
    get biting(){return biting();},
    get reeling(){return reeling;},
    get progress(){return reeling?elapsed/reelDuration:0;},
    get pose(){return reeling?'reel':biting()?'bite':elapsed<.45?'cast':'wait';},
    reset(){stop();catchModel.visible=false;}
  };
}
