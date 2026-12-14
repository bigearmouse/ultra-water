import {MathUtils,Vector3} from 'three';
import {bed} from '../world.js';
import {highlandBlocked} from './ground.js';

const {clamp,lerp,smoothstep}=MathUtils;
const turn=(from,to)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));
const feedDuration=1.68,walkDuration=.80,climbDuration=.94;

export function startAnimalMount(player,animal,feed,seatHeight,{feedOnly=false}={}){
  const model=animal.model,center=model.position.clone(),bear=animal.kind==='Bear';
  const heading=model.rotation.y;
  const dx=player.position.x-center.x,dz=player.position.z-center.z;
  const startAngle=Math.atan2(dx,dz),startRadius=Math.hypot(dx,dz);
  const radius=bear?1.27:1.04;
  const point=new Vector3();
  function approach(angle,t,target){
    const a=startAngle+turn(startAngle,angle)*t;
    const r=lerp(startRadius,radius,t);
    const x=center.x+r*Math.sin(a),z=center.z+r*Math.cos(a);
    return target.set(x,bed(x,z),z);
  }
  const sides=[heading-Math.PI/2,heading+Math.PI/2].sort((a,b)=>Math.abs(turn(startAngle,a))-Math.abs(turn(startAngle,b)));
  const side=feedOnly?null:sides.find(angle=>{
    for(let i=1;i<=9;i++){
      approach(angle,i/9,point);
      if(point.y<.38||Math.abs(point.y-center.y)>.89||highlandBlocked(point.x,point.z,point.y))return false;
    }
    return true;
  });
  if(side===undefined)return null;
  const edge=feedOnly?null:approach(side,1,new Vector3()),mouth=new Vector3();
  const nose=feed?model.levels[0].object:null;
  const initialPitch=model.rotation.x;
  let elapsed=0,stage=feed?'feed':'walk',fed=false,climbFacing=player.rotation.y;
  animal.mounting=true;

  function swallow(){
    if(fed)return;
    feed();
    fed=true;
  }
  function release(){
    animal.mounting=false;
    model.rotation.x=initialPitch;
  }
  return {
    animal,heading,release,mouth,
    get stage(){return stage;},
    get progress(){
      return clamp(elapsed/(stage==='feed'?feedDuration:stage==='walk'?walkDuration:climbDuration),0,1);
    },
    get offering(){return stage==='feed'&&!fed&&elapsed>.12;},
    update(dt){
      elapsed+=dt;
      const p=player.position,t=this.progress;
      if(stage==='feed'){
        const facing=Math.atan2(center.x-p.x,center.z-p.z);
        player.rotation.y+=turn(player.rotation.y,facing)*(1-Math.exp(-dt*12));
        const dip=smoothstep(t,.41,.69)*(1-smoothstep(t,.77,1));
        const chew=smoothstep(t,.70,.78)*(1-smoothstep(t,.90,1));
        model.rotation.x=initialPitch-(bear?.072:.099)*dip+.024*chew*Math.sin(elapsed*37);
        if(feedOnly){
          model.rotation.y+=turn(model.rotation.y,facing)*(1-Math.exp(-dt*12));
          animal.angle=model.rotation.y-Math.PI;
        }
        mouth.set(0,bear?1.38:1.435,bear?-1.363:-1.449);
        nose.localToWorld(mouth);
        if(t>=.73)swallow();
        if(t>=1){
          if(feedOnly){release();return true;}
          model.rotation.x=initialPitch;stage='walk';elapsed=0;
        }
        return false;
      }
      if(stage==='walk'){
        approach(side,smoothstep(t,0,1),point);
        const moving=Math.hypot(point.x-p.x,point.z-p.z)>.001;
        const facing=moving?Math.atan2(point.x-p.x,point.z-p.z):Math.atan2(center.x-edge.x,center.z-edge.z);
        p.copy(point);
        player.rotation.y+=turn(player.rotation.y,facing)*(1-Math.exp(-dt*15));
        if(t>=1){stage='climb';elapsed=0;climbFacing=player.rotation.y;}
        return false;
      }
      const climb=smoothstep(t,0,1);
      p.lerpVectors(edge,center,climb);
      p.y+=climb*seatHeight+.24*Math.sin(Math.PI*t);
      player.rotation.y=climbFacing+turn(climbFacing,heading+Math.PI)*climb;
      if(t<1)return false;
      release();
      return true;
    }
  };
}
