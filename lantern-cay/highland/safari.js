import * as T from 'three';
import {sculpture} from '../world.js';
import {world,stream} from '../world-seed.js';
import {highlandBed} from './ground.js';

export const safari={x:110,z:5};
const hide=0xff00ff,ink=0x2c2426,cream=0xffe8c0;

// Coat patterns use local coordinates so the markings follow each moving part.
function coat(giraffe){
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.89});
  material.customProgramCacheKey=()=>giraffe?'reticulated':'striped';
  material.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 animalPoint;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n animalPoint=position;');
    s.fragmentShader='varying vec3 animalPoint;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      if(vColor.r>.95 && vColor.g<.01 && vColor.b>.95){
        vec3 p=animalPoint;
        ${giraffe?`
          vec2 q=vec2(p.z+.46*p.x,p.y+.21*p.z)*3.7;
          q+=.094*sin(q.yx*3.3);
          vec2 cell=floor(q),f=fract(q);
          float d=5.,second=5.;
          for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
            vec2 o=vec2(float(i),float(j)), k=cell+o;
            vec2 seed=fract(sin(vec2(dot(k,vec2(11.,87.)),dot(k,vec2(48.,17.))))*4127.);
            float r=length(o+.18+seed*.64-f);
            second=min(second,max(d,r)); d=min(d,r);
          }
          diffuseColor.rgb=mix(vec3(.98,.65,.24),vec3(.39,.105,.023),smoothstep(.045,.14,second-d));
        `:`
          float phase=p.z*32.+p.x*5.+3.8*sin(4.*p.y+2.*p.z)+p.y*9.;
          float band=sin(phase+.8*sin(phase*.45+p.y*2.));
          float edge=clamp(fwidth(phase)*.4,.05,1.);
          diffuseColor.rgb=mix(vec3(.024,.018,.026),vec3(.96,.91,.78),smoothstep(-edge,edge,band));
        `}
      }`);
  };
  return material;
}

function animalParts(tall){
  const material=coat(tall);
  const make=fn=>{const mesh=sculpture(fn,true);mesh.material=material;return mesh;};
  const h=tall?2.06:1.19,n=tall?1.98:.74;
  const torso=make(({oval})=>{
    oval(hide,0,0,0,.46,.53,1.04);
    oval(hide,0,.06,-.56,.44,.56,.56);
    oval(hide,0,-.015,.61,.46,.5,.53);
    oval(tall?cream:0xf2eadd,0,-.255,0,.38,.302,.75);
  });
  const neck=make(({rod,oval})=>{
    rod([0,0,0],[0,n,0],tall?.34:.31,tall?.165:.184,hide,22);
    for(let i=0;i<17;i++){
      const t=i/16;
      oval(tall?0x703a25:ink,0,n*t,.31-.15*t,.062,n*.083,.117);
    }
  });
  const head=make(({oval,rod})=>{
    oval(hide,0,0,-.085,.241,.252,.333);
    oval(tall?0xe6a655:0xf2eade,0,-.089,-.32,.2,.187,.31,-.28);
    oval(tall?0xa46339:ink,0,-.18,-.544,.207,.153,.175);
    for(const s of [-1,1]){
      oval(ink,s*.097,-.145,-.691,.043,.029,.02);
      oval(ink,s*.212,.049,-.211,.054,.066,.061);
      oval(0xffffff,s*.253,.072,-.238,.013,.018,.016);
      oval(tall?0xc77b32:ink,s*.185,.231,.018,.084,.195,.062,0,0,-s*(tall?1.06:.44));
      oval(0xeab792,s*.186,.24,-.021,.05,.138,.029,0,0,-s*(tall?1.06:.44));
      if(tall){
        rod([s*.084,.18,0],[s*.11,.416,.02],.054,.034,0xd08a42);
        oval(0x633322,s*.11,.42,.02,.065,.068,.065);
      }
    }
  });
  const leg=make(({oval,rod})=>{
    oval(hide,0,-h*.13,0,.154,h*.24,.204);
    rod([0,-h*.22,0],[0,-h*.56,0],.116,.069,hide,12);
    oval(hide,0,-h*.54,0,.081,.102,.092);
  });
  const shin=make(({oval,rod})=>{
    rod([0,0,0],[0,-h*.38,0],.065,.051,tall?cream:hide,12);
    oval(tall?0xcf9451:hide,0,-h*.36,0,.073,.094,.079);
    rod([0,-h*.36,0],[0,-h*.445,-.032],.064,.11,ink,12);
    oval(ink,0,-h*.425,-.056,.098,.047,.132);
  });
  const tail=make(({rod,oval})=>{
    rod([0,0,0],[0,-.72,.21],.039,.022,tall?0xce924b:cream);
    oval(ink,0,-.77,.22,.07,.23,.086,-.22);
  });
  return {torso,neck,head,leg,shin,tail,n,h};
}

function herdMember(parts,tall,scale){
  const model=new T.Group(),body=parts.torso.clone(),neck=parts.neck.clone(),head=parts.head.clone(),tail=parts.tail.clone();
  const {n,h}=parts;
  model.scale.setScalar(scale);model.add(body);body.position.y=h;
  body.add(neck,tail);neck.position.set(0,.28,-.62);tail.position.set(0,.2,1.02);
  neck.add(head);head.position.y=n;
  const legs=Array.from({length:4},(_,i)=>{
    const leg=parts.leg.clone(),shin=parts.shin.clone();
    leg.position.set(i%2?.248:-.248,0,i<2?-.61:.62);
    leg.add(shin);shin.position.y=-h*.54;body.add(leg);
    return {leg,shin};
  });
  let stride=0,gait=0;
  function pose(t,speed,alert,dt,air=0){
    const scale=model.scale.x;
    gait=T.MathUtils.damp(gait,Math.min(1,speed/.9),9,dt);
    stride+=dt*Math.min(tall?12:16,speed*(tall?2.45:3.6));
    const graze=alert?0:(1-gait)*T.MathUtils.smoothstep(Math.sin(t*.85),-.48,.41);
    const tilt=(tall?-.27:-.65)-graze*(tall?.36:1.62)+.048*Math.sin(t*2.4);
    neck.rotation.x=T.MathUtils.damp(neck.rotation.x,tilt,5,dt);
    body.rotation.x=air*(tall?.07:.13);
    head.rotation.x=-neck.rotation.x-.15-graze*.89;
    head.rotation.y=.31*Math.sin(t*.86);
    body.position.y=h+.014*Math.sin(t*2.1)+gait*.047*Math.sin(stride*2);
    tail.rotation.z=.34*Math.sin(t*2)+.15*Math.sin(t*5);
    legs.forEach(({leg,shin},i)=>{
      const c=Math.cos(model.rotation.y),s=Math.sin(model.rotation.y);
      const {x,z}=leg.position,p=model.position;
      const floor=highlandBed(p.x+scale*(x*c+z*s),p.z+scale*(z*c-x*s));
      leg.scale.y=Number.isFinite(floor)?T.MathUtils.clamp((body.position.y+(p.y-floor)/scale)/h,.79,1.22):1;
      const swing=stride+(i===1||i===2?Math.PI:0);
      leg.scale.y+=(1-leg.scale.y)*air;
      const front=i<2;
      leg.rotation.x=T.MathUtils.lerp(gait*.36*Math.sin(swing),front?.96:-.62,air);
      shin.rotation.x=T.MathUtils.lerp(gait*Math.max(0,Math.cos(swing))*(front?-.52:.56),front?-1.64:1.22,air);
    });
    return (body.position.y-h)*scale;
  }
  model.userData.safariPose=pose;
  return {model,pose,seat:(h+.53)*scale-.39};
}

export function makeSafari(scene,critters,collisions){
  const random=stream(world.code,'safari');
  const herd=[],parts=[animalParts(false),animalParts(true)];
  const sites=[[106,3],[113,2],[108,8],[114,8],[103,9],[109,-1],[116,-3]];
  sites.forEach(([x,z],i)=>{
    const tall=i<2||i===6;
    const member=herdMember(parts[Number(tall)],tall,i===6?.69:i===4?.73:.94+.09*random());
    const a={...member,kind:tall?'Giraffe':'Zebra',safari:true,angle:(i%2?-1:1)*1.94,timer:5+5*random(),phase:random()*7};
    if(!collisions.place(a,x+random()-.5,z+random()-.5))return;
    a.x=a.model.position.x;a.z=a.model.position.z;
    a.model.rotation.y=a.angle+Math.PI;scene.add(a.model);critters.push(a);herd.push(a);
  });
  const shadowMat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(.105,.075,.03,.48*(1.-smoothstep(.04,.5,length(v))));}'
  });
  for(const a of herd){
    a.shadow=new T.Mesh(new T.PlaneGeometry(2.35,3.65,6,8).rotateX(-Math.PI/2),shadowMat);
    scene.add(a.shadow);
  }
  const meadow=makeMeadow(scene,random);
  function update(p,dt,carryingNestFlower=false){
    const close=Math.hypot(p.x-safari.x,p.z-safari.z)<72;
    meadow(close,p,dt);
    for(const a of herd){
      a.model.visible=a.shadow.visible=a.model.position.distanceToSquared(p)<72*72||!!a.mounted||!!a.mounting;
      if(!a.model.visible)continue;
      const pos=a.model.position,distance=p.distanceTo(pos);
      const controlled=a.mounted||a.mounting;
      const watchingFlower=carryingNestFlower&&distance<4.5;
      a.rest=Math.max(0,(a.rest||0)-dt);
      const alert=controlled||distance<5.4,flight=!controlled&&!a.rest&&!watchingFlower&&distance<3.6;
      a.phase+=dt;a.timer-=dt;
      if(controlled||a.rest||watchingFlower){a.walk=false;a.target=a.angle;a.timer=2;}
      else if(flight){
        a.target=Math.atan2(pos.x-p.x,pos.z-p.z);a.timer=1.6;a.walk=true;
      }else if(a.timer<=0){
        a.walk=!a.walk;a.timer=a.walk?2+random()*2:4+random()*6;
        a.target=Math.hypot(pos.x-a.x,pos.z-a.z)>3?Math.atan2(a.x-pos.x,a.z-pos.z):random()*Math.PI*2;
      }
      const turn=(a.target??a.angle)-a.angle;
      a.angle+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*(flight?5:2)));
      let speed=flight?2.85:a.walk?.76:0;
      if(speed){
        const x=pos.x+Math.sin(a.angle)*dt*speed,z=pos.z+Math.cos(a.angle)*dt*speed,y=highlandBed(x,z);
        if(y>2&&collisions.canMove(a,x,y,z))pos.set(x,y,z);
        else{a.target=a.angle+1.8;speed=0;}
      }
      const shadow=a.shadow;
      shadow.position.copy(pos);shadow.rotation.y=a.angle;
      const vertices=shadow.geometry.attributes.position;
      const c=Math.cos(a.angle),s=Math.sin(a.angle);
      for(let i=0;i<vertices.count;i++){
        const x=vertices.getX(i),z=vertices.getZ(i);
        vertices.setY(i,highlandBed(pos.x+c*x+s*z,pos.z+c*z-s*x)-pos.y+.045);
      }
      vertices.needsUpdate=true;
      if(!a.mounted){a.model.rotation.y=a.angle+Math.PI;a.pose(a.phase,speed,alert,dt);}
    }
  }
  update.remote=kind=>herdMember(parts[Number(kind==='Giraffe')],kind==='Giraffe',1).model;
  return update;
}

function makeMeadow(scene,random){
  const grass=sculpture(({triangle})=>{
    for(let i=0;i<18;i++){
      const a=i*2.4,r=.38*random(),x=Math.sin(a)*r,z=Math.cos(a)*r;
      const h=.2+random()*.47;
      triangle([x-.026,-.05,z+.018],[x+.026,-.05,z-.018],
        [x*1.54,h,z*1.54],i%3?0xd4bb54:0xa5ad42);
    }
  });
  const time={value:0};
  grass.material.onBeforeCompile=s=>{
    s.uniforms.breeze=time;
    s.vertexShader='uniform float breeze;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed.x+=position.y*position.y*.28*sin(breeze*2.+instanceMatrix[3].z+instanceMatrix[3].x*.5);
    `);
  };
  const clumps=new T.InstancedMesh(grass.geometry,grass.material,1600);
  const dummy=new T.Object3D();
  for(let i=0;i<clumps.count;i++){
    const a=i*2.4,r=Math.sqrt(random()),x=110+14*r*Math.sin(a),z=5+14*r*Math.cos(a);
    dummy.position.set(x,highlandBed(x,z),z);
    dummy.scale.setScalar((.46+.72*random())*(1+.29*Math.sin(z+x*.64)));
    dummy.rotation.y=random()*6.28;dummy.updateMatrix();clumps.setMatrixAt(i,dummy.matrix);
  }
  scene.add(clumps);
  const wing=sculpture(({oval})=>{
    oval(0x231938,.075,0,-.024,.083,.012,.068);
    oval(0xfff3bb,.07,.006,-.026,.071,.012,.054);
    oval(0xffcd83,.058,0,.044,.055,.012,.044);
  });
  const wings=new T.InstancedMesh(wing.geometry,wing.material,40);
  const butterflies=Array.from({length:20},(_,i)=>{
    const color=new T.Color([0xff9833,0x74ddff,0xfff6ce][i%3]);
    wings.setColorAt(i*2,color);wings.setColorAt(i*2+1,color);
    return [101+random()*17,-3+random()*17];
  });
  wings.frustumCulled=false;scene.add(wings);
  return (close,p,dt)=>{
    clumps.visible=close;wings.visible=close&&Math.hypot(p.x-110,p.z-5)<30;
    if(!close)return;
    time.value+=dt;
    if(!wings.visible)return;
    butterflies.forEach(([cx,cz],i)=>{
      const t=time.value+i*8,x=cx+1.4*Math.sin(t),z=cz+Math.cos(t*.8);
      dummy.position.set(x,highlandBed(x,z)+1+.33*Math.sin(t*3.4),z);
      dummy.scale.setScalar(1);
      for(let j=0;j<2;j++){
        dummy.rotation.set(0,t+j*Math.PI,.46+.79*Math.sin(t*23),'YXZ');
        dummy.updateMatrix();wings.setMatrixAt(i*2+j,dummy.matrix);
      }
    });
    wings.instanceMatrix.needsUpdate=true;
  };
}
