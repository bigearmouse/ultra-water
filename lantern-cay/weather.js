import * as T from 'three';
import {stream,world} from './world-seed.js';

// Move a small volume of particles with the camera, wrapping in world space.
export function precipitation(scene){
  if(world.weather==='Clear')return ()=>{};
  const snow=world.weather==='Snow',count=snow?410:610;
  const random=stream(world.code,'drops');
  const offsets=Float32Array.from({length:count*3},()=>random()*24);
  const positions=new T.BufferAttribute(new Float32Array(count*(snow?3:6)),3);
  positions.setUsage(T.DynamicDrawUsage);
  const geometry=new T.BufferGeometry().setAttribute('position',positions);
  const material={transparent:true,depthWrite:false,color:snow?0xf3fcff:0xd2f3ff};
  const drops=snow?new T.Points(geometry,new T.PointsMaterial({...material,size:.049,opacity:.76})):
    new T.LineSegments(geometry,new T.LineBasicMaterial({...material,opacity:.28}));
  drops.frustumCulled=false;scene.add(drops);
  const wrap=(v,eye)=>v-24*Math.floor((v-eye+12)/24);
  const dx=Math.sin(world.wind),dz=Math.cos(world.wind);
  return (time,p,sheltered)=>{
    drops.visible=!sheltered;
    if(sheltered)return;
    const strength=.58+.42*Math.sin(time*.048+world.phase);
    geometry.setDrawRange(0,Math.floor(count*strength)*(snow?1:2));
    for(let i=0;i<count;i++){
      const drift=time*(snow?.75:3)+(snow?.54*Math.sin(time+i):0);
      const x=wrap(offsets[3*i]+dx*drift,p.x);
      const y=wrap(offsets[3*i+1]-time*(snow?1.1:13),p.y);
      const z=wrap(offsets[3*i+2]+dz*drift,p.z);
      if(snow)positions.setXYZ(i,x,y,z);
      else{
        positions.setXYZ(2*i,x,y,z);
        positions.setXYZ(2*i+1,x+dx*.064,y-.28,z+dz*.064);
      }
    }
    positions.needsUpdate=true;
  };
}
