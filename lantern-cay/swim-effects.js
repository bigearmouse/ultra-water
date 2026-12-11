import * as T from 'three';
import {wave} from './ocean.js';

export function swimEffects(scene){
  const capacity=112,particles=[];
  const geometry=new T.BufferGeometry();
  const positions=new Float32Array(capacity*3),style=new Float32Array(capacity*3);
  geometry.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));
  geometry.setAttribute('particle',new T.BufferAttribute(style,3).setUsage(T.DynamicDrawUsage));
  const scale={value:1};
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{scale},
    vertexShader:`
      attribute vec3 particle;
      uniform float scale;
      varying vec2 look;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(particle.x*scale/max(.15,-p.z),2.,44.);
        look=particle.yz;
      }`,
    fragmentShader:`
      varying vec2 look;
      void main(){
        vec2 uv=gl_PointCoord*2.-1.;
        float d=length(uv);
        float ring=smoothstep(.52,.82,d)*(1.-smoothstep(.83,1.,d));
        float highlight=1.-smoothstep(.08,.38,length(uv-vec2(-.33,-.36)));
        float drop=1.-smoothstep(.42,1.,length(uv*vec2(1.23,.88)));
        gl_FragColor=vec4(mix(vec3(.88,1.,.99),vec3(.71,.95,1.),look.y),
          look.x*mix(drop,.67*ring+.66*highlight,look.y));
        #include <colorspace_fragment>
      }`
  });
  const cloud=new T.Points(geometry,material);cloud.frustumCulled=false;cloud.renderOrder=3;scene.add(cloud);
  return {
    stroke(hand,bubble,t,heading){
      const forwardX=Math.sin(heading),forwardZ=Math.cos(heading);
      const surface=wave(hand.x,hand.z,t);
      for(let i=0;i<(bubble?6:8);i++){
        if(particles.length===capacity)particles.shift();
        particles.push({
          x:hand.x+(bubble?forwardX*.23:0)+(Math.random()-.5)*.25,y:bubble?Math.min(hand.y,surface-.12):surface+.035,z:hand.z+(bubble?forwardZ*.23:0)+(Math.random()-.5)*.25,
          vx:forwardX*(bubble?1.45:.45)+(Math.random()-.5)*(bubble?.45:1.6),
          vz:forwardZ*(bubble?1.45:.45)+(Math.random()-.5)*(bubble?.45:1.6),
          vy:bubble?.34+Math.random()*.42:.75+Math.random()*.94,bubble,age:0,
          ttl:bubble?1.15+Math.random()*.7:.4+Math.random()*.22,size:.035+Math.random()*.055
        });
      }
    },
    update(dt,time,pixelRatio){
      scale.value=innerHeight*pixelRatio;
      for(let i=particles.length-1;i>=0;i--){
        const p=particles[i];p.age+=dt;
        p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
        if(!p.bubble)p.vy-=5.9*dt;
        if(p.age>=p.ttl||p.bubble&&p.y>=wave(p.x,p.z,time))particles.splice(i,1);
      }
      particles.forEach((p,i)=>{
        positions.set([p.x,p.y,p.z],i*3);
        style.set([p.size*(1+p.age*.35),.78*(1-p.age/p.ttl),Number(p.bubble)],i*3);
      });
      geometry.setDrawRange(0,particles.length);
      geometry.attributes.position.needsUpdate=geometry.attributes.particle.needsUpdate=true;
    }
  };
}

