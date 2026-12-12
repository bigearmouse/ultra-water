import {MathUtils} from 'three';

const {damp,lerp,smoothstep}=MathUtils;
const rigs=new WeakMap();
const trotOffsets=[0,Math.PI,Math.PI,0];
const gallopOffsets=[0,.68,Math.PI,Math.PI+.68];

export function animateWolf(model,speed,dt,air=0){
  let rig=rigs.get(model);
  if(!rig){
    const body=model.levels[0].object;
    const legs=Array.from({length:4},(_,i)=>{
      const hip=body.getObjectByName('WolfLimb'+i);
      return {hip,hock:hip.getObjectByName('WolfHock'+i)};
    });
    rig={body,legs,phase:0,speed:0,bob:0};
    rigs.set(model,rig);
  }

  rig.speed=damp(rig.speed,Math.abs(speed),7,dt);
  const stride=smoothstep(rig.speed,.05,3.2);
  const run=smoothstep(rig.speed,5.1,11.4);
  const rate=lerp(.75,3.1,smoothstep(rig.speed,0,12));
  rig.phase=(rig.phase+dt*rate*2*Math.PI)%(2*Math.PI);
  const t=rig.phase;
  for(let i=0;i<4;i++){
    const {hip,hock}=rig.legs[i];
    const trot=t+trotOffsets[i],gallop=t+gallopOffsets[i];
    const swing=lerp(.48*Math.sin(trot),.87*Math.sin(gallop),run);
    const fold=lerp(.48*Math.max(0,-Math.cos(trot)),1.06*Math.max(0,-Math.cos(gallop)),run);
    hip.rotation.x=lerp(stride*swing,i<2?-.48:.55,air);
    hock.rotation.x=lerp(stride*fold*(i<2?1:-.78),i<2?.79:-.73,air);
  }
  rig.bob=stride*lerp(.026*(1-Math.cos(2*t)),.105*(1+Math.sin(t)),run);
  rig.bob*=1-air;
  rig.body.position.y=rig.bob;
  rig.body.rotation.x=lerp(.105*run*Math.sin(t+.65),-.085,air);
  return rig.bob;
}
